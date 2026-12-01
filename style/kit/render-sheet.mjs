// Рендер тестового аркуша: node style/kit/render-sheet.mjs [вихід.png] [сторінка?параметри]
// Сторінка відкривається з «https://kit.local/», файли — з цієї теки; three.js — з films/emu/node_modules (офлайн).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.dirname(new URL(import.meta.url).pathname);
const THREE_DIR = path.resolve(ROOT, '../../films/emu/node_modules/three');
const out = path.resolve(process.argv[2] || path.join(ROOT, 'sheet-r6.png'));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
await page.route('**/*', (route) => {
  const u = route.request().url();
  if (u.startsWith('https://kit.local/')) {
    const f = path.join(ROOT, u.slice('https://kit.local/'.length).split('?')[0]);
    return route.fulfill({ path: f, contentType: f.endsWith('.html') ? 'text/html' : 'text/javascript' });
  }
  if (u.includes('cdn.jsdelivr.net/npm/three@0.170.0/')) return route.fulfill({ path: path.join(THREE_DIR, u.split('three@0.170.0/')[1]), contentType: 'text/javascript' });
  return route.abort();
});
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.log('[console]', m.text()); });
await page.goto('https://kit.local/' + (process.argv[3] || 'sheet.html'));
await page.waitForFunction(() => window.done === true, null, { timeout: 300000 });
const url = await page.evaluate(() => document.getElementById('sheet').toDataURL('image/png'));
fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await browser.close();
console.log('ok', out);
