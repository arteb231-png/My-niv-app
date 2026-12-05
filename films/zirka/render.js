// usage: node render.js out.mp4 [w h] [--from N --to M] | node render.js --stills 0,50,100 [w h]
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const { chromium } = require('playwright');
const args = process.argv.slice(2);
const stills = args[0] === '--stills' ? args[1].split(',').map(Number) : null;
const out = stills ? null : args[0];
const nums = args.filter(a => /^\d+$/.test(a)).map(Number);
const [W, H] = stills ? [nums[0] || 540, nums[1] || 960] : [nums[0] || 1080, nums[1] || 1920];
const opt = k => { const i = args.indexOf(k); return i >= 0 ? +args[i + 1] : undefined; };
const root = __dirname;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.otf': 'font/otf', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
srv.listen(0, async () => {
  const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 400, height: 400 } });
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.error('[page]', m.text()); });
  p.on('pageerror', e => console.error('[pageerror]', e.message));
  await p.goto(`http://localhost:${port}/index.html?w=${W}&h=${H}&cut=${process.env.CUT || "demo"}&dbg=${process.env.DBG || ""}`);
  await p.waitForFunction('window.ready === true', null, { timeout: 120000 });
  const total = await p.evaluate('window.TOTAL');
  if (stills) {
    fs.mkdirSync(path.join(root, process.env.STILLS || 'stills'), { recursive: true });
    for (const n of stills) { const d = await p.evaluate(n => window.renderFrame(n), n); fs.writeFileSync(path.join(root, process.env.STILLS || 'stills', `f${String(n).padStart(4, '0')}.png`), Buffer.from(d.split(',')[1], 'base64')); console.log('still', n); }
  } else {
    const from = opt('--from') ?? 0, to = opt('--to') ?? total - 1;
    const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'png', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', '30', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now();
    for (let n = from; n <= to; n++) {
      const d = await p.evaluate(n => window.renderFrame(n), n);
      if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
      if (n % 15 === 0) console.log(`frame ${n}/${to}  ${((Date.now() - t0) / 1000 / (n - from + 1)).toFixed(2)} s/frame`);
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
  }
  await b.close(); srv.close();
});
