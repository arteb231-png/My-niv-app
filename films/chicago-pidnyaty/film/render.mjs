// node render.mjs test <dir> <t1,t2,...>   — пробні кадри за секундами
// node render.mjs full <out.mp4> [from] [to] — кадри [from, to) у відео без звуку
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
const { chromium } = await import('/opt/node22/lib/node_modules/playwright/index.mjs');

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.ttf': 'font/ttf' };
const server = createServer(async (req, res) => {
  try { const p = join(root, decodeURIComponent(req.url.split('?')[0])); res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(await readFile(p)); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
const port = server.address().port;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 400, height: 600 } });
page.on('console', (m) => { if (m.type() === 'error') console.log('[page]', m.text()); });
page.on('pageerror', (e) => { console.log('[pageerror]', e.message); process.exit(1); });
await page.goto(`http://localhost:${port}/film/index.html`);
await page.waitForFunction(() => window.ready === true, null, { timeout: 300000 });
const FRAMES = await page.evaluate(() => window.FRAMES);
const [mode, target, a, b] = process.argv.slice(2);

if (mode === 'check') {
  for (let i = 0; i < FRAMES; i += 3) { await page.evaluate((i) => window.frame(i, true), i); const r = await page.evaluate((i) => window.check(i), i); if (r.length) console.log((i / 30).toFixed(2), r.join(' ')); }
} else if (mode === 'test') {
  await mkdir(target, { recursive: true });
  for (const s of b ? [] : []) void s;
  for (const ts of a.split(',')) {
    const i = Math.round(parseFloat(ts) * 30);
    const t0 = Date.now();
    const url = await page.evaluate((i) => window.frame(i), i);
    await writeFile(join(target, `f${String(i).padStart(4, '0')}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
    console.log('frame', i, (Date.now() - t0) + 'ms');
  }
} else {
  const from = +(a || 0), to = Math.min(FRAMES, +(b || FRAMES));
  const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', '30', target], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let i = from; i < to; i++) {
    const url = await page.evaluate((i) => window.frame(i), i);
    if (!ff.stdin.write(Buffer.from(url.split(',')[1], 'base64'))) await new Promise((r) => ff.stdin.once('drain', r));
    if ((i - from) % 60 === 0) console.log(`frame ${i}/${to} ${((Date.now() - t0) / (i - from + 1)).toFixed(0)}ms/fr`);
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r));
  console.log('done', target, FRAMES);
}
await browser.close(); server.close();
