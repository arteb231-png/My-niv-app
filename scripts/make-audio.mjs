// Composes the waltz and the sound effects from scratch, so the film needs no
// licensed audio. Run: npm run audio
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SR = 44100;
const TAU = Math.PI * 2;
const out = "public/audio";
const tmp = mkdtempSync(join(tmpdir(), "audio-"));
mkdirSync(out, { recursive: true });

let seed = 7;
const noise = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 31 - 1;
};
const track = (seconds) => [0, 1].map(() => new Float32Array(Math.ceil(seconds * SR)));

/** Adds a voice: fn(age in seconds) → sample. pan -1..1 */
const add = (bus, at, seconds, gain, pan, fn) => {
  const from = Math.round(at * SR);
  const l = gain * Math.cos(((pan + 1) * Math.PI) / 4);
  const r = gain * Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = 0; i < seconds * SR && from + i < bus[0].length; i++) {
    const s = fn(i / SR);
    bus[0][from + i] += s * l;
    bus[1][from + i] += s * r;
  }
};

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hz = (n) => {
  const [, name, sharp, octave] = n.match(/^([A-G])(#?)(\d)$/);
  return 440 * 2 ** ((NOTE[name] + (sharp ? 1 : 0) + (octave - 4) * 12 - 9) / 12);
};

const musicBox = (f) => (t) =>
  Math.min(1, t * 700) *
  (Math.sin(TAU * f * t) * Math.exp(-2.6 * t) +
    0.35 * Math.sin(TAU * f * 2.001 * t) * Math.exp(-4.5 * t) +
    0.16 * Math.sin(TAU * f * 5.4 * t) * Math.exp(-13 * t));
const pluck = (f) => (t) =>
  Math.min(1, t * 300) * Math.exp(-4.2 * t) * (Math.sin(TAU * f * t) + 0.3 * Math.sin(TAU * f * 2 * t) + 0.1 * Math.sin(TAU * f * 3 * t));
const strings = (f, len) => (t) => {
  const env = Math.min(1, t / 0.5) * Math.min(1, Math.max(0, (len - t) / 0.6));
  let s = 0;
  for (const d of [0.996, 1, 1.004]) for (let h = 1; h <= 5; h++) s += Math.sin(TAU * f * d * h * t + h * d) / h ** 1.7;
  return (env * s) / 3;
};
const bell = (f) => (t) =>
  Math.min(1, t * 400) *
  [[0.5, 1, 1.1], [1, 0.8, 1.5], [1.19, 0.5, 2], [1.5, 0.35, 2.4], [2, 0.5, 2.6], [2.74, 0.25, 4], [3.76, 0.15, 6]].reduce(
    (s, [m, a, d]) => s + a * Math.sin(TAU * f * m * t) * Math.exp(-d * t), 0);

/** Small hall: parallel combs into two all-passes, a little different on each side. */
const reverb = (bus, wet) => {
  bus.forEach((ch, side) => {
    const sum = new Float32Array(ch.length);
    for (const ms of [29.7, 37.1, 41.1, 43.7]) {
      const n = Math.round(((ms + side * 0.9) * SR) / 1000);
      const buf = new Float32Array(n);
      let low = 0;
      for (let i = 0; i < ch.length; i++) {
        const y = buf[i % n];
        low = y * 0.6 + low * 0.4;
        buf[i % n] = ch[i] + low * 0.82;
        sum[i] += y / 4;
      }
    }
    for (const ms of [5, 1.7]) {
      const n = Math.round((ms * SR) / 1000);
      const buf = new Float32Array(n);
      for (let i = 0; i < sum.length; i++) {
        const b = buf[i % n];
        const y = b - 0.7 * sum[i];
        buf[i % n] = sum[i] + 0.7 * y;
        sum[i] = y;
      }
    }
    for (let i = 0; i < ch.length; i++) ch[i] += sum[i] * wet;
  });
};

const save = (name, bus, { fadeOut = 0.05, peak = 0.89 } = {}) => {
  const n = bus[0].length;
  let max = 0;
  for (const ch of bus) for (const s of ch) max = Math.max(max, Math.abs(s));
  const pcm = Buffer.alloc(44 + n * 4);
  pcm.write("RIFF", 0); pcm.writeUInt32LE(36 + n * 4, 4); pcm.write("WAVEfmt ", 8);
  pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(2, 22);
  pcm.writeUInt32LE(SR, 24); pcm.writeUInt32LE(SR * 4, 28); pcm.writeUInt16LE(4, 32); pcm.writeUInt16LE(16, 34);
  pcm.write("data", 36); pcm.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    const fade = Math.min(1, (n - i) / (fadeOut * SR));
    for (const c of [0, 1]) pcm.writeInt16LE(Math.round((bus[c][i] / max) * peak * fade * 32767), 44 + i * 4 + c * 2);
  }
  const wav = join(tmp, `${name}.wav`);
  writeFileSync(wav, pcm);
  execFileSync("npx", ["remotion", "ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-b:a", "192k", join(out, `${name}.mp3`)], { stdio: "inherit" });
  console.log(`${name}.mp3  ${(n / SR).toFixed(1)}s`);
};

// ── The waltz: 18 bars of 3/4 at 90 bpm, two seconds a bar ──────────────────
{
  const BEAT = 2 / 3;
  const CHORDS = {
    C: ["C3", "E4", "G4"], Am: ["A2", "C4", "E4"], F: ["F2", "A3", "C4"],
    G: ["G2", "B3", "D4"], Dm: ["D3", "F4", "A4"], Em: ["E3", "G4", "B4"],
  };
  // chord, energy 0..1, melody as [beat, note]
  const bars = [
    ["C", 0.1, [[0, "G5"], [1, "E5"], [2, "C5"]]],
    ["Am", 0.15, [[0, "E5"], [1, "C5"], [2, "A4"]]],
    ["F", 0.25, [[0, "A5"], [1.5, "G5"], [2, "F5"]]],
    ["C", 0.35, [[0, "E5"], [2, "G5"]]],
    ["G", 0.35, [[0, "D5"], [1, "G5"], [2, "B5"]]],
    ["Am", 0.65, [[0, "C6"], [0.5, "B5"], [1, "A5"], [2, "E5"]]],
    ["F", 0.65, [[0, "A5"], [0.5, "G5"], [1, "F5"], [2, "C5"]]],
    ["G", 0.7, [[0, "G5"], [0.5, "A5"], [1, "B5"], [2, "D6"]]],
    ["Am", 0.05, [[0, "E5"], [2, "D5"]]],
    ["Dm", 0.1, [[0, "F5"], [1, "E5"], [2, "D5"]]],
    ["F", 0.3, [[0, "A5"], [1, "C6"], [2, "A5"]]],
    ["G", 0.6, [[0, "B5"], [0.5, "D6"], [1, "G5"], [2, "B5"]]],
    ["Am", 0.5, [[0, "C6"], [1, "B5"], [2, "A5"]]],
    ["F", 0.6, [[0, "A5"], [1, "C6"], [2, "F6"]]],
    ["G", 0.35, [[0, "G5"], [1, "G5"], [2, "G5"]]],
    ["C", 1, [[0, "G6"], [1, "E6"], [2, "C6"]]],
    ["F", 1, [[0, "A5"], [0.5, "C6"], [1, "F6"], [2, "D6"], [2.5, "B5"]]],
    ["C", 0.8, [[0, "C6"], [1, "G5"], [2, "C6"]]],
  ];
  const bus = track(36);
  bars.forEach(([chord, energy, melody], b) => {
    const t0 = b * 2;
    const [bass, ...upper] = CHORDS[chord];
    const cold = b === 8 || b === 9;
    for (const [beat, n] of melody) {
      add(bus, t0 + beat * BEAT, 2.2, 0.34, 0.15, musicBox(hz(n)));
      if (energy > 0.8) add(bus, t0 + beat * BEAT, 1.8, 0.14, -0.3, musicBox(hz(n) / 2));
    }
    add(bus, t0, 1.6, 0.2 + 0.28 * energy, -0.1, pluck(hz(bass)));
    if (!cold)
      for (const beat of [1, 2])
        for (const n of upper) add(bus, t0 + beat * BEAT, 0.9, 0.07 + 0.1 * energy, -0.35, pluck(hz(n)));
    for (const n of [bass, ...upper])
      add(bus, t0, 2.4, 0.05 + 0.1 * energy, 0, strings(hz(n), 2.4));
    if (energy >= 0.6)
      for (let i = 0; i < 6; i++)
        add(bus, t0 + (i * BEAT) / 2, 0.12, (i % 2 ? 0.05 : 0.09) * energy, 0.45, (t) => Math.exp(-42 * t) * (noise() * 0.4 + Math.sin(TAU * 5200 * t) + Math.sin(TAU * 6730 * t)) * 0.6);
  });
  reverb(bus, 0.5);
  save("waltz", bus, { fadeOut: 1.4, peak: 0.8 });
}

// ── Effects ─────────────────────────────────────────────────────────────────
{
  const bus = track(2.2);
  for (let i = 0; i < 16; i++)
    add(bus, i * 0.075, 0.7, 0.5 * (1 - i / 22), i / 8 - 1, musicBox(hz("C7") * 2 ** (-[0, 2, 4, 7, 9][i % 5] / 12 - Math.floor(i / 5) * 0.55)));
  reverb(bus, 0.6);
  save("comet", bus, { fadeOut: 0.5 });
}
{
  // Snow crunch: a soft thump under a few grains of noise.
  const bus = track(0.32);
  add(bus, 0, 0.3, 0.8, 0, (t) => Math.exp(-22 * t) * Math.sin(TAU * (130 - 160 * t) * t));
  let low = 0;
  for (const at of [0, 0.035, 0.07]) add(bus, at, 0.14, 0.7, 0, (t) => ((low += (noise() - low) * 0.32), low * Math.exp(-30 * t)));
  save("hop", bus);
}
{
  const bus = track(1.1);
  let low = 0;
  add(bus, 0, 1.1, 1, 0, (t) => {
    const env = Math.sin(Math.min(1, t / 1.1) * Math.PI) ** 2;
    low += (noise() - low) * (0.03 + 0.12 * env);
    return low * env;
  });
  save("swish", bus, { fadeOut: 0.2 });
}
{
  const bus = track(2.6);
  ["C6", "E6", "G6", "C7", "E7", "G7"].forEach((n, i) => add(bus, i * 0.07, 2.2, 0.4 - i * 0.03, i / 3 - 0.8, musicBox(hz(n))));
  reverb(bus, 0.7);
  save("shimmer", bus, { fadeOut: 0.8 });
}
{
  const bus = track(2.6);
  add(bus, 0, 2.6, 0.6, 0, bell(hz("G4")));
  reverb(bus, 0.5);
  save("bell", bus, { fadeOut: 0.8 });
}
{
  const bus = track(1.8);
  let low = 0;
  add(bus, 0, 0.9, 1.5, 0, (t) => ((low += (noise() - low) * 0.05), (low * 2 + 0.5 * Math.sin(TAU * (75 - 30 * t) * t)) * Math.min(1, t * 200) * Math.exp(-6 * t)));
  for (let i = 0; i < 46; i++)
    add(bus, 0.22 + ((noise() + 1) / 2) * 1.2, 0.03, 0.1, noise(), (t) => noise() * Math.exp(-160 * t));
  reverb(bus, 0.4);
  save("firework", bus, { fadeOut: 0.5 });
}
rmSync(tmp, { recursive: true });
