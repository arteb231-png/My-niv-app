// Скріншоти демо на кількох кадрах: node tools/shot.mjs out.png 0 45 160 299
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // встановлений глобально
import { spawn } from 'node:child_process';
const camArg = process.argv.find((a) => a.startsWith('--cam='));
const [out = 'demo/out/frames.png', ...fr] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const frames = fr.length ? fr.map(Number) : [0, 45, 160, 299];
const srv = spawn(process.execPath, [new URL('./serve.mjs', import.meta.url).pathname, '8093'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 500));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 540 * frames.length, height: 960 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto(`http://localhost:8093/demo/?frame=${frames[0]}${camArg ? '&cam=' + camArg.slice(6) : ''}`);
await page.waitForFunction(() => document.title.includes('ready'), null, { timeout: 120000 });
const shots = [];
for (const f of frames) {
  await page.evaluate((f) => window.showFrame(f), f);
  shots.push((await page.locator('#wrap').screenshot()).toString('base64'));
}
await page.setContent(`<body style="margin:0;display:flex">${shots.map((s) => `<img src="data:image/png;base64,${s}">`).join('')}</body>`);
await page.screenshot({ path: out });
await browser.close(); srv.kill();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('збережено', out);
