// Headless Chromium (SwiftShader WebGL) frame worker, driven by engine/render.py.
// node engine/render_worker.mjs <scene> <outdir> <frames,comma,list | keys> <workers> [query]
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [scene, out, list, nw = '2', q = ''] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const srv = http.createServer((rq, rs) => { const p = path.join(ROOT, decodeURIComponent(rq.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { rs.writeHead(404); rs.end(); return; } rs.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); rs.end(d); }); });
await new Promise(r => srv.listen(0, r));
const url = `http://localhost:${srv.address().port}/scene/${scene}/index.html${q ? '?' + q : ''}`;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
async function open() {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && !/GPU stall|GL Driver/.test(m.text()))) console.log('[page]', m.text().slice(0, 300)); });
  page.on('pageerror', e => console.log('[pageerror]', e.message));
  await page.goto(url); await page.waitForFunction('window.READY === true', null, { timeout: 180000 });
  return page;
}
let frames;
if (list === 'keys' || list === 'all') { const p = await open(); frames = await p.evaluate(l => l === 'keys' ? window.KEYF : Array.from({ length: window.TOTAL }, (_, i) => i), list); await p.close(); }
else frames = list.split(',').map(Number);
const todo = frames.filter(f => !fs.existsSync(path.join(out, `f${String(f).padStart(5, '0')}.jpg`)));
let next = 0, done = 0; const t0 = Date.now();
await Promise.all(Array.from({ length: Math.min(+nw, Math.max(1, todo.length)) }, async () => {
  const page = await open();
  while (next < todo.length) {
    const f = todo[next++];
    const d = await page.evaluate(f => window.renderFrame(f), f);
    fs.writeFileSync(path.join(out, `f${String(f).padStart(5, '0')}.jpg`), Buffer.from(d.split(',')[1], 'base64'));
    if (++done % 20 === 0 || done === todo.length) console.log(`${done}/${todo.length} ${((Date.now() - t0) / 1000 / done).toFixed(2)} s/frame`);
  }
}));
await browser.close(); srv.close();
