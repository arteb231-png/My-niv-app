// node render.js FROM TO STEP W H OUTDIR — кадри в OUTDIR/fNNNN.png (пропускає готові)
const { chromium } = require('playwright'); const fs = require('fs'); const http = require('http'); const path = require('path');
const root = __dirname, T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
const [from = 0, to = 1649, step = 1, w = 720, h = 1280, out = 'out/frames', list = ''] = process.argv.slice(2);
const LIST = list ? list.split(',').map(Number) : null;
const srv = http.createServer((q, s) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); }).listen(0, async () => {
  fs.mkdirSync(path.join(root, out), { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: +w, height: +h } });
  pg.on('pageerror', (e) => console.log('[err]', e.message)); pg.on('console', (m) => { const t = m.text(); if (!t.includes('GL Driver')) console.log('[page]', t); });
  await pg.goto(`http://localhost:${srv.address().port}/index.html?w=${w}&h=${h}`); await pg.waitForFunction('window.ready === true', null, { timeout: 180000 });
  const t0 = Date.now();
  const frames = LIST || (() => { const a = []; for (let f = +from; f <= +to; f += +step) a.push(f); return a; })();
  for (const f of frames) { const fn = path.join(root, out, `f${String(f).padStart(4, '0')}.png`); if (!LIST && fs.existsSync(fn) && +step === 1) { await pg.evaluate((f) => window.renderFrame(f), f); continue; }
    const url = await pg.evaluate((f) => window.renderFrame(f), f); fs.writeFileSync(fn, Buffer.from(url.split(',')[1], 'base64'));
    if (f % 60 === 0) console.log(`frame ${f} ${((Date.now() - t0) / 1000).toFixed(0)}s`); }
  await b.close(); srv.close(); });
