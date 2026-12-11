// Renders every shot to ../shots/<id>.png at 1080x1920.  node render.mjs [ids...]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, '..', 'shots');
fs.mkdirSync(out, { recursive: true });
const ids = process.argv.slice(2).length ? process.argv.slice(2) : Array.from({ length: 22 }, (_, i) => String(i + 1).padStart(2, '0'));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
await page.route('http://local/**', (route) => {
  const p = path.join(here, decodeURIComponent(new URL(route.request().url()).pathname));
  const type = p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream';
  route.fulfill({ status: 200, contentType: type, body: fs.readFileSync(p) });
});
page.on('pageerror', (e) => console.error('pageerror', e.message));
for (const id of ids) {
  const t = Date.now();
  await page.goto(`http://local/index.html?shot=${id}`);
  await page.waitForFunction(() => window.__done, null, { timeout: 180000 });
  const done = await page.evaluate(() => window.__done);
  if (done !== 'ok') { console.error(id, done); continue; }
  await page.locator('canvas').screenshot({ path: path.join(out, `${id}.png`) });
  console.log(id, ((Date.now() - t) / 1000).toFixed(1) + 's');
}
await browser.close();
