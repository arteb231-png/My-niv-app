// Експорт кадрів: index.html відкривається як є, CDN-бібліотеки підміняються локальними копіями з node_modules.
// node render.mjs [--frames a-b | --list 10,95,300] [--out frames] [--w 720 --h 1280]
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.dirname(new URL(import.meta.url).pathname);
const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => (v.startsWith('--') ? [...a, [v.slice(2), arr[i + 1]]] : a), []));
const W = +(args.w || 720), H = +(args.h || 1280), OUT = path.resolve(ROOT, args.out || 'frames');
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.route('**/*', (route) => {
  const u = route.request().url();
  let f = null;
  if (u.includes('cdnjs.cloudflare.com/ajax/libs/gsap/')) f = path.join(ROOT, 'node_modules/gsap/dist/gsap.min.js');
  else if (u.includes('cdn.jsdelivr.net/npm/three@0.170.0/')) f = path.join(ROOT, 'node_modules/three', u.split('three@0.170.0/')[1]);
  else if (u.startsWith('file://')) return route.continue();
  if (f) return route.fulfill({ path: f, contentType: 'text/javascript' });
  return route.abort();  // Google Fonts тощо — офлайн; субтитри падають на системний Inter Black
});
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
page.on('console', (m) => { if (m.type() === 'error' || m.text().startsWith('[гра]')) console.log('[console]', m.text()); });
await page.goto(`file://${ROOT}/index.html?clean=1&w=${W}&h=${H}`);
await page.waitForFunction(() => window.ready === true, null, { timeout: 180000 });
const total = Math.round(await page.evaluate(() => window.OPENER.DURATION * 30));
const [a, b] = (args.frames || `0-${total - 1}`).split('-').map(Number);
const list = args.list ? args.list.split(',').map(Number) : Array.from({ length: (b ?? a) - a + 1 }, (_, k) => a + k);
const t0 = Date.now();
for (const i of list) {
  const url = await page.evaluate((i) => window.renderFrame(i), i);
  fs.writeFileSync(path.join(OUT, `f${String(i).padStart(4, '0')}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
  if (i % 30 === 0) console.log(`frame ${i}/${b ?? a} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
await browser.close();
