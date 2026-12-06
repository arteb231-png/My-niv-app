// Вивантаження сцени й станів для Blender: node bxrun.js <out_dir> [f0 f1]
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { chromium } = require('playwright');
const ROOT = __dirname;
const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.otf': 'font/otf' }[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const [out, a0, a1] = process.argv.slice(2); fs.mkdirSync(path.join(out, 'tex'), { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 270, height: 480 } });
  pg.on('pageerror', (e) => console.log('PAGEERR', e.message)); pg.on('console', (m) => m.type() === 'error' && console.log('ERR', m.text().slice(0, 200)));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/index.html?w=270&bx=1`); await pg.waitForFunction('window.ready === true', null, { timeout: 120000 });
  const saveImg = (url) => { const buf = Buffer.from(url.split(',')[1], 'base64'), h = crypto.createHash('md5').update(buf).digest('hex').slice(0, 16);
    const f = path.join(out, 'tex', h + '.png'); if (!fs.existsSync(f)) fs.writeFileSync(f, buf); return h; };
  const meta = await pg.evaluate(() => window.bx.prep());
  meta.spriteTex = meta.spriteTex.map(saveImg);
  fs.writeFileSync(path.join(out, 'scene.glb'), Buffer.from(await pg.evaluate(() => window.bx.glb()), 'base64'));
  const NF = await pg.evaluate(() => window.bx.NF), FPS = 30;
  // віртуальна шкала: сегменти одного дубля поспіль, з полями ±1 кадр для розмиття руху
  const jobs = []; for (let f = 0; f < NF; f++) for (const [id, w] of await pg.evaluate((t) => window.bx.layers(t), f / FPS)) if (w > 1e-3) jobs.push({ f, id, w });
  const ORDER = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6a', 'T6b', 'T7', 'T8', 'T9'];
  jobs.sort((x, y) => ORDER.indexOf(x.id) - ORDER.indexOf(y.id) || x.f - y.f);
  const segs = []; for (const j of jobs) { const s = segs[segs.length - 1]; if (s && s.id === j.id && s.jobs[s.jobs.length - 1].f === j.f - 1) s.jobs.push(j); else segs.push({ id: j.id, jobs: [j] }); }
  const vlist = []; let vf = 1;
  for (const s of segs) { vf += 2; vlist.push({ vf: vf++, f: s.jobs[0].f - 1, id: s.id, w: 0, pad: 1 });
    for (const j of s.jobs) vlist.push({ vf: vf++, f: j.f, id: j.id, w: j.w, pad: 0 });
    vlist.push({ vf: vf++, f: s.jobs[s.jobs.length - 1].f + 1, id: s.id, w: 0, pad: 1 }); }
  meta.vframes = vf; meta.nf = NF;
  fs.writeFileSync(path.join(out, 'meta.json'), JSON.stringify(meta));
  const fd = fs.openSync(path.join(out, 'frames.jsonl'), 'w'); const t0 = Date.now();
  for (const [k, v] of vlist.entries()) {
    const r = await pg.evaluate(([t, id]) => window.bx.frame(t, id), [v.f / FPS, v.id]);
    r.tex = r.tex.map(([i, u]) => [i, saveImg(u)]); Object.assign(r, v);
    fs.writeSync(fd, JSON.stringify(r) + '\n');
    if (k % 200 === 0) console.log('vf', k, '/', vlist.length, ((Date.now() - t0) / 1000).toFixed(0) + 's');
  }
  fs.closeSync(fd); console.log('DONE', vlist.length, NF); await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
