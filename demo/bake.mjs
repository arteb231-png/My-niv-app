// Запекти демо-сцену у demo/out/physics.json + cam.json і прогнати сторожі:
//   node demo/bake.mjs && node style/physics/cli.js demo/out/physics.json --cam demo/out/cam.json
import { mkdirSync, writeFileSync } from 'node:fs';
import { bake, cameraAt, FRAMES } from './scene.js';
import { saveBake } from '../style/physics/cli.js';

const { world, track } = bake();
mkdirSync(new URL('./out/', import.meta.url), { recursive: true });
saveBake(new URL('./out/physics.json', import.meta.url).pathname, world, track);
writeFileSync(new URL('./out/cam.json', import.meta.url), JSON.stringify(Array.from({ length: FRAMES }, (_, f) => { const c = cameraAt(f); return { x: c.x, y: c.y, z: c.z }; })));
console.log(`запечено ${track.length} кадрів, подій ${track.events.length}`);
for (const e of track.events) console.log(`  f=${String(e.frame).padStart(4, '0')} ${e.type} ${e.who ?? ''} ${e.with ?? e.prop ?? e.seat ?? ''}`);
