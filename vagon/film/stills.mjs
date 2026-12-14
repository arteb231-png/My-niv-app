// Пробні кадри: node stills.mjs 0,60,300 [W H]
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [list, w = 360, h = 640] = process.argv.slice(2);
fs.mkdirSync('stills', { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: +w, height: +h } });
page.on('pageerror', (e) => console.log('pageerror:', e.message, e.stack));
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('console:', m.text().slice(0, 300)); });
const t0 = Date.now();
await page.goto(`http://localhost:8767/film/index.html?w=${w}&h=${h}`);
await page.waitForFunction('window.__ready === true', null, { timeout: 300000 });
console.log('init', ((Date.now() - t0) / 1000).toFixed(1), 's');
for (const f of list.split(',').map(Number)) {
  const t1 = Date.now();
  const url = await page.evaluate((f) => window.renderFrame(f), f);
  fs.writeFileSync(`stills/s${String(f).padStart(5, '0')}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
  console.log('f', f, ((Date.now() - t1) / 1000).toFixed(2), 's');
}
await browser.close();
