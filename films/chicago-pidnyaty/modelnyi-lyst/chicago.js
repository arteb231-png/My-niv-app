// Персонажі «Чикаго підняли на домкратах», стиль Б «печиво».
import * as THREE from 'three';
import { massSpec, add, std, gradientMat, brass, extr, triShape, radiusAt, canvasTex, SKIN } from './chars.js';

const pin = (a, b) => canvasTex(64, 64, (c, w, h) => { // смужка «в ялинку» для сюртука
  c.fillStyle = a; c.fillRect(0, 0, w, h); c.fillStyle = b;
  for (let x = 0; x < w; x += 8) c.fillRect(x, 0, 2, h);
}, [6, 2]);

// ---------- 1. Інженер Чесбро: головний, холодна домінанта ----------
export const CHESBRO = {
  name: 'Чесбро',
  code: 'Т2-Б4-В·сюртук-Д4-П1-Г5-Р3-НЖ7-З1-Н2-Ф2-А8-К зелений/кремовий-Ч3-У4-О0-Ір3 · Пс2-Бр3-Рт1 · бакенбарди',
  T: { torso: 1.4, width: 0.74, legs: 1.22 },
  legR: 0.08, trousers: '#3a3a44', trousersCuff: '#4a4a56', boots: '#2a1d17',
  sleeve: '#2e6a5a', cuff: '#f1e6cf', cuffAt: [0.84, 0.94],
  torsoMat: () => std('#ffffff', { map: pin('#2e6a5a', '#285a4c') }),
  face: { iris: '#6a8a9a', brows: 'Бр3', browColor: '#5a2c18', mouthRest: 'Рт1', eyeV: 0.47, mouthV: 0.26, skin: SKIN },
  dress(body, pts, top, T) {
    // поли сюртука до колін
    const hemR = radiusAt(pts, T.legs + 0.2) + 0.03;
    add(body, new THREE.LatheGeometry([new THREE.Vector2(hemR * 1.08, 0.62), new THREE.Vector2(hemR * 1.03, T.legs - 0.05), new THREE.Vector2(hemR, T.legs + 0.12), new THREE.Vector2(0, T.legs + 0.13)], 48), std('#2e6a5a'));
    const slit = add(body, new THREE.BoxGeometry(0.025, T.legs - 0.62, 0.02), std('#1c4038'), { outline: false }); // розріз пол
    slit.position.set(0, (T.legs + 0.62) / 2 - 0.02, hemR * 1.055);
    const yN = top - 0.1, zN = radiusAt(pts, yN - 0.15);
    const v = add(body, extr(triShape(0.34, 0.5)), std('#f1e6cf')); v.position.set(0, yN, zN - 0.02); // сорочка
    const bow = add(body, new THREE.SphereGeometry(0.09, 20, 12), std('#1f1814', { roughness: 0.5 })); // широкий чорний бант
    bow.scale.set(2.1, 0.75, 0.7); bow.position.set(0, yN - 0.05, zN + 0.04);
    for (const s of [-1, 1]) { // лацкани
      const l = add(body, extr(triShape(0.14, 0.55), 0.02), std('#24564a')); l.position.set(s * 0.16, yN + 0.02, zN + 0.0); l.rotation.z = s * 0.18;
    }
    for (let i = 0; i < 2; i++) { const y = yN - 0.68 - i * 0.2; const b = add(body, new THREE.SphereGeometry(0.03, 14, 10), brass()); b.position.set(0, y, radiusAt(pts, y) + 0.01); }
  },
  hair(head) { // Ч3 коротке зачесане, темно-руде, і пишні бакенбарди
    const m = gradientMat('#9a5630', '#5a2c18');
    add(head, new THREE.SphereGeometry(0.525, 48, 24, Math.PI / 2 + 1.25, Math.PI * 2 - 2.5, 0, 1.45), m);
    add(head, new THREE.SphereGeometry(0.53, 48, 24, 0, Math.PI * 2, 0, 0.8), m);
    for (const s of [-1, 1]) {
      const sb = add(head, new THREE.SphereGeometry(0.13, 24, 16), m);
      sb.scale.set(0.6, 1.2, 0.7); sb.position.set(s * 0.43, -0.12, 0.2); sb.rotation.z = s * 0.2;
    }
  },
  hat(head) { // У4 циліндр
    const m = gradientMat('#3a3a44', '#1f1f26', -0.3, 0.4, { roughness: 0.35 });
    const c = add(head, new THREE.CylinderGeometry(0.34, 0.36, 0.72, 40), m); c.position.y = 0.68;
    const band = add(head, new THREE.CylinderGeometry(0.365, 0.365, 0.1, 40, 1, true), std('#2e6a5a')); band.position.y = 0.4;
    const brim = add(head, new THREE.TorusGeometry(0.46, 0.05, 10, 48), m); brim.rotation.x = Math.PI / 2; brim.position.y = 0.32; brim.scale.set(1, 1, 0.8);
    const disc = add(head, new THREE.CylinderGeometry(0.46, 0.46, 0.03, 40), m, { outline: false }); disc.position.y = 0.32;
  },
  prop(parent) { // А8 рулон креслень
    const g = new THREE.Group();
    const r = add(g, new THREE.CylinderGeometry(0.07, 0.07, 0.6, 24), std('#4a7ab8')); r.rotation.z = Math.PI / 2 - 0.3;
    for (const s of [-1, 1]) { const e = add(g, new THREE.CircleGeometry(0.07, 24), std('#f1e6cf'), { outline: false }); e.position.set(s * 0.29 * Math.cos(0.3), s * 0.29 * Math.sin(-0.3) * -1, 0); e.rotation.y = s * Math.PI / 2; }
    parent.add(g); return g;
  },
};

