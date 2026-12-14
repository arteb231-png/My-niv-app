// Headless-рендер сцен у PNG. Запуск: node shot.mjs (http-сервер на :8765 має працювати)
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || 'playwright');

const BASE = 'http://localhost:8767/personazhi/index.html';
const jobs = [
  ['line_front', 'view=line&rot=0'],
  ['line_34', 'view=line&rot=35'],
  ['line_profile', 'view=line&rot=90'],
  ['line_back', 'view=line&rot=160'],
  ['sil', 'view=sil&rot=0'],
  ['expr_providnytsia', 'view=expr&char=providnytsia'],
  ['expr_pasazhyr', 'view=expr&char=pasazhyr'],
  ...['night', 'day'].map((p) => ['tone_' + p, `view=tone&preset=${p}&w=1080&h=1080`]),
];
const only = process.argv[2];
fs.mkdirSync('renders', { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text()); });
page.on('pageerror', (e) => console.log('pageerror:', e.message));
const probes = {};
for (const [name, qs] of jobs) {
  if (only && !name.startsWith(only)) continue;
  await page.goto(`${BASE}?${qs}`);
  await page.waitForFunction('window.__done === true', null, { timeout: 120000 });
  const el = await page.$('canvas');
  await el.screenshot({ path: `renders/${name}.png` });
  probes[name] = await page.evaluate('window.__probe');
  console.log('ok', name);
}
fs.writeFileSync('renders/probes.json', JSON.stringify(probes, null, 1));
await browser.close();
