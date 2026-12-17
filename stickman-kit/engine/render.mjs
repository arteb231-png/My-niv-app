// node engine/render.mjs --scene iowa (--keys | --frames a,b,c | --range a-b) --out dir [--workers 2]
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const a = process.argv.slice(2); const arg = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : (a[i + 1] ?? true); };
const scene = arg('scene'), out = path.resolve(arg('out', 'out/' + scene));
fs.mkdirSync(out, { recursive: true });
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
let frames;
const KEYS = { iowa: [4, 50, 110, 200, 232, 300, 380, 420, 470, 600, 700, 760, 790, 815, 860, 970, 1020, 1120] };
if (arg('keys')) frames = KEYS[scene];
else if (arg('frames')) frames = String(arg('frames')).split(',').map(Number);
else { const [s, e] = String(arg('range')).split('-').map(Number); frames = []; for (let i = s; i <= e; i++) frames.push(i); }
const todo = frames.filter(f => arg('force') || !fs.existsSync(path.join(out, `f${String(f).padStart(5, '0')}.jpg`)));
const nW = Math.min(Number(arg('workers', 1)), todo.length || 1);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let next = 0, done = 0; const t0 = Date.now();
async function worker() {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text().slice(0, 300)); });
  page.on('pageerror', e => console.log('[pageerror]', e.message));
  await page.goto(`http://localhost:${port}/scene/${scene}/index.html`);
  await page.waitForFunction('window.READY === true', null, { timeout: 120000 });
  while (next < todo.length) {
    const f = todo[next++];
    const url = await page.evaluate(f => window.renderFrame(f), f);
    fs.writeFileSync(path.join(out, `f${String(f).padStart(5, '0')}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
    done++; if (done % 10 === 0 || done === todo.length) console.log(`${done}/${todo.length}  ${((Date.now() - t0) / 1000 / done).toFixed(2)} s/frame`);
  }
}
await Promise.all(Array.from({ length: nW }, worker));
await browser.close(); srv.close();
