// Синтезований звук тесту: кожна фізична дія має звук (§9). Детерміновано, без зовнішніх файлів.
import fs from 'fs';

export function makeAudio(file, dur) {
  const SR = 48000, N = Math.round(SR * dur);
  const L = new Float32Array(N), R = new Float32Array(N);
  let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const add = (t0, len, fn, pan = 0) => { const a = Math.round(t0 * SR); for (let i = 0; i < len * SR && a + i < N; i++) { const v = fn(i / SR); L[a + i] += v * (1 - pan) * 0.7; R[a + i] += v * (1 + pan) * 0.7; } };

  // кімнатний фон: м'який шум + тихий «музичний» бурдон (тема затишної кухні)
  let lp = 0; for (let i = 0; i < N; i++) { lp += (rnd() - lp) * 0.02; const t = i / SR; const pad = 0.025 * (Math.sin(2 * Math.PI * 196 * t) + 0.6 * Math.sin(2 * Math.PI * 246.9 * t) + 0.5 * Math.sin(2 * Math.PI * 293.7 * t)) * (0.6 + 0.4 * Math.sin(t * 0.8)); L[i] += lp * 0.05 + pad; R[i] += lp * 0.05 + pad * 0.9; }
  // цокання годинника
  for (let s = 0; s < dur; s++) add(s + 0.77, 0.03, (t) => Math.sin(2 * Math.PI * 3200 * t) * Math.exp(-t * 300) * 0.08, 0.2);
  // свист падіння
  add(1.75, 0.6, (t) => { const f = 900 - t * 900; return Math.sin(2 * Math.PI * f * t) * 0.12 * Math.min(1, t / 0.3) * (1 - t / 0.6); });
  // удар гарбуза об стіл + дзенькіт чашки
  add(2.35, 0.5, (t) => (Math.sin(2 * Math.PI * (70 + 40 * Math.exp(-t * 20)) * t) * 0.9 + rnd() * 0.5 * Math.exp(-t * 60)) * Math.exp(-t * 9), 0.15);
  add(2.37, 0.4, (t) => (Math.sin(2 * Math.PI * 2600 * t) + 0.5 * Math.sin(2 * Math.PI * 4100 * t)) * 0.12 * Math.exp(-t * 14), 0.3);
  // «боїнг» на відіграші (take)
  add(2.62, 0.45, (t) => Math.sin(2 * Math.PI * (260 + 340 * t / 0.45 + 30 * Math.sin(t * 60)) * t) * 0.25 * Math.exp(-t * 3) * Math.min(1, t / 0.02));
  // кроки на розвороті
  for (const s of [2.98, 3.13]) add(s, 0.12, (t) => (rnd() * 0.4 + Math.sin(2 * Math.PI * 110 * t)) * Math.exp(-t * 40) * 0.35);
  // хитрий «дзінь»
  add(3.77, 0.5, (t) => Math.sin(2 * Math.PI * 1568 * t) * 0.12 * Math.exp(-t * 7));
  // постукування по гарбузу (глухе)
  for (const s of [5.25, 5.6, 5.95]) add(s, 0.2, (t) => (Math.sin(2 * Math.PI * 180 * t) + 0.3 * rnd() * Math.exp(-t * 80)) * Math.exp(-t * 25) * 0.6, 0.15);
  // сміх — ритмічні «ха» (формантний шум) у такт стрибкам 0.24 с
  for (let k = 0; k < 11; k++) add(6.66 + k * 0.24, 0.16, (t) => { const e = Math.sin(Math.PI * t / 0.16) ** 2; return (Math.sin(2 * Math.PI * 220 * t) * 0.5 + Math.sin(2 * Math.PI * 700 * t) * 0.25 + rnd() * 0.25) * e * 0.22 * (1 - k / 14); });

  // у WAV 16 біт стерео
  const buf = Buffer.alloc(44 + N * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) { buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i])) * 32000), 44 + i * 4); buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i])) * 32000), 46 + i * 4); }
  fs.writeFileSync(file, buf);
}
