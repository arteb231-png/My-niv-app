// Зберігає таблицю таймінгу сторінки (SENT, WORDS, SUBS) у timing.json — для звуку й перевірок.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.dirname(new URL(import.meta.url).pathname);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
await page.route('**/*', (route) => { const u = route.request().url();
  if (u.includes('gsap/')) return route.fulfill({ path: path.join(ROOT, 'node_modules/gsap/dist/gsap.min.js'), contentType: 'text/javascript' });
  if (u.includes('three@0.170.0/')) return route.fulfill({ path: path.join(ROOT, 'node_modules/three', u.split('three@0.170.0/')[1]), contentType: 'text/javascript' });
  if (u.startsWith('file://')) return route.continue(); return route.abort(); });
await page.goto(`file://${ROOT}/index.html?clean=1&w=360&h=640`);
await page.waitForFunction(() => window.ready === true, null, { timeout: 300000 });
fs.writeFileSync(path.join(ROOT, 'timing.json'), JSON.stringify(await page.evaluate(() => window.TIMING), null, 1));
await browser.close(); console.log('timing.json');
