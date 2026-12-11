// One function per shot of story.json. Each builds its scene and sets the camera.
// Keep faces and key objects above ~60% of the frame height: captions sit around 65%.
import * as THREE from 'three';
import {
  soldier, bowl, lantern, crate, pickaxe, label, trench, soilSection, barbedWire, part, toon, C, rng,
  nightLights, dawnLights, nightSky, dawnSky, moon, look, glowTex,
} from './lib.js';

const fisher = (o = {}) => soldier({ kind: 'fisher', ...o });
const sergeant = (o = {}) => soldier({ kind: 'sergeant', ...o });
const commander = (o = {}) => soldier({ kind: 'commander', ...o });
const at = (obj, x, y, z, ry = 0) => { obj.position.set(x, y, z); obj.rotation.y = ry; return obj; };

function night(scene, s = 1) { nightSky(scene); moon(scene, -60, 120, -250, 12); return nightLights(scene, s); }
function dawn(scene, s = 1) { dawnSky(scene); return dawnLights(scene, s); }

function smoke(scene, x, y, z, n, spread, color, seed, size = 1) {
  const r = rng(seed);
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const m = part(new THREE.SphereGeometry(size * (0.5 + r() * 0.8), 14, 10), toon(color), x + (r() - 0.5) * spread, y + r() * spread * 0.6, z + (r() - 0.5) * spread * 0.5, 0.03);
    g.add(m);
  }
  scene.add(g);
  return g;
}

function sapper(o = {}) {
  return soldier({ kind: 'enemy', expr: 'stern', ...o });
}

