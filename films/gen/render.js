// node render.js [from] [to] [step] — рендер кадрів у out/frames через headless Chromium
const { chromium } = require('playwright');
const fs = require('fs'); const http = require('http'); const path = require('path');
const root = __dirname;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
const server = http.createServer((q, s) => {
  const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
}).listen(0, async () => {
  const port = server.address().port;
  const [from = 0, to = 299, step = 1] = process.argv.slice(2).map(Number);
  fs.mkdirSync(path.join(root, 'out/frames'), { recursive: true });
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 720, height: 1280 } });
  page.on('console', (m) => console.log('[page]', m.text()));
  page.on('pageerror', (e) => console.log('[err]', e.message));
  await page.goto(`http://localhost:${port}/index.html`);
  await page.waitForFunction('window.ready === true', null, { timeout: 120000 });
  const t0 = Date.now();
  for (let f = from; f <= to; f += step) {
    const url = await page.evaluate((f) => window.renderFrame(f), f);
    fs.writeFileSync(path.join(root, `out/frames/f${String(f).padStart(4, '0')}.png`), Buffer.from(url.split(',')[1], 'base64'));
    if (f % 30 === 0) console.log(`frame ${f}  ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  await browser.close(); server.close();
});
