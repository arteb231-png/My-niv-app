// Ресторан «Кришталь»: прожита локація з трьома шарами глибини (§3.1).
// Палітра локації: глибокий бірюзовий + горіх + золото + бордо (герої — білі, сині, червоні).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTex, rng, OUT } from './tex.js';

export const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.75, ...o });
export const rbox = (w, h, d, r = 0.012) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2));

export function mesh(geo, mat, x, y, z, parent, opts = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = opts.cast ?? true;
  m.receiveShadow = opts.recv ?? true;
  if (opts.ry) m.rotation.y = opts.ry;
  if (opts.rz) m.rotation.z = opts.rz;
  if (opts.rx) m.rotation.x = opts.rx;
  parent.add(m);
  return m;
}

const woodTex = (base = '#6a4226', rep = [1, 1], seed = 3) => canvasTex(512, 512, (c, w, h) => {
  const r = rng(seed);
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    c.strokeStyle = `rgba(30,14,4,${0.08 + r() * 0.14})`; c.lineWidth = 1 + r() * 2;
    c.beginPath(); const y = r() * h; c.moveTo(0, y);
    for (let x = 0; x <= w; x += 32) c.lineTo(x, y + Math.sin(x * 0.02 + i) * 4 + (r() - 0.5) * 3);
    c.stroke();
  }
}, { repeat: rep });

// паркет «ялинка»
const parquet = canvasTex(1024, 1024, (c, w, h) => {
  const r = rng(11);
  c.fillStyle = '#3b2415'; c.fillRect(0, 0, w, h);
  const L = 128, T = 32;
  for (let row = -2; row < 20; row++) for (let col = -2; col < 10; col++) {
    for (const s of [0, 1]) {
      c.save();
      c.translate(col * L + s * T, row * L / 2 + col * 0 + s * (T));
      c.rotate(s ? -Math.PI / 4 : Math.PI / 4);
      const k = 0.8 + r() * 0.35;
      c.fillStyle = `rgb(${Math.round(120 * k)},${Math.round(74 * k)},${Math.round(42 * k)})`;
      c.fillRect(0, 0, L * 0.7, T - 3);
      c.fillStyle = 'rgba(255,220,180,0.06)'; c.fillRect(0, 2, L * 0.7, 3);
      c.restore();
    }
  }
}, { repeat: [4, 4] });

const wallpaper = canvasTex(512, 512, (c, w, h) => {
  c.fillStyle = '#2f5a54'; c.fillRect(0, 0, w, h);
  // золотий дамаск: ромби з крапками
  for (let y = 0; y < h + 64; y += 128) for (let x = 0; x < w + 64; x += 128) {
    for (const [ox, oy] of [[0, 0], [64, 64]]) {
      const X = x + ox, Y = y + oy;
      c.strokeStyle = 'rgba(205,165,90,0.35)'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(X, Y - 34); c.quadraticCurveTo(X + 26, Y, X, Y + 34); c.quadraticCurveTo(X - 26, Y, X, Y - 34); c.stroke();
      c.fillStyle = 'rgba(220,180,100,0.45)'; c.beginPath(); c.arc(X, Y, 5, 0, 7); c.fill();
    }
  }
  const r = rng(5);
  for (let i = 0; i < 20; i++) { c.fillStyle = `rgba(0,0,0,${r() * 0.08})`; c.beginPath(); c.ellipse(r() * w, r() * h, 20 + r() * 50, 20 + r() * 50, 0, 0, 7); c.fill(); }
}, { repeat: [7, 2] });

const wainscot = canvasTex(512, 256, (c, w, h) => {
  c.fillStyle = '#74462a'; c.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 128) {
    c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 6; c.strokeRect(x + 14, 24, 100, h - 48);
    c.strokeStyle = 'rgba(255,200,140,0.12)'; c.lineWidth = 3; c.strokeRect(x + 19, 29, 90, h - 58);
  }
}, { repeat: [5, 1] });