// ---------- 2. Бригадир: другорядний, тепла домінанта ----------
export const BRYHADYR = {
  name: 'Бригадир',
  code: 'Т3-Б4-В·сорочка+шлейки-Д3-П3-Г6-Р1-НЖ7-З1-Н2-Ф1-А9-К помаранчевий/коричневий-Ч0-У1-О0-Ір1 · Пс1-Бр4-Рт2 · вуса',
  T: { torso: 1.05, width: 1.12, legs: 0.82 },
  legR: 0.1, trousers: '#6a4a30', trousersCuff: '#7a5638', boots: '#3a2a22',
  sleeve: '#e0742a', cuff: '#c85e1e', cuffAt: [0.6, 0.68],
  torsoMat: () => std('#e0742a'),
  face: { iris: '#784e28', brows: 'Бр4', browColor: '#6a2c14', mouthRest: 'Рт2', eyeV: 0.48, mouthV: 0.24, mustache: '#9a3e1a', skin: SKIN },
  dress(body, pts, top, T) {
    for (const s of [-1, 1]) { // шлейки
      const pts2 = [];
      for (let i = 0; i <= 10; i++) { const y = T.legs + 0.05 + (top - 0.1 - T.legs - 0.05) * i / 10; pts2.push(new THREE.Vector3(s * (0.2 + 0.03 * i / 10), y, radiusAt(pts, y) + 0.005)); }
      add(body, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2), 16, 0.035, 8), std('#5a3a22'));
      const b = add(body, new THREE.SphereGeometry(0.03, 12, 10), brass()); b.position.copy(pts2[1]); b.position.z += 0.03;
    }
    const belt = add(body, new THREE.CylinderGeometry(radiusAt(pts, T.legs + 0.08) + 0.01, radiusAt(pts, T.legs + 0.08) + 0.01, 0.1, 48, 1, true), std('#3a2a22')); belt.position.y = T.legs + 0.08;
    const sc = add(body, new THREE.TorusGeometry(radiusAt(pts, top - 0.05) * 0.8, 0.06, 10, 32), std('#d8403a')); sc.rotation.x = Math.PI / 2; sc.position.y = top - 0.05; // шийна хустка
    const whistle = add(body, new THREE.CylinderGeometry(0.025, 0.025, 0.12, 12), brass()); whistle.rotation.z = Math.PI / 2; whistle.position.set(0.15, top - 0.35, radiusAt(pts, top - 0.35) + 0.04);
  },
  hair(head) { // Ч0: під кашкетом лише рудий край
    const m = gradientMat('#d0642a', '#9a3e1a');
    for (const s of [-1, 1]) { const h = add(head, new THREE.SphereGeometry(0.1, 20, 14), m); h.scale.set(0.5, 0.9, 1.0); h.position.set(s * 0.47, 0.08, -0.12); }
  },
  hat(head) { // У1 кашкет-«восьмиклинка», картатий сірий
    const m = gradientMat('#8a8478', '#5a564e', -0.3, 0.4);
    const d = add(head, new THREE.SphereGeometry(0.58, 40, 20, 0, Math.PI * 2, 0, 0.92), m); d.position.y = 0.04; d.scale.set(1.06, 0.85, 1);
    const br = add(head, new THREE.SphereGeometry(0.3, 24, 12), m); br.scale.set(1.15, 0.16, 0.6); br.position.set(0, 0.32, 0.44);
    const bt = add(head, new THREE.SphereGeometry(0.05, 12, 8), m); bt.position.y = 0.57;
  },
  prop(parent) { // А9 важіль домкрата
    const g = new THREE.Group();
    const bar = add(g, new THREE.CylinderGeometry(0.035, 0.035, 0.9, 12), std('#4a4a52', { metalness: 0.5, roughness: 0.4 })); bar.rotation.z = Math.PI / 2;
    parent.add(g); return g;
  },
};

