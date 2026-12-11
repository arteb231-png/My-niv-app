// Запекти всі дублі, зберегти shots/<id>.json + камеру, прогнати сторожів (§23.2).
//   node films/low-door/bake.mjs   → код 1, якщо є GUARD A
import { writeFileSync, mkdirSync } from 'node:fs';
import { SHOTS, cameraAt, bakeAll } from './scene.js';
import { saveBake } from '../../style/physics/cli.js';
import { checkTrack, summarize } from '../../style/physics/guards.js';
const here = (p) => new URL(p, import.meta.url).pathname;
mkdirSync(here('shots'), { recursive: true });
const all = bakeAll();
let totalA = 0, totalB = 0;
const events = [];
for (const s of SHOTS) {
  const { world, track } = all[s.id], pre = s.pre ?? 0;
  const cams = Array.from({ length: track.length }, (_, k) => { const f = Math.max(s.from, s.from + k - pre); const c = cameraAt(Math.min(s.to - 1, f)); return { x: c.x, y: c.y, z: c.z }; });
  saveBake(here(`shots/${s.id}.json`), s.world(), track);
  writeFileSync(here(`shots/${s.id}.cam.json`), JSON.stringify(cams));
  // перевіряємо лише кадри, що потрапляють у фільм (pre — за кадром)
  const res = checkTrack(world, track, { cameras: cams });
  const vis = res.issues.filter((i) => i.frame >= pre);
  const A = vis.filter((i) => i.level === 'A').length, B = vis.filter((i) => i.level === 'B').length;
  totalA += A; totalB += B;
  console.log(`── ${s.id} [${s.from}–${s.to}) кадрів ${track.length} · A: ${A} · B: ${B}`);
  for (const l of summarize(vis)) console.log('  ' + l);
  for (const e of track.events) {
    const g = s.from + e.frame - pre;
    if (e.frame >= pre) events.push({ ...e, frame: g, shot: s.id });
    console.log(`  f=${String(g).padStart(4, '0')} (${String(e.frame - pre).padStart(3)}) ${e.type} ${e.who ?? ''} ${e.with ?? e.prop ?? e.seat ?? ''}${e.why ? ' ' + e.why : ''}`);
  }
}
writeFileSync(here('events.json'), JSON.stringify(events, null, 1));
console.log(`РАЗОМ сторожів A: ${totalA} · B: ${totalB}`);
process.exit(totalA ? 1 : 0);
