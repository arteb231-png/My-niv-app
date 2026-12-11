// Рендер «Низьких дверей»: кадри з браузера → ffmpeg; звук — голос + шуми на подіях фізики (§16).
//   node films/low-door/render.mjs [--w=720] [--frames=0,35,120 → лише PNG для перевірки]
import { createRequire } from 'node:module';
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const dir = new URL('./', import.meta.url).pathname, out = dir + 'out/', fr = out + 'frames/';
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split('=')[1];
const W = Number(arg('w', 720));
const span = arg('range', '') ? arg('range', '').split('-').map(Number) : null; // --range=500-641: перемалювати шматок у out/frames і зібрати заново
const only = arg('frames', '') ? arg('frames', '').split(',').map(Number) : null;
mkdirSync(out, { recursive: true });
if (!only && !span) { rmSync(fr, { recursive: true, force: true }); mkdirSync(fr, { recursive: true }); }
const PORT = 8098;
const srv = spawn(process.execPath, [dir + '../../tools/serve.mjs', String(PORT)], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 500));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: W, height: Math.round(W * 16 / 9) } });
page.on('pageerror', (e) => console.error('pageerror', e));
page.on('console', (m) => { if (m.type() === 'error') console.error('console', m.text()); });
await page.goto(`http://localhost:${PORT}/films/low-door/index.html?w=${W}`);
await page.waitForFunction(() => document.title === 'ready', null, { timeout: 180000 });
const { FRAMES, FPS } = await import('./scene.js');
let A = 0; const band = [];
for (const f of only ?? (span ? Array.from({ length: span[1] - span[0] + 1 }, (_, i) => span[0] + i) : Array.from({ length: FRAMES }, (_, i) => i))) {
  const r = await page.evaluate((f) => window.renderFrame(f), f);
  A += r.A; if (r.band.length) band.push(`${f}:${r.band.join('+')}`);
  writeFileSync(only ? `${out}f${String(f).padStart(4, "0")}.jpg` : `${fr}${String(f).padStart(4, '0')}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
  if (!only && f % 100 === 0) console.log(`кадр ${f}/${FRAMES}`);
}
const events = await page.evaluate(() => window.allEvents);
await browser.close(); srv.kill();
console.log(`сторожів A під час рендеру: ${A}`);
console.log(`обличчя в смузі субтитрів (62–78 % H): ${band.length} кадрів ${band.slice(0, 40).join(' ')}`);
if (only) process.exit(0);

// ── звук ──
const dur = FRAMES / FPS, sfx = [];
const at = (f, kind, gain = 1) => sfx.push({ t: f / FPS, kind, gain });
for (const e of events) {
  if (e.type === 'bump-head') at(e.frame, 'thud', 1);
  if (e.type === 'grab') at(e.frame, 'click', 0.6);
  if (e.type === 'place') at(e.frame, 'clink', 0.8);
  if (e.type === 'sit') at(e.frame, 'creak', 0.7);
}
// кроки: з доріжок — кожні півкроку пройденої відстані
const { SHOTS, bakeAll } = await import('./scene.js');
const baked = bakeAll();
for (const s of SHOTS) {
  const { world, track } = baked[s.id], pre = s.pre ?? 0;
  for (const id of world.bodies.keys()) {
    let acc = 0, prev = null;
    for (let k = pre; k < track.length; k++) {
      const b = track.frame(k).bodies[id]; if (!b) continue;
      if (prev && b.mode !== 'sit' && prev.mode !== 'sit') { acc += Math.hypot(b.x - prev.x, b.z - prev.z); if (acc > 0.3) { acc = 0; at(s.from + k - pre, 'step', 0.35); } }
      prev = b;
    }
  }
}
at(342, 'pour', 0.6);                                     // чай ллється
for (let f = 645; f < 690; f += 7) at(f, 'saw', 0.5);      // «Він ріже»
for (const f of [1352, 1364, 1376]) at(f, 'bang', 0.8);     // «прибиває дошку»
at(36, 'chalk', 0.4); at(308, 'chalk', 0.4); at(1433, 'chalk', 0.4);
for (const f of [853, 877, 907, 1293]) at(f, 'tick', 0.5);  // табло термометра
at(780, 'whoosh', 0.5); at(1308, 'whoosh', 0.5);           // стрибки в часі
at(1090, 'creak', 0.6); at(1250, 'creak', 0.6);            // двері в розрізі
const src = {
  thud: `0.9*sin(2*PI*(70+70*exp(-t*20))*t)*exp(-t*9)`,
  click: `0.5*sin(2*PI*1600*t)*exp(-t*70)`,
  clink: `0.4*(sin(2*PI*2400*t)+0.6*sin(2*PI*3700*t))*exp(-t*18)`,
  creak: `0.25*sin(2*PI*(260+90*sin(2*PI*6*t))*t)*exp(-t*3.5)`,
  step: `0.5*sin(2*PI*(110+40*exp(-t*40))*t)*exp(-t*35)`,
  pour: `0.18*sin(2*PI*(500+300*sin(2*PI*13*t))*t)*(1-exp(-t*8))*exp(-t*0.9)`,
  saw: `0.35*sin(2*PI*(900+400*sin(2*PI*3*t))*t)*sin(PI*t/0.22)*lt(t,0.22)`,
  bang: `0.9*sin(2*PI*(180+120*exp(-t*50))*t)*exp(-t*22)`,
  chalk: `0.12*sin(2*PI*(3000+800*sin(2*PI*31*t))*t)*sin(PI*t/0.3)*lt(t,0.3)`,
  tick: `0.35*sin(2*PI*1200*t)*exp(-t*50)`,
  whoosh: `0.25*sin(2*PI*(200+600*t)*t)*sin(PI*t/0.6)*lt(t,0.6)`,
};
const lens = { thud: 0.6, click: 0.15, clink: 0.5, creak: 0.7, step: 0.15, pour: 1.6, saw: 0.25, bang: 0.35, chalk: 0.3, tick: 0.12, whoosh: 0.6 };
// фон: літо — тиха брунатна тиша + цвіркуни; зима — вітер; розріз — тепле гудіння
const seasonAt = (t) => { const s = SHOTS.find((s) => t * FPS >= s.from && t * FPS < s.to); return s.season; };
const segs = []; let cur = null;
for (const s of SHOTS) { const k = s.season === 'summer2' ? 'summer' : s.season; if (cur && cur.k === k) cur.to = s.to; else segs.push(cur = { k, from: s.from, to: s.to }); }
const amb = { summer: `0.05*sin(2*PI*4200*t)*gt(sin(2*PI*1.7*t),0.6)*sin(2*PI*29*t)`, winter: `0`, cut: `0.03*sin(2*PI*110*t)*(1+0.3*sin(2*PI*0.5*t))` };
const parts = [], labels = [];
parts.push(`[1:a]atrim=start=0.06,asetpts=PTS-STARTPTS,apad=whole_dur=${dur}[v]`); labels.push('[v]');
segs.forEach((g, i) => {
  const d = (g.to - g.from) / FPS, ms = Math.round(g.from / FPS * 1000);
  const noise = g.k === 'winter' ? `anoisesrc=d=${d}:c=pink:a=0.06:r=48000,bandpass=f=500:w=600,volume='0.6+0.4*sin(2*PI*0.3*t)':eval=frame`
    : `anoisesrc=d=${d}:c=brown:a=${g.k === 'cut' ? 0.02 : 0.025}:r=48000,lowpass=f=700`;
  parts.push(`${noise},afade=t=in:d=0.3,afade=t=out:st=${Math.max(0, d - 0.3)}:d=0.3,adelay=${ms}|${ms},apad=whole_dur=${dur}[n${i}]`); labels.push(`[n${i}]`);
  if (amb[g.k] !== '0') { parts.push(`aevalsrc='${amb[g.k]}':d=${d}:s=48000,afade=t=in:d=0.3,afade=t=out:st=${Math.max(0, d - 0.3)}:d=0.3,adelay=${ms}|${ms},apad=whole_dur=${dur}[m${i}]`); labels.push(`[m${i}]`); }
});
sfx.forEach((e, i) => { const ms = Math.round(e.t * 1000);
  parts.push(`aevalsrc='${e.gain}*(${src[e.kind]})':d=${lens[e.kind]}:s=48000,adelay=${ms}|${ms},apad=whole_dur=${dur}[s${i}]`); labels.push(`[s${i}]`); });
// голос головний: решта на −12 дБ під ним (мікс), потім гучність −14 LUFS (§16.1)
const filter = `${parts.join(';')};${labels.slice(1).join('')}amix=inputs=${labels.length - 1}:normalize=0,volume=0.35[fx];[v][fx]amix=inputs=2:normalize=0,aformat=channel_layouts=stereo,loudnorm=I=-12.6:TP=-2:LRA=7,alimiter=limit=0.79:level=false[a]`;
writeFileSync(out + 'filter.txt', filter);
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${fr}%04d.jpg`, '-i', dir + 'audio/voice.mp3',
  '-filter_complex_script', out + 'filter.txt', '-map', '0:v', '-map', '[a]', '-t', String(dur),
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', '-c:a', 'aac', '-ar', '48000', '-b:a', '192k',
  out + 'low-door.mp4'], { stdio: 'inherit' });
console.log('готово:', out + 'low-door.mp4');