export const SHOTS = {
  // Щоночі він ставив на дно окопу миску з водою.
  '01': ({ scene, camera }) => {
    night(scene, 0.8);
    scene.add(trench({ x0: -8, x1: 8 }));
    const f = at(fisher({ pose: 'crouch', armL: 'hold', armR: 'hold', expr: 'neutral' }), 0, 0.05, -0.15);
    f.userData.head.rotation.x = 0.08;
    scene.add(f);
    scene.add(at(bowl(0), 0, 0.06, 0.72));
    scene.add(at(lantern(7), 0.75, 0.06, 0.5));
    look(camera, [0.3, 2.5, 3.7], [0, 0.95, 0.15], 42);
  },
  // І годинами на неї дивився. Навмисно.
  '02': ({ scene, camera }) => {
    night(scene, 0.8);
    scene.add(trench({ x0: -10, x1: 10 }));
    const f = at(fisher({ pose: 'sit', armL: 'hold', armR: 'hold' }), 0, 0.5, -0.75);
    f.userData.head.rotation.x = 0.5;
    scene.add(f);
    scene.add(at(bowl(0), 0, 0.06, 0.35));
    scene.add(at(lantern(6), -0.6, 0.5, -0.8));
    for (const [x, ry] of [[-2.2, 0.3], [2.3, -0.4], [3.6, -0.2]]) {
      const s = at(soldier({ pose: 'sit', expr: 'sleep', armL: 'hip', armR: 'hip' }), x, 0.5, -0.75, ry);
      scene.add(s);
    }
    const z = label('z z z', { size: 0.45, color: '#c9d6ff', font: '700 110px Inter' });
    z.position.set(-2.0, 3.0, -0.6);
    scene.add(z);
    look(camera, [0.4, 2.2, 4.6], [0.2, 1.0, -0.2], 42);
  },
  // За сто метрів від ворога.
  '03': ({ scene, camera }) => {
    night(scene, 0.9);
    scene.add(trench({ x0: -30, x1: 30, wire: true }));
    const far = trench({ x0: -40, x1: 40, wire: false, seed: 9 });
    far.position.z = -40;
    scene.add(far);
    barbedWire(scene, -40, 40, -34, 2.6, 4);
    scene.add(at(fisher({ pose: 'sit', armL: 'hold', armR: 'hold' }), 0, 0.5, -0.75));
    scene.add(at(lantern(9), 0.6, 0.5, -0.7));
    // flare over the enemy line
    const flare = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff4c0 }));
    flare.position.set(8, 16, -36);
    scene.add(flare);
    const fl = new THREE.PointLight(0xfff0b0, 400, 60, 1.6);
    fl.position.copy(flare.position);
    scene.add(fl);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xfff0b0, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.set(9, 9, 1); halo.position.copy(flare.position);
    scene.add(halo);
    // distance marker
    const pts = [];
    for (let i = 0; i <= 40; i++) pts.push(new THREE.Vector3(1.5, 2.5, -2 - i * 0.92));
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: 0xffe9b0, dashSize: 0.8, gapSize: 0.6, depthTest: false }));
    line.computeLineDistances();
    line.renderOrder = 9;
    scene.add(line);
    const l = label('100 м', { size: 2.2 });
    l.position.set(1.5, 6, -20);
    scene.add(l);
    look(camera, [3, 11, 10], [1, 2, -22], 44);
  },
  // Бачите, у 1916 році війна пішла під землю.
  '04': ({ scene, camera }) => {
    night(scene, 1.1);
    const sec = soilSection({ x0: -14, x1: 14, top: 0, holes: [
      { x0: -2.0, x1: 2.0, y0: -2.2, y1: 0.01, back: 0x4a3220 },
      { x0: -9, x1: 6, y0: -9, y1: -7.6, timber: true },
    ] });
    scene.add(sec);
    scene.add(at(soldier({ armL: 'down', armR: 'down', expr: 'neutral' }), -0.6, -2.15, 0.5));
    scene.add(at(fisher({ armL: 'hold', armR: 'hold' }), 0.8, -2.15, 0.5));
    scene.add(at(lantern(5), -4, -7.55, 0.6));
    scene.add(at(sapper({ armL: 'up', armR: 'up' }), 4.6, -9, 0.6, -Math.PI / 2));
    const y = label('1916', { size: 2.4, color: '#ffe9b0' });
    y.position.set(0, 4.2, 0);
    scene.add(y);
    look(camera, [0, -2.5, 19], [0, -3.2, 0], 50);
  },
  // Обидві сторони копали тунелі під чужі окопи,
  '05': ({ scene, camera }) => {
    night(scene, 1.1);
    const sec = soilSection({ x0: -16, x1: 16, holes: [
      { x0: -11, x1: -8.5, y0: -2.2, y1: 0.01, back: 0x4a3220 },
      { x0: 8.5, x1: 11, y0: -2.2, y1: 0.01, back: 0x4a3220 },
      { x0: -10.5, x1: 4, y0: -7.4, y1: -6.1, timber: true },
      { x0: -4, x1: 10.5, y0: -11.4, y1: -10.1, timber: true },
    ] });
    scene.add(sec);
    scene.add(at(soldier({}), -9.8, -2.15, 0.5));
    scene.add(at(sapper({}), 9.8, -2.15, 0.5));
    // our sapper digging right, their sapper digging left
    scene.add(at(soldier({ armL: 'up', armR: 'up', pose: 'crouch' }), 3.0, -7.35, 0.6, Math.PI / 2));
    scene.add(at(sapper({ armL: 'up', armR: 'up', pose: 'crouch' }), -3.0, -11.35, 0.6, -Math.PI / 2));
    scene.add(at(lantern(4), -6, -7.35, 0.6));
    scene.add(at(lantern(4), 6, -11.35, 0.6));
    // arrows of direction
    const a1 = label('→', { size: 1.8 }); a1.position.set(-1, -5.4, 0.5); scene.add(a1);
    const a2 = label('←', { size: 1.8 }); a2.position.set(1, -12.4, 0.5); scene.add(a2);
    look(camera, [0, -4.5, 24], [0, -5.2, 0], 52);
  },
  // щоб висадити їх у повітря.
  '06': ({ scene, camera }) => {
    night(scene, 1.0);
    const sec = soilSection({ x0: -10, x1: 10, holes: [
      { x0: -2.2, x1: 2.2, y0: -2.2, y1: 0.01, back: 0x4a3220 },
      { x0: -3.5, x1: 3.5, y0: -7.2, y1: -5.4, back: 0x3a1a10, timber: true },
    ] });
    scene.add(sec);
    for (const x of [-0.8, 0.9]) scene.add(at(soldier({ expr: 'sleep', pose: 'sit' }), x, -2.15, 0.5));
    let i = 0;
    for (const [x, y] of [[-1.3, 0], [-0.65, 0], [0, 0], [0.65, 0], [1.3, 0], [-0.98, 0.4], [-0.33, 0.4], [0.33, 0.4], [0.98, 0.4], [0, 0.8]]) {
      scene.add(at(crate(), x, -7.15 + y, 0.6 + (i++ % 2) * 0.05));
    }
    const glow = new THREE.PointLight(0xff3a20, 30, 8, 1.6);
    glow.position.set(0, -6.0, 2);
    scene.add(glow);
    // fuse wire to the side
    const pts = [new THREE.Vector3(1.6, -7.0, 0.7), new THREE.Vector3(3, -7.1, 0.7), new THREE.Vector3(6, -6.9, 0.7), new THREE.Vector3(9, -7.0, 0.7)];
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.04, 6), new THREE.MeshBasicMaterial({ color: 0x111111 })));
    look(camera, [0, -2.6, 13.5], [0, -3.6, 0], 50);
  },
  // А солдати сміялися. Його прозвали Рибалкою.
  '07': ({ scene, camera }) => {
    night(scene, 0.85);
    scene.add(trench({ x0: -8, x1: 8 }));
    scene.add(at(lantern(8), 0.2, 0.5, -0.85));
    scene.add(at(sergeant({ expr: 'laugh', armL: 'hip', armR: 'point' }), -0.9, 0.04, 0.0, 0.5));
    scene.add(at(soldier({ expr: 'laugh', armL: 'hip', armR: 'hip' }), -2.1, 0.04, -0.3, 0.6));
    scene.add(at(soldier({ expr: 'laugh', armL: 'down', armR: 'up' }), 0.5, 0.5, -0.75, -0.2));
    const f = at(fisher({ pose: 'sit', armL: 'hold', armR: 'hold' }), 2.1, 0.5, -0.75, -0.6);
    f.userData.head.rotation.x = 0.5;
    scene.add(f);
    scene.add(at(bowl(0), 2.4, 0.06, 0.15));
    look(camera, [0.2, 2.1, 7.4], [0.1, 1.5, -0.3], 46);
  },
  // «Ну що, Рибалко, клює?»
  '08': ({ scene, camera }) => {
    night(scene, 0.85);
    scene.add(trench({ x0: -6, x1: 6 }));
    scene.add(at(lantern(7), 0.9, 0.5, -0.85));
    const s = at(sergeant({ expr: 'laugh', armL: 'hip', armR: 'point' }), 0, 0.04, 0, 0.15);
    scene.add(s);
    look(camera, [0.6, 2.0, 2.5], [0, 1.85, 0], 40);
  },
  // Він лише всміхався. «Мій батько копав колодязі.
  '09': ({ scene, camera }) => {
    night(scene, 0.7);
    scene.add(trench({ x0: -6, x1: 6 }));
    const f = at(fisher({ pose: 'sit', expr: 'smile', armL: 'hold', armR: 'hold' }), 0, 0.5, -0.75);
    f.userData.head.rotation.x = 0.15;
    scene.add(f);
    scene.add(at(lantern(9), 0.7, 0.5, -0.4));
    look(camera, [-0.5, 1.8, 1.7], [0, 1.6, -0.75], 40);
  },
  // Земля завжди щось каже воді.»
  '10': ({ scene, camera }) => {
    night(scene, 1.0);
    const sec = soilSection({ x0: -6, x1: 6, top: 0, bottom: -9 });
    scene.add(sec);
    scene.add(at(bowl(0.5, 1), 0, 0.0, -0.6)).children.at(-1).scale.setScalar(2.2);
    scene.add(at(lantern(5), 1.1, 0, -0.9));
    // sound rings rising through the soil toward the bowl
    for (let i = 0; i < 5; i++) {
      const r = 0.9 + i * 0.9;
      const arc = new THREE.Mesh(new THREE.TorusGeometry(r, 0.05, 6, 64, Math.PI * 0.6), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 1 - i * 0.16 }));
      arc.rotation.z = Math.PI * 0.2;
      arc.position.set(0, -6.5 + 0.0, 0.1);
      arc.scale.set(1, 1, 1);
      arc.position.y = -5.2;
      scene.add(arc);
    }
    const pick = at(pickaxe(), 0, -5.5, 0.3);
    pick.rotation.z = 0.7;
    scene.add(pick);
    look(camera, [0, 0.9, 5.2], [0, -1.4, 0], 50);
  },
  // Інші слухали ворога вухами. Вартові дивилися в темряву.
  '11': ({ scene, camera }) => {
    night(scene, 0.9);
    scene.add(trench({ x0: -10, x1: 10 }));
    scene.add(at(soldier({ armL: 'down', armR: 'ear', look: 0.3 }), -1.2, 0.5, -0.75, Math.PI));
    scene.add(at(soldier({ armL: 'forward', armR: 'forward' }), 0.6, 0.5, -0.75, Math.PI));
    scene.add(at(soldier({ armL: 'down', armR: 'ear', look: -0.3 }), 2.4, 0.5, -0.75, Math.PI));
    look(camera, [0.9, 1.7, 5.6], [0.6, 2.5, -3], 46);
  },
  // А потім, однієї тихої ночі, вода в мисці здригнулася.
  '12': ({ scene, camera }) => {
    night(scene, 0.6);
    scene.add(trench({ x0: -5, x1: 5 }));
    const f = at(fisher({ pose: 'crouch', expr: 'wide', armL: 'hold', armR: 'hold' }), 0, 0.05, -0.4);
    f.userData.head.rotation.x = 0.12;
    scene.add(f);
    scene.add(at(bowl(0.7, 2), 0, 0.06, 0.55));
    scene.add(at(lantern(7), 0.7, 0.06, 0.3));
    look(camera, [0.1, 2.3, 2.8], [0, 0.95, 0.1], 42);
  },
  // Раз. Ще раз. Брижі.
  '13': ({ scene, camera }) => {
    night(scene, 0.6);
    scene.add(trench({ x0: -4, x1: 4, wire: false }));
    scene.add(at(bowl(1.6, 4.0), 0, 0.06, 0.2));
    scene.add(at(lantern(8), 0.6, 0.06, -0.3));
    look(camera, [0, 1.05, 0.62], [0, 0.1, 0.17], 40);
  },
  // Глибоко під ними хтось копав.
  '14': ({ scene, camera }) => {
    night(scene, 1.0);
    const sec = soilSection({ x0: -10, x1: 10, holes: [
      { x0: -2.0, x1: 2.0, y0: -2.2, y1: 0.01, back: 0x4a3220 },
      { x0: -9, x1: 3, y0: -8.6, y1: -7.0, timber: true },
    ] });
    scene.add(sec);
    const f = at(fisher({ pose: 'crouch', expr: 'wide', armL: 'hold', armR: 'hold' }), 0, -2.15, 0.5);
    scene.add(f);
    scene.add(at(bowl(1.2, 1), 0.2, -2.15, 1.2));
    scene.add(at(sapper({ armL: 'up', armR: 'up', pose: 'crouch' }), 2.1, -8.5, 0.6, Math.PI / 2));
    scene.add(at(sapper({ armL: 'carry', armR: 'carry' }), -1.2, -8.5, 0.6, Math.PI / 2));
    scene.add(at(lantern(5), -4, -8.5, 0.6));
    for (let i = 0; i < 4; i++) {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.8 + i * 0.85, 0.045, 6, 48, Math.PI * 0.5), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.9 - i * 0.18 }));
      arc.rotation.z = Math.PI * 0.25;
      arc.position.set(3.0, -6.6, 0.4);
      scene.add(arc);
    }
    look(camera, [0, -4.2, 15], [0, -4.8, 0], 50);
  },
  // Вартові нічого не чули. А під ними вже несли вибухівку.
  '15': ({ scene, camera }) => {
    night(scene, 1.0);
    const sec = soilSection({ x0: -10, x1: 10, holes: [
      { x0: -2.4, x1: 2.4, y0: -2.2, y1: 0.01, back: 0x4a3220 },
      { x0: -9, x1: 9, y0: -8.6, y1: -7.0, timber: true },
    ] });
    scene.add(sec);
    scene.add(at(soldier({ armL: 'down', armR: 'down' }), -1, -2.15, 0.4, Math.PI * 0.85));
    scene.add(at(soldier({ armL: 'down', armR: 'down' }), 1, -2.15, 0.4, Math.PI * 1.15));
    for (const x of [-3.2, -0.2, 2.8]) {
      const s = at(sapper({ armL: 'carry', armR: 'carry' }), x, -8.5, 0.6, Math.PI / 2);
      scene.add(s);
      scene.add(at(crate(), x + 0.55, -7.35, 0.6));
    }
    scene.add(at(lantern(5), -6, -8.5, 0.6));
    const q = label('?', { size: 1.4, color: '#c9d6ff' });
    q.position.set(0, 1.4, 0.5);
    scene.add(q);
    look(camera, [0, -4.2, 15], [0, -4.8, 0], 50);
  },
  // Рибалка підняв тривогу. Командир не вірив,
  '16': ({ scene, camera }) => {
    night(scene, 0.85);
    scene.add(trench({ x0: -8, x1: 8 }));
    // a shell-casing gong on a post
    const post = part(new THREE.BoxGeometry(0.12, 2.2, 0.12), toon(C.woodDark), -0.9, 1.1, -0.7);
    scene.add(post);
    const gong = part(new THREE.CylinderGeometry(0.16, 0.16, 0.7, 20), toon(0xc8a050), -0.9, 1.6, -0.45);
    scene.add(gong);
    scene.add(at(lantern(8), 0.6, 0.5, -0.8));
    scene.add(at(fisher({ expr: 'shout', armL: 'shout', armR: 'point' }), 0, 0.04, -0.1, -0.3));
    scene.add(at(commander({ expr: 'stern', armL: 'hip', armR: 'hip' }), 2.0, 0.04, 0.1, -0.7));
    scene.add(at(soldier({ expr: 'wide', pose: 'sit', armL: 'up', armR: 'down' }), -2.2, 0.5, -0.75, 0.4));
    const t = label('!', { size: 1.1, color: '#ffcc33' });
    t.position.set(-0.2, 3.3, 0);
    scene.add(t);
    look(camera, [0.4, 2.0, 6.0], [0.4, 1.5, -0.3], 44);
  },
  // поки сам не побачив воду.
  '17': ({ scene, camera }) => {
    night(scene, 0.7);
    scene.add(trench({ x0: -5, x1: 5, wire: false }));
    const c = at(commander({ expr: 'wide', pose: 'crouch', armL: 'hold', armR: 'hip' }), 0, 0.05, -0.35);
    c.userData.head.rotation.x = 0.5;
    scene.add(c);
    scene.add(at(bowl(1.3, 3), 0, 0.06, 0.6));
    scene.add(at(lantern(7), -0.7, 0.06, 0.4));
    scene.add(at(fisher({ armL: 'point', armR: 'down', expr: 'neutral' }), 1.2, 0.04, -0.6, -0.5));
    look(camera, [0.4, 2.4, 3.3], [0.3, 1.0, 0.0], 44);
  },
  // Роту вивели з окопу за двадцять хвилин.
  '18': ({ scene, camera }) => {
    dawnSky(scene);
    dawnLights(scene, 0.45);
    scene.fog = new THREE.FogExp2(0x5a4a6a, 0.03);
    const t = trench({ x0: -4, x1: 40, wire: false, groundColor: 0x4a3a2c });
    t.rotation.y = -Math.PI / 2;
    scene.add(t);
    const r = rng(5);
    for (let i = 0; i < 12; i++) {
      const s = at(soldier({ armL: i % 3 ? 'carry' : 'down', armR: i % 4 ? 'down' : 'hold' }), (r() - 0.5) * 0.6, 0.04, -1.5 - i * 1.6, Math.PI);
      scene.add(s);
    }
    scene.add(at(fisher({ armL: 'hold', armR: 'wave', look: Math.PI }), 0.1, 0.04, 0.6, Math.PI));
    const l = at(lantern(5), -0.6, 0.04, 0.2);
    scene.add(l);
    const tl = label('20 хв', { size: 1.1 });
    tl.position.set(0, 4.2, -8);
    scene.add(tl);
    look(camera, [0.9, 2.6, 4.6], [0, 1.6, -6], 46);
  },
  // На світанку земля злетіла в небо.
  '19': ({ scene, camera }) => {
    dawn(scene, 1.0);
    const ground = new THREE.Mesh(new THREE.BoxGeometry(300, 0.3, 300), toon(0x5a4530));
    ground.position.y = -0.15; ground.receiveShadow = true;
    scene.add(ground);
    barbedWire(scene, -60, 60, -30, 0, 3);
    const r = rng(19);
    // eruption column
    const cx = 0, cz = -45;
    for (let i = 0; i < 70; i++) {
      const h = r() * 34;
      const spread = 3 + h * 0.35;
      const col = new THREE.Color(0x5a3a24).lerp(new THREE.Color(0xff8a3a), Math.max(0, 1 - h / 14) * r());
      const s = part(new THREE.SphereGeometry(1.5 + r() * 2.8, 14, 10), toon(col.getHex()), cx + (r() - 0.5) * spread, h, cz + (r() - 0.5) * spread * 0.5, 0.08);
      scene.add(s);
    }
    // fire core
    const core = new THREE.Mesh(new THREE.SphereGeometry(5, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffc060 }));
    core.position.set(cx, 3, cz + 2);
    scene.add(core);
    const fl = new THREE.PointLight(0xff9040, 3000, 120, 1.5);
    fl.position.set(cx, 8, cz + 10);
    scene.add(fl);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffa040, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.set(40, 40, 1); halo.position.set(cx, 8, cz + 4);
    scene.add(halo);
    // debris clods
    for (let i = 0; i < 40; i++) {
      const d = part(new THREE.BoxGeometry(0.6, 0.4, 0.5), toon(0x3a2818), cx + (r() - 0.5) * 50, 10 + r() * 32, cz + (r() - 0.5) * 20, 0.04);
      d.rotation.set(r() * 3, r() * 3, r() * 3);
      scene.add(d);
    }
    // our company watching from the reserve line, backs to camera
    for (let i = 0; i < 7; i++) {
      const s = at(soldier({ armL: i % 2 ? 'down' : 'hold', armR: i === 3 ? 'up' : 'down' }), -6 + i * 2, 0, 6 + (i % 2) * 0.8, Math.PI);
      s.scale.setScalar(1.15);
      scene.add(s);
    }
    look(camera, [0, 3.2, 16], [0, 12, -40], 48);
  },
  // Окоп був порожній. Ніхто не загинув.
  '20': ({ scene, camera }) => {
    dawn(scene, 0.9);
    scene.fog = new THREE.FogExp2(0xc08a70, 0.03);
    const t = trench({ x0: -10, x1: 10, wire: false, groundColor: 0x5a4530 });
    scene.add(t);
    // crater and broken planks
    const cr = new THREE.Mesh(new THREE.TorusGeometry(3.6, 1.1, 10, 30), toon(0x4a3626));
    cr.rotation.x = Math.PI / 2; cr.scale.z = 0.5; cr.position.set(-4, 2.6, -5);
    scene.add(cr);
    const r = rng(20);
    for (let i = 0; i < 12; i++) {
      const p = part(new THREE.BoxGeometry(1.2, 0.08, 0.22), toon(C.wood), -2 + (r() - 0.5) * 6, 0.1 + r() * 0.4, (r() - 0.5) * 1.6, 0.01);
      p.rotation.set(r() - 0.5, r() * 3, r() - 0.5);
      scene.add(p);
    }
    smoke(scene, -4, 3, -5, 18, 5, 0x8a7a70, 3, 1.1);
    // the bowl, upright and still full, on the duckboards
    scene.add(at(bowl(0, 0), 0.6, 0.06, 0.45));
    look(camera, [4.2, 6.0, 7.5], [-1.2, 1.2, -2.0], 46);
  },
  // Того ранку Рибалка впіймав свій найбільший улов.
  '21': ({ scene, camera }) => {
    dawn(scene, 1.0);
    const ground = new THREE.Mesh(new THREE.BoxGeometry(200, 0.3, 200), toon(0x6a5a3a));
    ground.position.y = -0.15; ground.receiveShadow = true;
    scene.add(ground);
    const f = at(fisher({ expr: 'smile', armL: 'hold', armR: 'hold' }), 0, 0, 0, 0);
    scene.add(f);
    const b = at(bowl(0.3, 0), 0, 1.05, 0.75);
    b.rotation.x = 0.35;
    scene.add(b);
    scene.add(at(sergeant({ expr: 'laugh', armL: 'up', armR: 'hip', pipe: false }), -1.3, 0, -0.5, 0.4));
    scene.add(at(commander({ expr: 'smile', armL: 'hip', armR: 'down' }), 1.35, 0, -0.5, -0.4));
    scene.add(at(soldier({ expr: 'laugh', armL: 'up', armR: 'up' }), -2.6, 0, -1.4, 0.3));
    scene.add(at(soldier({ expr: 'smile', armL: 'wave', armR: 'down' }), 2.6, 0, -1.5, -0.3));
    look(camera, [0, 1.9, 5.8], [0, 1.8, 0], 42);
  },
  // Сто двадцять живих солдатів.
  '22': ({ scene, camera }) => {
    dawn(scene, 1.0);
    const ground = new THREE.Mesh(new THREE.BoxGeometry(300, 0.3, 300), toon(0x6a5a3a));
    ground.position.y = -0.15; ground.receiveShadow = true;
    scene.add(ground);
    const r = rng(22);
    for (let row = 0; row < 6; row++) {
      for (let i = 0; i < 9; i++) {
        const x = (i - 4) * 1.15 + (row % 2) * 0.55 + (r() - 0.5) * 0.2;
        const s = at(soldier({ expr: r() > 0.5 ? 'smile' : 'neutral', armL: r() > 0.7 ? 'up' : 'down', armR: r() > 0.8 ? 'wave' : 'down' }), x, 0, -2 - row * 1.4, (r() - 0.5) * 0.3);
        scene.add(s);
      }
    }
    scene.add(at(fisher({ expr: 'smile', armL: 'hold', armR: 'hold' }), 0, 0, 0.8));
    const b = at(bowl(0, 0), 0, 1.55, 1.45);
    b.rotation.x = 0.35;
    scene.add(b);
    const l = label('120', { size: 2.0 });
    l.position.set(0, 6.6, -6);
    scene.add(l);
    look(camera, [0, 4.6, 9.5], [0, 2.5, -3], 46);
  },
};