// ---------- другорядні й масовка ----------
const cupProp = (parent) => { // чашка з блюдцем
  const g = new THREE.Group();
  const s = add(g, new THREE.CylinderGeometry(0.14, 0.12, 0.025, 24), std('#faf6ee')); s.position.y = -0.06;
  const c = add(g, new THREE.CylinderGeometry(0.085, 0.065, 0.12, 24), std('#faf6ee'));
  const t = add(g, new THREE.CircleGeometry(0.075, 24), std('#8a4a2a'), { outline: false }); t.rotation.x = -Math.PI / 2; t.position.y = 0.055;
  const h = add(g, new THREE.TorusGeometry(0.04, 0.012, 8, 16), std('#faf6ee')); h.position.set(0.1, 0, 0);
  parent.add(g); return g;
};
const bagProp = (parent) => { // паперовий пакунок
  const g = new THREE.Group(); add(g, new THREE.BoxGeometry(0.28, 0.32, 0.16), std('#c8a06a')); parent.add(g); return g;
};
const shovelProp = (parent) => {
  const g = new THREE.Group();
  const h = add(g, new THREE.CylinderGeometry(0.025, 0.025, 0.9, 10), std('#8a5a32')); h.position.y = 0.2;
  const b = add(g, new THREE.BoxGeometry(0.2, 0.26, 0.03), std('#6a6a72', { metalness: 0.4 })); b.position.y = -0.35;
  parent.add(g); return g;
};

export const GIST = { ...massSpec({ name: 'Гість «Тремонту»', T: 'T5', top: '#7a6a8a', bottom: '#4a4a56', hat: 'bowler', hatColor: '#4a3a30', hair: 'cap', hairColor: 'grey', mustache: '#c8c4c0', collar: '#faf6ee' }), prop: cupProp };
export const KRAMAR = { ...massSpec({ name: 'Крамар', T: 'T1', top: '#d8b85a', bottom: '#5a4a38', apron: true, hair: 'bald', hairColor: 'black', mustache: '#3a2418' }), prop: bagProp };
export const PEREKHOZHYI = massSpec({ name: 'Перехожий', T: 'T4', top: '#8aa8c8', bottom: '#5a5a64', hat: 'top', hatColor: '#5a4a40', hair: 'fringe', hairColor: 'fair' });
export const DAMA = massSpec({ name: 'Дама', T: 'T2', top: '#c87a8a', bottom: '#8a5a7a', skirt: true, female: true, hat: 'bonnet', hatColor: '#e6d0a8', hair: 'long', hairColor: 'blond' });
export const ROBITNYKY = [
  { ...massSpec({ name: 'Робітник 1', T: 'T1', top: '#a8b8c8', bottom: '#5a5a64', hat: 'flat', hatColor: '#6a6a72', hair: 'cap', hairColor: 'black' }), prop: shovelProp },
  massSpec({ name: 'Робітник 2', T: 'T5', top: '#c8b8a0', bottom: '#4a4a56', hat: 'flat', hatColor: '#7a5a3a', hair: 'curls', hairColor: 'brown', mustache: '#4a3a30' }),
  massSpec({ name: 'Робітник 3', T: 'T2', top: '#b0c0a0', bottom: '#6a5a4a', hat: 'beret', hatColor: '#4a5a6a', hair: 'cap', hairColor: 'blond' }),
  massSpec({ name: 'Робітник 4', T: 'T3', top: '#d8a890', bottom: '#5a4a3a', hat: 'flat', hatColor: '#5a5a52', hair: 'bald', hairColor: 'grey' }),
];
