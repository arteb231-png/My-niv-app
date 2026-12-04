// node tools/render.mjs --frames a-b --out file.mp4   або   --stills t1,t2,... --dir out/
import { chromium } from 'playwright';
import { spawn } from 'child_process';
import fs from 'fs';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const port = arg('--port', '8765');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text().slice(0, 300)); });
page.on('pageerror', e => console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:${port}/src/index.html`);
await page.waitForFunction(() => window.FILM_READY === true, null, { timeout: 120000 });
await page.evaluate(() => document.fonts.ready);
const stage = await page.$('#stage');
if (arg('--stills')) {
  const dir = arg('--dir', 'stills'); fs.mkdirSync(dir, { recursive: true });
  for (const t of arg('--stills').split(',').map(Number)) {
    await page.evaluate(t => FILM.render(t), t);
    await stage.screenshot({ path: `${dir}/t${t.toFixed(2).padStart(7, '0')}.jpg`, type: 'jpeg', quality: 88 });
  }
} else {
  const fps = 30; const [a, b] = arg('--frames').split('-').map(Number);
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', arg('--out')], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let f = a; f < b; f++) {
    await page.evaluate(t => FILM.render(t), f / fps);
    const buf = await stage.screenshot({ type: 'jpeg', quality: 94 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if ((f - a) % 150 === 0) console.log(`frame ${f} (${((Date.now() - t0) / 1000 / Math.max(1, f - a + 1)).toFixed(2)} s/frame)`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
}
await browser.close();
