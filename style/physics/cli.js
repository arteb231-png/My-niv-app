#!/usr/bin/env node
// Перевірка запеченої сцени: сторожі фізичного контакту на кожному кадрі (§23.2).
//   node style/physics/cli.js films/<назва>/physics.json [--cam cam.json] [--all]
// physics.json = { world: world.toJSON(), track: track.toJSON() }  (див. saveBake)
// cam.json     = [{x,y,z}, …] по кадрах (необов'язково) — сторож «Камера в геометрії».
// Вихід: рядки GUARD (стиснуті діапазонами; --all — кожен кадр), код 1, якщо є рівень A.
import { readFileSync, writeFileSync } from 'node:fs';
import { PhysicsWorld } from './world.js';
import { Track } from './sim.js';
import { checkTrack, formatIssue, summarize } from './guards.js';

export function saveBake(path, world, track) {
  writeFileSync(path, JSON.stringify({ world: world.toJSON(), track: track.toJSON() }));
}

const isMain = import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('physics/cli.js');
if (isMain) {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith('--'));
  if (!file) { console.error('використання: node style/physics/cli.js physics.json [--cam cam.json] [--all]'); process.exit(2); }
  const j = JSON.parse(readFileSync(file, 'utf8'));
  const world = PhysicsWorld.fromJSON(j.world);
  const track = Track.fromJSON(j.track);
  const ci = args.indexOf('--cam');
  const cameras = ci >= 0 ? JSON.parse(readFileSync(args[ci + 1], 'utf8')) : null;
  const res = checkTrack(world, track, { cameras });
  const lines = args.includes('--all') ? res.issues.map(formatIssue) : summarize(res.issues);
  for (const l of lines) console.log(l);
  const ev = {};
  for (const e of track.events) ev[e.type] = (ev[e.type] ?? 0) + 1;
  console.log(`кадрів ${track.length} · сторожів A: ${res.A} · B: ${res.B} · події: ${Object.entries(ev).map(([k, v]) => `${k}×${v}`).join(', ') || '—'}`);
  for (const e of track.events.filter((e) => ['stuck', 'sit-fail', 'grab-fail', 'place-fail', 'start-overlap', 'arrive-late', 'late', 'path-partial', 'seat-taken'].includes(e.type)))
    console.log(`УВАГА f=${String(e.frame).padStart(4, '0')} ${e.type} ${e.who ?? ''} ${JSON.stringify(e)}`);
  process.exit(res.A ? 1 : 0);
}
