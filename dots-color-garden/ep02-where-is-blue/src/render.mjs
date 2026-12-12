// Usage (can run from any directory; the script first cds into its own demo/):
//       node render.mjs stills 1.9 3.1 ...   → stills/t_*.jpg (STILLS_DIR=out/check changes the output directory)
//       node render.mjs events               → events.json
//       node render.mjs video [workers] [render only these worker numbers, comma-separated]  → out/seg_*.mp4 + out/list.txt
import { chromium } from 'playwright-core';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
process.chdir(path.dirname(fileURLToPath(import.meta.url)));
import { serve } from './serve.mjs';
const EXE = process.env.PLAYWRIGHT_CHROME || undefined;   // undefined = the browser playwright-core finds
// no GPU in the cloud: software WebGL (SwiftShader); on a machine with a GPU set LEMO_ANGLE=gl (Linux/Windows) or metal (macOS)
const ANGLE = process.env.LEMO_ANGLE || 'swiftshader';
const ARGS = [`--use-angle=${ANGLE}`, '--enable-unsafe-swiftshader', '--enable-gpu', '--ignore-gpu-blocklist', '--font-render-hinting=none', '--force-color-profile=srgb'];
const FPS = parseInt(process.env.FPS || '30');
const QS = process.env.QS || '';
const mode = process.argv[2];
const { server, port } = await serve(process.cwd());
const URL = `http://127.0.0.1:${port}/index.html${QS}`;

async function openPage(browser) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.error('[page]', m.text().slice(0, 300)); });
  page.on('pageerror', e => console.error('[pageerror]', e.message));
  await page.goto(URL);
  await page.waitForFunction(() => window.READY === true, null, { timeout: 60000 });
  return page;
}
if (mode === 'stills') {
  const SD = process.env.STILLS_DIR || 'stills'; fs.mkdirSync(SD, { recursive: true });
  const browser = await chromium.launch({ executablePath: EXE, args: ARGS });
  const page = await openPage(browser);
  for (const ts of process.argv.slice(3)) {
    await page.evaluate(t => window.render(t), parseFloat(ts));
    await page.screenshot({ path: `${SD}/t_${ts}.jpg`, type: 'jpeg', quality: 90 });
  }
  await browser.close();
} else if (mode === 'events') {
  const browser = await chromium.launch({ executablePath: EXE, args: ARGS });
  const page = await openPage(browser);
  const ev = await page.evaluate(() => ({ dur: window.DUR, ev: window.EV }));
  fs.writeFileSync('events.json', JSON.stringify(ev));
  console.log('events', ev.ev.length, 'dur', ev.dur);
  await browser.close();
} else if (mode === 'video') {
  const Wk = parseInt(process.argv[3] || '6');
  const only = process.argv[4] ? process.argv[4].split(',').map(Number) : null;
  fs.mkdirSync('out', { recursive: true });
  const DUR = parseFloat(fs.readFileSync('story.js', 'utf8').match(/DUR = ([\d.]+)/)[1]);
  const FROM = parseFloat(process.env.FROM || '0'), TO = parseFloat(process.env.TO || DUR);
  const F0 = Math.round(FPS * FROM), TOTAL = Math.round(FPS * TO) - F0, per = Math.ceil(TOTAL / Wk), t0 = Date.now();
  await Promise.all([...Array(Wk)].map(async (_, w) => {
    if (only && !only.includes(w)) return;
    const a = F0 + w * per, b = F0 + Math.min(TOTAL, w * per + per);
    const br = await chromium.launch({ executablePath: EXE, args: ARGS });
    const page = await openPage(br);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', `out/seg_${w}.mp4`]);
    for (let f = a; f < b; f++) {
      await page.evaluate(t => window.render(t), f / FPS);
      const buf = await page.screenshot({ type: 'jpeg', quality: 95 });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if ((f - a) % 120 === 0) console.log(`w${w} ${f - a}/${b - a}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r)); await br.close();
  }));
  fs.writeFileSync('out/list.txt', [...Array(Wk)].map((_, w) => `file 'seg_${w}.mp4'`).join('\n'));
  console.log('done', ((Date.now() - t0) / 1000).toFixed(0) + 's');
}
server.close();
