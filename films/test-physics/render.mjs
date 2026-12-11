// Рендер тестового фільму: кадри з браузера → ffmpeg; звук — синтезовані удари на подіях фізики (§16.3).
//   node films/test-physics/render.mjs [ширина=720]
import { createRequire } from 'node:module';
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const dir = new URL('./', import.meta.url).pathname, out = dir + 'out/', fr = out + 'frames/';
const W = Number(process.argv[2] ?? 720);
rmSync(fr, { recursive: true, force: true }); mkdirSync(fr, { recursive: true });
const srv = spawn(process.execPath, [dir + '../../tools/serve.mjs', '8097'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 500));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: W, height: Math.round(W * 16 / 9) } });
page.on('pageerror', (e) => console.error('pageerror', e));
await page.goto(`http://localhost:8097/films/test-physics/index.html?w=${W}`);
await page.waitForFunction(() => document.title === 'ready', null, { timeout: 120000 });
const { FRAMES, FPS } = await import('./scene.js');
let A = 0;
for (let f = 0; f < FRAMES; f++) {
  const r = await page.evaluate((f) => window.renderFrame(f), f);
  A += r.A;
  writeFileSync(`${fr}${String(f).padStart(4, '0')}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
  if (f % 60 === 0) console.log(`кадр ${f}/${FRAMES}`);
}
await browser.close(); srv.kill();
console.log(`сторожів A під час рендеру: ${A}`);

// звук: тихий фон кухні + події
const ev = JSON.parse(readFileSync(dir + 'events.json', 'utf8'));
const sfx = { 'bump-head': 'thud', land: 'thump', grab: 'click', sit: 'creak', jump: 'whoop' };
const dur = FRAMES / FPS;
const parts = [`anoisesrc=d=${dur}:c=brown:a=0.02,lowpass=f=600[bg]`];
const labels = ['[bg]'];
ev.filter((e) => sfx[e.type]).forEach((e, i) => {
  const t = e.frame / FPS, ms = Math.round(t * 1000);
  const src = {
    thud: `aevalsrc='0.9*sin(2*PI*(70+60*exp(-t*20))*t)*exp(-t*9)':d=0.5`,
    thump: `aevalsrc='0.7*sin(2*PI*(90+40*exp(-t*25))*t)*exp(-t*12)':d=0.4`,
    click: `aevalsrc='0.5*sin(2*PI*1800*t)*exp(-t*60)':d=0.12`,
    creak: `aevalsrc='0.25*sin(2*PI*(300+80*sin(2*PI*7*t))*t)*exp(-t*4)':d=0.6`,
    whoop: `aevalsrc='0.3*sin(2*PI*(300+900*t)*t)*exp(-t*5)':d=0.4`,
  }[sfx[e.type]];
  parts.push(`${src},adelay=${ms}|${ms},apad=whole_dur=${dur}[s${i}]`); labels.push(`[s${i}]`);
});
const filter = `${parts.map((p) => p.replace(/^aevalsrc=('[^']*'):d=([\d.]+)/, 'aevalsrc=$1:d=$2:s=48000')).join(';')};${labels.join('')}amix=inputs=${labels.length}:normalize=0,aformat=channel_layouts=stereo,loudnorm=I=-14:TP=-2:LRA=3[a]`;
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${fr}%04d.jpg`,
  '-filter_complex', filter, '-map', '0:v', '-map', '[a]', '-t', String(dur),
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', '-c:a', 'aac', '-ar', '48000', '-b:a', '160k',
  out + 'test-physics.mp4'], { stdio: 'inherit' });
console.log('готово:', out + 'test-physics.mp4');
