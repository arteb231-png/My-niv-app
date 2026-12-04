// Рендер кадрів: node render.mjs [--scale 1] [--frames 0-359] [--out out/frames] [--stills 0,1.5,...]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => (v.startsWith('--') ? [...a, [v.slice(2), arr[i + 1]]] : a), []));
const ROOT = path.dirname(new URL(import.meta.url).pathname);
const scale = parseFloat(args.scale || '1');
const outDir = path.resolve(ROOT, args.out || 'out/frames');
fs.mkdirSync(outDir, { recursive: true });

const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
}).listen(0);
const port = server.address().port;

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 540, height: 960 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`http://localhost:${port}/index.html?scale=${scale}`);
await page.waitForFunction(() => window.OPENER, null, { timeout: 120000 }).catch(() => {});
if (errors.length) console.error(errors.join('\n'));
await page.evaluate(() => window.OPENER.ready);
const { FPS, DURATION } = await page.evaluate(() => ({ FPS: window.OPENER.FPS, DURATION: window.OPENER.DURATION }));

let times;
if (args.stills) times = args.stills.split(',').map(Number).map((t) => [t, `still_${t.toFixed(2)}.jpg`]);
else {
  const [a, b] = (args.frames || `0-${Math.round(FPS * DURATION) - 1}`).split('-').map(Number);
  times = [];
  for (let f = a; f <= b; f++) times.push([f / FPS, `f${String(f).padStart(4, '0')}.jpg`]);
}
const t0 = Date.now();
for (const [t, name] of times) {
  const file = path.join(outDir, name);
  if (!args.stills && fs.existsSync(file)) continue; // відновлення після перезапуску
  const url = await page.evaluate((t) => window.OPENER.frame(t), t);
  fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
  process.stdout.write(`${name} ${((Date.now() - t0) / 1000).toFixed(1)}s\n`);
}
if (errors.length) console.error('PAGE ERRORS:\n' + errors.slice(0, 20).join('\n'));
await browser.close();
server.close();
