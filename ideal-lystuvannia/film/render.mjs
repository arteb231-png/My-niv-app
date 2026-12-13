// Рендер кадрів: node render.mjs START END [W H] → frames/f00000.jpg (пропускає готові)
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [s0, s1, w = 720, h = 1280, dir = 'frames'] = process.argv.slice(2);
fs.mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: +w, height: +h } });
page.on('pageerror', (e) => console.log('pageerror:', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text()); });
await page.goto(`http://localhost:8766/film/index.html?w=${w}&h=${h}`);
await page.waitForFunction('window.__ready === true', null, { timeout: 300000 });
const t0 = Date.now(); let n = 0;
for (let f = +s0; f < +s1; f++) {
  const p = `${dir}/f${String(f).padStart(5, '0')}.jpg`;
  if (fs.existsSync(p) && dir === 'frames') continue;
  const url = await page.evaluate((f) => window.renderFrame(f), f);
  fs.writeFileSync(p, Buffer.from(url.split(',')[1], 'base64'));
  n++;
  if (n % 30 === 0) console.log(`f${f} ${((Date.now() - t0) / n / 1000).toFixed(2)} с/кадр`);
}
await browser.close();
