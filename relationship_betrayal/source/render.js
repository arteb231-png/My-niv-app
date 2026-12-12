// Рендер кадрів через Chromium (WebGL). Використання: node render.js <out_dir> <from> <to> [step] [auto|off]
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = __dirname;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.otf': 'font/otf' };
const srv = http.createServer((q, r) => {
  const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const [out, from, to, step = '1', blur = 'auto'] = process.argv.slice(2);   // blur: auto (адаптивне розмиття руху) або off
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const W = +(process.env.W || 1080), H = Math.round(W * 16 / 9);
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('PAGE', m.type(), m.text().slice(0, 300)); });
  page.on('pageerror', (e) => console.log('PAGEERR', e.message));
  await page.goto(`http://127.0.0.1:${port}/index.html?w=${W}&${process.env.QS || ''}`);
  await page.waitForFunction('window.ready === true', null, { timeout: 120000 });
  const t0 = Date.now();
  const list = process.env.FRAMES ? process.env.FRAMES.split(',').map(Number) : [];
  if (!list.length) for (let f = +from; f <= +to; f += +step) list.push(f);
  for (const f of list) {
    const sub = blur === 'off' ? 1 : 'auto';
    const url = await page.evaluate(([f, s]) => window.renderFrame(f, s), [f, sub]);
    fs.writeFileSync(path.join(out, `f${String(f).padStart(4, '0')}.png`), Buffer.from(url.split(',')[1], 'base64'));
    if (f % 30 === 0) console.log(`frame ${f} ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
  await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
