const http = require('http'), fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const ROOT = __dirname; const T = { '.html': 'text/html', '.js': 'text/javascript', '.otf': 'font/otf' };
const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
(async () => { await new Promise((ok) => srv.listen(0, ok));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const pg = await b.newPage({ viewport: { width: 720, height: 1280 } });
  pg.on('pageerror', (e) => console.log('ERR', e.message));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await pg.waitForFunction('window.ready === true');
  for (const t of process.argv.slice(2).map(Number)) console.log(t, JSON.stringify(await pg.evaluate((t) => window.debugProj(t), t)));
  await b.close(); srv.close(); })();
