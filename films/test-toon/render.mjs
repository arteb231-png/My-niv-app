// Рендер кадрів через headless Chromium + збірка відео ffmpeg.
// node render.mjs [--frames a-b] [--w 720 --h 1280] [--out frames]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => (v.startsWith('--') ? [...a, [v.slice(2), arr[i + 1]]] : a), []));
const W = +(args.w || 720), H = +(args.h || 1280);
const OUT = path.resolve(ROOT, args.out || 'frames');
fs.mkdirSync(OUT, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.otf': 'font/otf' };
const FONT = '/usr/share/fonts/opentype/inter/Inter-Black.otf';
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  const f = u === '/fonts/Inter-Black.otf' ? FONT : u.startsWith('/node_modules/') ? path.join(ROOT, u) : path.join(ROOT, 'src', u);
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); res.end(d); });
}).listen(0);
const port = server.address().port;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.on('console', (m) => console.log('[page]', m.text()));
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`http://localhost:${port}/index.html?w=${W}&h=${H}`);
await page.waitForFunction(() => window.ready === true, null, { timeout: 120000 });
const total = Math.round(await page.evaluate(() => window.DURATION * window.FPS));
const [a, b] = (args.frames || `0-${total - 1}`).split('-').map(Number);
const t0 = Date.now();
for (let i = a; i <= (b ?? a); i++) {
  const url = await page.evaluate((i) => window.renderFrame(i), i);
  fs.writeFileSync(path.join(OUT, `f${String(i).padStart(4, '0')}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
  if (i % 20 === 0) console.log(`frame ${i}/${b} ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}
await browser.close(); server.close();