function cityNight() {
  return canvasTex(1024, 640, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#141a3a'); g.addColorStop(0.6, '#2c2a5a'); g.addColorStop(1, '#5a3a6a');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const r = rng(21);
    c.fillStyle = '#f6f0d0'; c.beginPath(); c.arc(w * 0.72, h * 0.2, 34, 0, 7); c.fill();
    for (const [base, col, win] of [[h * 0.6, '#2a2650', 0.25], [h * 0.45, '#191733', 0.5]]) {
      let x = -20;
      while (x < w) {
        const bw = 60 + r() * 110, bh = base * (0.5 + r() * 0.9);
        c.fillStyle = col; c.fillRect(x, h - bh, bw, bh);
        for (let wy = h - bh + 14; wy < h - 10; wy += 22) for (let wx = x + 10; wx < x + bw - 12; wx += 18) {
          if (r() < win) { c.fillStyle = r() < 0.7 ? '#ffc35a' : '#ffe9a8'; c.fillRect(wx, wy, 9, 12); }
        }
        x += bw + 4;
      }
    }
  });
}

// Профіль келиха (м). Висота 0.2: ніжка 0.085, чаша 0.115.
export function glassGeometry(segs = 28) {
  const pts = [
    [0.0, 0.0], [0.034, 0.0], [0.036, 0.003], [0.012, 0.007], [0.0045, 0.014], [0.004, 0.08], [0.009, 0.088],
    [0.026, 0.1], [0.036, 0.122], [0.038, 0.15], [0.034, 0.18], [0.03, 0.2],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(pts, segs);
  g.computeVertexNormals();
  return g;
}

export function buildRestaurant(scene, envTex) {
  const g = new THREE.Group(); scene.add(g);
  const life = [];
  const BZ = -2.9;

  mesh(new THREE.PlaneGeometry(12, 12), std({ map: parquet, roughness: 0.45 }), 0, 0, 0, g, { rx: -Math.PI / 2, cast: false });
  mesh(new THREE.PlaneGeometry(7.4, 2.05), std({ map: wallpaper }), 0, 2.025, BZ, g, { cast: false });
  mesh(new THREE.PlaneGeometry(7.4, 1.0), std({ map: wainscot, roughness: 0.55 }), 0, 0.5, BZ + 0.01, g, { cast: false });
  mesh(rbox(7.4, 0.06, 0.05), std({ color: '#b48a3e', metalness: 0.8, roughness: 0.3 }), 0, 1.0, BZ + 0.03, g);
  const ceilTex = canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#8a5d3c'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#5a3922'; for (let i = 0; i <= 4; i++) { c.fillRect(i * 128 - 14, 0, 28, h); c.fillRect(0, i * 128 - 14, w, 28); }
    c.fillStyle = 'rgba(255,210,150,0.18)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) c.fillRect(i * 128 + 24, j * 128 + 24, 80, 80);
  }, { repeat: [5, 5] });
  mesh(new THREE.PlaneGeometry(12, 12), std({ map: ceilTex, roughness: 0.8, emissive: '#ffffff', emissiveMap: ceilTex, emissiveIntensity: 0.38 }), 0, 3.05, 0, g, { rx: Math.PI / 2, cast: false });
  // бічна стіна ліворуч з вікном у нічне місто
  mesh(new THREE.PlaneGeometry(6, 3.05), std({ map: wallpaper.clone() }), -2.6, 1.525, -0.2, g, { ry: Math.PI / 2, cast: false });
  const win = new THREE.Group(); win.position.set(-1.9, 1.55, BZ + 0.02); g.add(win);
  mesh(new THREE.PlaneGeometry(0.9, 1.2), new THREE.MeshBasicMaterial({ map: cityNight(), color: new THREE.Color(1.1, 1.1, 1.2) }), 0, 0, 0.0, win, { cast: false });
  const wf = std({ color: '#5a3520', roughness: 0.5 });
  mesh(rbox(1.0, 0.07, 0.1), wf, 0, 0.62, 0.03, win); mesh(rbox(1.0, 0.07, 0.1), wf, 0, -0.62, 0.03, win);
  mesh(rbox(0.07, 1.3, 0.1), wf, -0.48, 0, 0.03, win); mesh(rbox(0.07, 1.3, 0.1), wf, 0.48, 0, 0.03, win);
  mesh(rbox(0.035, 1.2, 0.05), wf, 0, 0, 0.03, win);
  const curtTex = canvasTex(256, 512, (c, w, h) => { c.fillStyle = '#7a1f2b'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x, 0, 12, h); c.fillStyle = 'rgba(255,140,140,0.12)'; c.fillRect(x + 14, 0, 6, h); } });
  for (const s of [-1, 1]) {
    const cur = mesh(new THREE.PlaneGeometry(0.32, 1.55), std({ map: curtTex, side: THREE.DoubleSide, roughness: 0.95 }), s * 0.6, -0.05, 0.12, win);
    life.push((t) => { cur.rotation.z = Math.sin(t * 1.1 + s) * 0.012; });
  }

  // ---- бар-полиця з 40 однаковими келихами (3 ряди: 14/13/13) ----
  const shelf = new THREE.Group(); shelf.position.set(0, 0, BZ); g.add(shelf);
  mesh(rbox(2.3, 1.12, 0.06, 0.02), std({ map: woodTex('#4a2a17', [2, 1], 6), roughness: 0.5 }), 0, 1.6, 0.03, shelf);
  // дзеркальна спинка між полицями: темна, з відблиском
  mesh(new THREE.PlaneGeometry(2.14, 0.98), std({ color: '#4d6b66', roughness: 0.3, metalness: 0.35, envMap: envTex, envMapIntensity: 0.8, emissive: '#2a3a36', emissiveIntensity: 0.6 }), 0, 1.6, 0.065, shelf, { cast: false });
  const shelfY = [1.13, 1.45, 1.77];
  const glassSlots = [];
  shelfY.forEach((y, row) => {
    mesh(rbox(2.2, 0.025, 0.24, 0.006), std({ color: '#b48a3e', metalness: 0.9, roughness: 0.25, envMap: envTex }), 0, y - 0.0125, 0.16, shelf);
    // LED під полицею (HDR) — іскри на келихах
    mesh(new THREE.BoxGeometry(2.1, 0.008, 0.01), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 4.4, 2.6) }), 0, y - 0.03, 0.26, shelf, { cast: false });
    const n = row === 0 ? 14 : 13;
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.148;
      glassSlots.push(new THREE.Vector3(x, y, BZ + 0.17 + (i % 2) * 0.03));
    }
  });
  // бра обабіч полиці (практичне світло)
  for (const s of [-1, 1]) {
    const br = new THREE.Group(); br.position.set(s * 1.42, 1.85, BZ + 0.06); g.add(br);
    mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 8), std({ color: '#b48a3e', metalness: 0.9, roughness: 0.3 }), 0, 0, 0.06, br, { rx: Math.PI / 2 });
    mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.14, 20, 1, true), std({ color: '#f1d6a2', side: THREE.DoubleSide, emissive: '#ffb860', emissiveIntensity: 0.9 }), 0, 0.06, 0.14, br);
    mesh(new THREE.SphereGeometry(0.025, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 6.5, 3.5) }), 0, 0.02, 0.14, br, { cast: false });
  }

  // ---- три табло над полицею: дБ, дошка правил (крейда), Гц ----
  function screen(w, h, x, y, cw, ch, frameCol, glow) {
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const grp = new THREE.Group(); grp.position.set(x, y, BZ + 0.05); g.add(grp);
    mesh(rbox(w + 0.06, h + 0.06, 0.04, 0.015), std({ color: frameCol, roughness: 0.4, metalness: 0.3 }), 0, 0, 0, grp);
    const mat = glow ? new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(glow, glow, glow) }) : std({ map: tex, roughness: 0.9 });
    const scr = mesh(new THREE.PlaneGeometry(w, h), mat, 0, 0, 0.022, grp, { cast: false });
    return { cv, ctx: cv.getContext('2d'), tex, grp, mat, scr };
  }
  const dbBoard = screen(0.52, 0.3, -0.92, 2.42, 520, 300, '#2a1d17', 1.6);
  const chalk = screen(0.92, 0.5, 0, 2.46, 920, 500, '#6a4226', 0);
  const hzBoard = screen(0.52, 0.3, 0.92, 2.42, 520, 300, '#2a1d17', 1.6);

  // табличка «МИЙКА →» і двері на кухню праворуч
  const door = new THREE.Group(); door.position.set(1.85, 0, BZ + 0.02); g.add(door);
  mesh(rbox(0.8, 2.05, 0.06, 0.01), std({ map: woodTex('#5a3520', [1, 2], 9), roughness: 0.5 }), 0, 1.025, 0.0, door);
  mesh(new THREE.CircleGeometry(0.12, 24), std({ color: '#ffe2a0', emissive: '#ffb860', emissiveIntensity: 1.4 }), 0, 1.5, 0.035, door, { cast: false });
  mesh(new THREE.SphereGeometry(0.03, 12, 8), std({ color: '#b48a3e', metalness: 1, roughness: 0.2 }), -0.3, 1.0, 0.05, door);
  const signTex = canvasTex(512, 160, (c, w, h) => {
    c.fillStyle = '#f2e6c8'; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 24); c.fill();
    c.lineWidth = 8; c.strokeStyle = OUT; c.stroke();
    c.fillStyle = '#7a1f2b'; c.font = '900 92px "Inter Display Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('МИЙКА →', w / 2, h / 2 + 4);
  });
  const sign = mesh(new THREE.PlaneGeometry(0.5, 0.156), std({ map: signTex }), 1.3, 2.0, BZ + 0.04, g, { cast: false, rz: -0.03 });

  // картини в рамах ліворуч
  addFrame(g, -1.95, 2.45, BZ + 0.02, 0.5, 0.34, '#e0a640', 3);

  // ---- стіл з білою скатеркою ----
  const table = new THREE.Group(); table.position.set(0, 0, -1.3); g.add(table);
  const TOP = 0.78, TR = 0.44;
  const clothTex = canvasTex(1024, 256, (c, w, h) => {
    c.fillStyle = '#efe4d0'; c.fillRect(0, 0, w, h);
    // складки скатертини
    for (let x = 0; x < w; x += 64) { const gr = c.createLinearGradient(x, 0, x + 64, 0); gr.addColorStop(0, 'rgba(120,90,60,0.0)'); gr.addColorStop(0.5, 'rgba(120,90,60,0.22)'); gr.addColorStop(1, 'rgba(120,90,60,0.0)'); c.fillStyle = gr; c.fillRect(x, h * 0.25, 64, h); }
    c.fillStyle = '#7a1f2b'; c.fillRect(0, h - 22, w, 10);
  }, { repeat: [1, 1] });
  mesh(new THREE.CylinderGeometry(TR, TR + 0.07, 0.3, 48, 1, true), std({ map: clothTex, side: THREE.DoubleSide, roughness: 0.9 }), 0, TOP - 0.15, 0, table);
  mesh(new THREE.CylinderGeometry(TR + 0.005, TR + 0.005, 0.012, 48), std({ color: '#efe4d0', roughness: 0.9 }), 0, TOP - 0.006, 0, table);
  mesh(new THREE.CylinderGeometry(0.05, 0.08, TOP - 0.3, 16), std({ color: '#2a1d17' }), 0, (TOP - 0.3) / 2, 0, table);
  mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.03, 32), std({ color: '#2a1d17' }), 0, 0.015, 0, table);
  // доріжка-раннер
  mesh(new THREE.BoxGeometry(0.2, 0.004, 0.86), std({ color: '#7a1f2b', roughness: 0.8 }), 0, TOP + 0.002, 0, table, { ry: 0.0 });
  // тарілки й прибори
  for (const s of [-1, 1]) {
    mesh(new THREE.CylinderGeometry(0.11, 0.085, 0.014, 32), std({ color: '#f6f1e8', roughness: 0.25 }), s * 0.27, TOP + 0.008, 0.05, table);
    mesh(new THREE.TorusGeometry(0.098, 0.006, 6, 32), std({ color: '#b48a3e', metalness: 1, roughness: 0.25 }), s * 0.27, TOP + 0.016, 0.05, table, { rx: Math.PI / 2 });
    mesh(new THREE.BoxGeometry(0.012, 0.004, 0.17), std({ color: '#d8d8d8', metalness: 1, roughness: 0.2, envMap: envTex }), s * 0.27 + s * 0.14, TOP + 0.004, 0.05, table);
    mesh(new THREE.BoxGeometry(0.012, 0.004, 0.17), std({ color: '#d8d8d8', metalness: 1, roughness: 0.2, envMap: envTex }), s * 0.27 - s * 0.14, TOP + 0.004, 0.05, table);
  }
  // сільничка, ваза з трояндою
  mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.06, 12), std({ color: '#f1ede4' }), 0.1, TOP + 0.03, 0.22, table);
  const vase = mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.14, 16), std({ color: '#9fd0c8', roughness: 0.1, transparent: true, opacity: 0.8 }), -0.08, TOP + 0.07, 0.25, table);
  const rose = mesh(new THREE.SphereGeometry(0.032, 14, 10), std({ color: '#c0283a', roughness: 0.5 }), -0.08, TOP + 0.2, 0.25, table);
  mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.08, 6), std({ color: '#3f6a2a' }), -0.08, TOP + 0.15, 0.25, table);
  life.push((t) => { rose.position.x = -0.08 + Math.sin(t * 1.2) * 0.002; });
  // свічки (полум'я — у main)
  const candles = [[-0.2, -0.17], [0.2, -0.19]].map(([x, z]) => {
    mesh(new THREE.CylinderGeometry(0.03, 0.038, 0.02, 20), std({ color: '#b48a3e', metalness: 1, roughness: 0.25, envMap: envTex }), x, TOP + 0.01, z, table);
    mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.17, 16), std({ color: '#f3ead8', roughness: 0.6, emissive: '#ffb070', emissiveIntensity: 0.12 }), x, TOP + 0.105, z, table);
    return new THREE.Vector3(x, TOP + 0.205, -1.3 + z);
  });

  // ---- задні столики (дальній шар) ----
  for (const [x, z] of [[-1.75, -2.2], [1.75, -1.9]]) {
    const t2 = new THREE.Group(); t2.position.set(x, 0, z); g.add(t2);
    mesh(new THREE.CylinderGeometry(0.35, 0.4, 0.3, 32, 1, true), std({ map: clothTex, side: THREE.DoubleSide }), 0, 0.63, 0, t2);
    mesh(new THREE.CylinderGeometry(0.352, 0.352, 0.01, 32), std({ color: '#efe4d0' }), 0, 0.78, 0, t2);
    mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.48, 12), std({ color: '#2a1d17' }), 0, 0.24, 0, t2);
    mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.12, 12), std({ color: '#f3ead8', emissive: '#ffb070', emissiveIntensity: 0.3 }), 0.05, 0.845, 0, t2);
    mesh(new THREE.SphereGeometry(0.014, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(8, 4.5, 1.6) }), 0.05, 0.92, 0, t2, { cast: false });
    addChair(t2, 0.0, -0.5, 0);
  }
  // ---- передній шар: спинка стільця ліворуч і пальма праворуч ----
  addChair(g, -0.95, -0.45, Math.PI * 0.85);
  addPalm(g, 1.15, 0, -0.55, life);
  addPalm(g, -1.35, 0, -2.45, life, 0.8);

  // пил у світлі (життя)
  const dustN = 240, dr = rng(31);
  const dpos = new Float32Array(dustN * 3), dseed = [];
  for (let i = 0; i < dustN; i++) dseed.push([dr() * 2.0 - 1.0, dr() * 1.4 + 0.9, dr() * 1.2 - 1.9, dr() * 6.28, 0.3 + dr() * 0.5]);
  const dgeo = new THREE.BufferGeometry(); dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  g.add(new THREE.Points(dgeo, new THREE.PointsMaterial({ color: new THREE.Color(1.1, 0.95, 0.7), size: 0.004, transparent: true, opacity: 0.5, depthWrite: false })));
  life.push((t) => {
    for (let i = 0; i < dustN; i++) {
      const [x, y, z, ph, sp] = dseed[i];
      dpos[i * 3] = x + Math.sin(t * sp + ph) * 0.05;
      dpos[i * 3 + 1] = y + Math.sin(t * sp * 0.7 + ph * 2) * 0.04;
      dpos[i * 3 + 2] = z + Math.cos(t * sp * 0.5 + ph) * 0.05;
    }
    dgeo.attributes.position.needsUpdate = true;
  });

  return { group: g, life, TOP, TR, tableZ: -1.3, glassSlots, shelf, dbBoard, chalk, hzBoard, candles, BZ, sign };
}

