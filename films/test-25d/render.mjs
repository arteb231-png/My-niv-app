// Рендер тесту: node render.mjs [--frames 0-299] [--sheet]
// Кадри PNG → frames/, звук → audio.wav, збірка → ../test-25d.mp4 (720×1280, 30 fps).
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execFileSync } from 'child_process';
import { makeAudio } from './audio.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../..');
const args = process.argv.slice(2);
const fr = (args[args.indexOf('--frames') + 1] || '').match(/^(\d+)-(\d+)$/);
const list = args.includes('--list') ? args[args.indexOf('--list') + 1].split(',').map(Number) : null;

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json' };
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1 });
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.route('http://film.local/**', async (route) => {
  const u = new URL(route.request().url()).pathname;
  let f;
  if (u.startsWith('/three/')) f = path.join(HERE, 'node_modules', u);
  else if (u.startsWith('/style/')) f = path.join(REPO, u);
  else f = path.join(HERE, u === '/' ? 'index.html' : u);
  if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: 'nf' });
  route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' } });
});
await page.goto('http://film.local/');
await page.waitForFunction('window.READY === true', null, { timeout: 120000 });

const total = await page.evaluate(() => window.DURATION * window.FPS);
const bad = await page.evaluate(() => window.camCheck());
console.log(bad.length ? `УВАГА: камера нижче очей героя у кадрах ${JSON.stringify(bad.slice(0, 8))}` : 'Камера ≥ рівня очей героя: OK');

const outDir = path.join(HERE, 'frames'); fs.mkdirSync(outDir, { recursive: true });
const frames = list || (fr ? Array.from({ length: +fr[2] - +fr[1] + 1 }, (_, k) => +fr[1] + k) : Array.from({ length: total }, (_, k) => k));
const t0 = Date.now();
for (const i of frames) {
  const url = await page.evaluate((n) => window.frame(n), i);
  fs.writeFileSync(path.join(outDir, `f${String(i).padStart(4, '0')}.png`), Buffer.from(url.split(',')[1], 'base64'));
  if (i % 30 === 0) console.log(`кадр ${i}/${total}  ${((Date.now() - t0) / 1000).toFixed(0)} с`);
}
await browser.close();

if (!list && !fr) {
  const wav = path.join(HERE, 'audio.wav');
  makeAudio(wav, total / 30);
  const mp4 = path.join(REPO, 'films', 'test-25d.mp4');
  // гучність −14 ± 2 LUFS, LRA 1.5–4, true peak ≤ −1 dBFS (§9): вимір → підсилення → компресор 4:1 → два лімітери
  const log = execFileSync('sh', ['-c', `ffmpeg -hide_banner -i "${wav}" -af ebur128 -f null - 2>&1`]).toString();
  const I = parseFloat([...log.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].pop()?.[1] ?? '-24');
  const gain = (0.1 - I).toFixed(2); // для синтезованого міксу дає ≈ −15 LUFS після компресії
  console.log(`звук: ${I} LUFS → підсилення ${gain} dB`);
  const AF = `volume=${gain}dB,acompressor=threshold=-14dB:ratio=4:attack=3:release=150,alimiter=limit=0.7:attack=1:release=60:level=false,alimiter=limit=0.7:attack=0.5:release=40:level=false`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(outDir, 'f%04d.png'), '-i', wav,
    '-af', AF, '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', '30',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', '-shortest', mp4], { stdio: 'inherit' });
  console.log('Готово:', mp4);
}