function addChair(parent, x, z, ry) {
  const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; parent.add(c);
  const wood = std({ color: '#3a2214', roughness: 0.5 });
  mesh(rbox(0.42, 0.04, 0.4), std({ color: '#7a1f2b', roughness: 0.85 }), 0, 0.46, 0, c);
  for (const [a, b] of [[-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17]]) mesh(new THREE.CylinderGeometry(0.018, 0.015, 0.44, 8), wood, a, 0.22, b, c);
  mesh(rbox(0.42, 0.5, 0.035, 0.03), wood, 0, 0.74, -0.18, c);
  mesh(rbox(0.32, 0.3, 0.02, 0.02), std({ color: '#7a1f2b', roughness: 0.85 }), 0, 0.76, -0.16, c);
}

function addPalm(parent, x, y, z, life, s = 1) {
  const p = new THREE.Group(); p.position.set(x, y, z); p.scale.setScalar(s); parent.add(p);
  mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.34, 20), std({ color: '#b48a3e', metalness: 0.6, roughness: 0.35 }), 0, 0.17, 0, p);
  mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.9, 10), std({ color: '#5a3d22' }), 0, 0.75, 0, p);
  const r = rng(Math.round(x * 100 + 7));
  const leafMat = std({ color: '#2f6a32', roughness: 0.6, side: THREE.DoubleSide });
  const leaves = [];
  for (let i = 0; i < 9; i++) {
    const pivot = new THREE.Group(); pivot.position.y = 1.18; pivot.rotation.y = (i / 9) * Math.PI * 2 + r(); p.add(pivot);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), leafMat);
    leaf.scale.set(3.2, 0.12, 0.7); leaf.position.x = 0.3; leaf.castShadow = true;
    const tilt = new THREE.Group(); tilt.rotation.z = -0.35 - r() * 0.35; tilt.add(leaf); pivot.add(tilt);
    leaves.push([tilt, tilt.rotation.z, r() * 6]);
  }
  life.push((t) => leaves.forEach(([l, rz, ph]) => { l.rotation.z = rz + Math.sin(t * 1.1 + ph) * 0.02; }));
}

function addFrame(g, x, y, z, w, h, color, seed) {
  const grp = new THREE.Group(); g.add(grp);
  mesh(rbox(w + 0.06, h + 0.06, 0.03, 0.006), std({ color: '#b48a3e', metalness: 0.7, roughness: 0.35 }), x, y, z, grp);
  const art = canvasTex(256, 192, (c, W, H) => {
    c.fillStyle = '#2c2440'; c.fillRect(0, 0, W, H);
    c.fillStyle = color; c.beginPath(); c.arc(W * 0.62, H * 0.38, W * 0.12, 0, 7); c.fill();
    c.fillStyle = '#3f5a4a'; c.beginPath(); c.moveTo(0, H); c.lineTo(W * 0.3, H * 0.5); c.lineTo(W * 0.6, H * 0.8); c.lineTo(W * 0.8, H * 0.55); c.lineTo(W, H); c.fill();
  });
  mesh(new THREE.PlaneGeometry(w, h), std({ map: art }), x, y, z + 0.017, grp, { cast: false });
  return grp;
}
