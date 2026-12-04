// Риг-маріонетка за паспортом (§2, §15): C03 «Хлопець у білій футболці» і C21b «Шеф-бородань».
// Частини — площини з canvas-текстурами в манері «чистий cel»; обличчя малює код щокадру.
// Один модуль — різні паспорти: малюнки читають поточний паспорт C (встановлюється перед збиранням).
import * as THREE from 'three';
import { OUT, outlined, inner, superPath, capsule, meterCanvas, clamp, lerp } from './tex.js';

// Паспорт C03
export const BOY = {
  kind: 'boy', fx: 0.03,
  skin: '#fbc696', skinSh: '#dfaf89',
  hair: '#603020', hairSh: '#47220f', hairHi: '#8a4a2c',
  tee: '#f2efe8', teeSh: '#d4cdc3',
  jeans: '#34587d', jeansSh: '#294869', jeansHi: '#4a6f96',
  shoe: '#c4372d', shoeSh: '#9b2a22', sole: '#efe9dd',
  iris: '#2e1d16', mouth: '#7a2a1f', tongue: '#e8848a', brow: '#47220f',
};
// Паспорт C21b «Шеф-бородань»: ковпак + білий двобортний кітель (2 ряди чорних ґудзиків) + вінчик
export const CHEF = {
  kind: 'chef', fx: -0.03,
  skin: '#fec89a', skinSh: '#e0ab80',
  hair: '#54463e', hairSh: '#3e332c', hairHi: '#76655a',
  tee: '#e2e0de', teeSh: '#b9aa9e',
  jeans: '#e2e0de', jeansSh: '#b9aa9e', jeansHi: '#d3cfcb',
  shoe: '#2b2522', shoeSh: '#1a1614', sole: '#3a3330',
  iris: '#2e1d16', mouth: '#7a2a1f', tongue: '#e8848a', brow: '#3e332c',
};
let C = BOY;
const LW = 0.0126;          // 1/140 висоти фігури
const ILW = LW * 0.55;      // внутрішні лінії
const PPM = 1000, PPM_HEAD = 1700;

function partMesh(w, h, ox, oy, draw, ppm = PPM) {
  const cv = meterCanvas(w, h, ox, oy, ppm, draw);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const geo = new THREE.PlaneGeometry(w, h);
  geo.translate(ox + w / 2, oy + h / 2, 0);
  const mat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, roughness: 0.78, metalness: 0, side: THREE.DoubleSide });
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
  return m;
}

// Ключ світла праворуч (лампа над островом) → cel-тінь ліворуч.
const celL = (color, x0, w = 0.05) => ({ color, x0: x0 - 1, x1: x0 + w });

// ---------- малюнки частин ----------
function drawTorso(ctx) {
  // шия (за футболкою)
  outlined(ctx, (c) => c.rect(-0.05, 0.30, 0.10, 0.12), C.skin, LW, { cel: celL(C.skinSh, -0.01, 0.02) });
  // джинси-пояс
  outlined(ctx, (c) => { c.moveTo(-0.17, 0.05); c.lineTo(0.17, 0.05); c.lineTo(0.18, -0.09); c.lineTo(-0.18, -0.09); c.closePath(); }, C.jeans, LW,
    { cel: celL(C.jeansSh, -0.12), after: (c) => { inner(c, [[-0.18, -0.005], [0.18, -0.005]], ILW, C.jeansSh); inner(c, [[0.0, -0.005], [0.0, -0.09]], ILW, C.jeansSh); } });
  // футболка
  outlined(ctx, (c) => {
    c.moveTo(-0.07, 0.385);
    c.quadraticCurveTo(-0.17, 0.38, -0.185, 0.33);
    c.lineTo(-0.175, 0.02);
    c.quadraticCurveTo(0, -0.005, 0.175, 0.02);
    c.lineTo(0.185, 0.33);
    c.quadraticCurveTo(0.17, 0.38, 0.07, 0.385);
    c.quadraticCurveTo(0, 0.335, -0.07, 0.385);
    c.closePath();
  }, C.tee, LW, {
    cel: celL(C.teeSh, -0.13),
    after: (c) => {
      // складки й комір
      inner(c, [[-0.075, 0.375], [0, 0.325], [0.075, 0.375]], ILW * 1.4, '#cfc6ba');
      inner(c, [[-0.10, 0.10], [-0.06, 0.16], [-0.09, 0.22]], ILW, '#cfc6ba');
      inner(c, [[0.11, 0.06], [0.08, 0.12]], ILW, '#cfc6ba');
      inner(c, [[-0.03, 0.04], [0.02, 0.09]], ILW, '#d8d0c4');
    },
  });
}

function drawUpperArm(ctx) {
  // шкіра плеча
  outlined(ctx, (c) => capsule(c, 0, -0.06, -0.255, 0.082, 0.078), C.skin, LW, { cel: celL(C.skinSh, -0.022, 0.02) });
  // рукав футболки поверх
  outlined(ctx, (c) => { c.moveTo(-0.062, 0.03); c.lineTo(-0.066, -0.115); c.quadraticCurveTo(0, -0.13, 0.066, -0.115); c.lineTo(0.062, 0.03); c.arc(0, 0.03, 0.062, 0, Math.PI); c.closePath(); },
    C.tee, LW, { cel: celL(C.teeSh, -0.035, 0.025), after: (c) => inner(c, [[-0.03, -0.02], [-0.01, -0.07]], ILW, '#cfc6ba') });
}
function drawForearm(ctx) {
  outlined(ctx, (c) => capsule(c, 0, 0.0, -0.235, 0.078, 0.064), C.skin, LW, {
    cel: celL(C.skinSh, -0.02, 0.018),
    after: (c) => { inner(c, [[0.012, -0.05], [0.02, -0.06]], ILW * 0.8, '#c99878'); inner(c, [[0.005, -0.11], [0.014, -0.12]], ILW * 0.8, '#c99878'); },
  });
}
function drawHand(form) {
  return (ctx) => {
    const fingers = (c, pts) => pts.forEach((p) => inner(c, p, ILW));
    if (form === 'fist') {
      outlined(ctx, (c) => superPath(c, 0, -0.045, 0.045, 0.045, 2.6, 2.6), C.skin, LW, { cel: celL(C.skinSh, -0.03, 0.02),
        after: (c) => fingers(c, [[[0.005, -0.03], [0.04, -0.028]], [[0.005, -0.052], [0.04, -0.05]], [[0.005, -0.072], [0.036, -0.07]]]) });
      outlined(ctx, (c) => { c.ellipse(-0.012, -0.022, 0.03, 0.016, -0.3, 0, Math.PI * 2); }, C.skin, LW * 0.7);
    } else if (form === 'point') {
      // кулак + витягнутий вказівний палець уздовж передпліччя
      outlined(ctx, (c) => capsule(c, 0.026, -0.06, -0.16, 0.024, 0.022), C.skin, LW, { cel: celL(C.skinSh, 0.015, 0.008) });
      outlined(ctx, (c) => superPath(c, 0, -0.045, 0.045, 0.045, 2.6, 2.6), C.skin, LW, { cel: celL(C.skinSh, -0.03, 0.02),
        after: (c) => fingers(c, [[[-0.03, -0.052], [0.0, -0.05]], [[-0.03, -0.072], [0.0, -0.07]]]) });
      outlined(ctx, (c) => { c.ellipse(-0.012, -0.022, 0.03, 0.016, -0.3, 0, Math.PI * 2); }, C.skin, LW * 0.7);
    } else if (form === 'open') {
      outlined(ctx, (c) => {
        c.moveTo(-0.04, 0.0); c.lineTo(-0.045, -0.06);
        // 4 розведені пальці
        const tips = [[-0.05, -0.12], [-0.018, -0.13], [0.014, -0.128], [0.042, -0.112]];
        tips.forEach(([x, y]) => { c.lineTo(x - 0.012, y + 0.02); c.arc(x, y, 0.0135, Math.PI, 0, true); c.lineTo(x + 0.01, y + 0.04); });
        c.lineTo(0.05, -0.05); c.quadraticCurveTo(0.085, -0.04, 0.09, -0.01); c.arc(0.078, -0.005, 0.013, 0, Math.PI, true); c.lineTo(0.04, 0.0);
        c.closePath();
      }, C.skin, LW, { cel: celL(C.skinSh, -0.04, 0.02) });
    } else {
      // розслаблена «рукавичка»: 4 пальці рисками, великий з боку тіла
      outlined(ctx, (c) => { c.moveTo(-0.04, 0.0); c.lineTo(-0.044, -0.07); c.quadraticCurveTo(-0.04, -0.115, 0, -0.118); c.quadraticCurveTo(0.042, -0.115, 0.044, -0.07); c.lineTo(0.04, 0.0); c.closePath(); },
        C.skin, LW, { cel: celL(C.skinSh, -0.03, 0.02),
          after: (c) => fingers(c, [[[-0.02, -0.07], [-0.02, -0.112]], [[0.0, -0.075], [0.0, -0.118]], [[0.02, -0.07], [0.02, -0.112]]]) });
      outlined(ctx, (c) => c.ellipse(-0.045, -0.04, 0.016, 0.03, 0.3, 0, Math.PI * 2), C.skin, LW * 0.8);
    }
  };
}
function drawThigh(ctx) {
  outlined(ctx, (c) => capsule(c, 0, 0.02, -0.40, 0.15, 0.13), C.jeans, LW, { cel: celL(C.jeansSh, -0.04), after: (c) => inner(c, [[0.035, -0.02], [0.03, -0.38]], ILW, C.jeansSh) });
}
function drawShin(ctx) {
  outlined(ctx, (c) => capsule(c, 0, 0.0, -0.32, 0.13, 0.125), C.jeans, LW, { cel: celL(C.jeansSh, -0.035), after: (c) => inner(c, [[0.03, 0.0], [0.03, -0.3]], ILW, C.jeansSh) });
  // закот джинсів
  outlined(ctx, (c) => c.roundRect(-0.07, -0.37, 0.14, 0.06, 0.012), C.jeansHi, LW, { cel: celL(C.jeans, -0.04) });
}
function drawShoe(ctx) {
  outlined(ctx, (c) => { c.moveTo(-0.07, 0.0); c.quadraticCurveTo(-0.09, -0.06, -0.06, -0.065); c.lineTo(0.13, -0.065); c.quadraticCurveTo(0.17, -0.06, 0.15, -0.02); c.quadraticCurveTo(0.12, 0.02, 0.05, 0.02); c.lineTo(0.06, 0.0); c.closePath(); },
    C.shoe, LW, { cel: celL(C.shoeSh, -0.04), after: (c) => { c.fillStyle = C.sole; c.fillRect(-0.1, -0.07, 0.3, 0.022); inner(c, [[-0.1, -0.048], [0.2, -0.048]], ILW); inner(c, [[0.02, 0.0], [0.07, -0.02]], ILW, '#f3eee4'); inner(c, [[0.04, 0.01], [0.09, -0.012]], ILW, '#f3eee4'); } });
}

// Голова: шкіра, вуха. Центр обличчя зсунуто вправо (¾ до тостера).
let FX = 0.03;
function drawHead(ctx) {
  // вуха «С»
  [[-0.245, 0.235, 1], [0.255, 0.235, -1]].forEach(([x, y, s]) => {
    outlined(ctx, (c) => c.ellipse(x, y, 0.04, 0.055, 0, 0, Math.PI * 2), C.skin, LW, { after: (c) => inner(c, [[x - 0.012 * s, y + 0.025], [x + 0.016 * s, y], [x - 0.012 * s, y - 0.025]], ILW, '#c99878') });
  });
  outlined(ctx, (c) => superPath(c, 0, 0.25, 0.25, 0.225, 2.7, 2.15), C.skin, LW, { cel: celL(C.skinSh, -0.19, 0.04) });
}
function drawHairBack(ctx) {
  outlined(ctx, (c) => superPath(c, -0.01, 0.33, 0.275, 0.2, 2.2, 2.6), C.hair, LW, { cel: celL(C.hairSh, -0.16) });
}
function drawHairFront(ctx) {
  // скуйовджений чуб пасмами-«пелюстками», 3 тони
  const P = (c) => {
    c.moveTo(-0.265, 0.25);
    c.quadraticCurveTo(-0.29, 0.44, -0.18, 0.52);
    c.quadraticCurveTo(-0.17, 0.6, -0.08, 0.585);
    c.quadraticCurveTo(-0.03, 0.64, 0.05, 0.6);
    c.quadraticCurveTo(0.13, 0.63, 0.17, 0.56);
    c.quadraticCurveTo(0.27, 0.54, 0.27, 0.42);
    c.quadraticCurveTo(0.29, 0.33, 0.255, 0.27);
    // нижній край чубчика — зубці
    c.lineTo(0.22, 0.33); c.lineTo(0.2, 0.36); c.lineTo(0.15, 0.32); c.lineTo(0.12, 0.37);
    c.lineTo(0.07, 0.325); c.lineTo(0.03, 0.375); c.lineTo(-0.02, 0.33); c.lineTo(-0.06, 0.38);
    c.lineTo(-0.11, 0.34); c.lineTo(-0.15, 0.385); c.lineTo(-0.2, 0.35); c.lineTo(-0.225, 0.3);
    c.closePath();
  };
  outlined(ctx, P, C.hair, LW, {
    cel: celL(C.hairSh, -0.17, 0.05),
    after: (c) => {
      c.fillStyle = C.hairHi;
      [[-0.1, 0.53, 0.06, 0.018, -0.4], [0.02, 0.555, 0.055, 0.016, -0.2], [0.13, 0.52, 0.045, 0.015, 0.3], [-0.03, 0.48, 0.03, 0.01, 0.2]].forEach(([x, y, a, b, r]) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, Math.PI * 2); c.fill(); });
      [[[-0.15, 0.4], [-0.12, 0.48], [-0.13, 0.55]], [[-0.04, 0.39], [-0.02, 0.47], [0.0, 0.57]], [[0.08, 0.38], [0.1, 0.46], [0.12, 0.55]], [[0.19, 0.38], [0.21, 0.44], [0.2, 0.5]]].forEach((p) => inner(c, p, ILW, C.hairSh));
    },
  });
}


// ---------- шеф C21b: кітель, білі штани, борода, ковпак ----------
function drawTorsoChef(ctx) {
  outlined(ctx, (c) => c.rect(-0.05, 0.30, 0.10, 0.12), C.skin, LW, { cel: celL(C.skinSh, -0.01, 0.02) });
  // кітель довший, нижче пояса, трохи ширший
  outlined(ctx, (c) => {
    c.moveTo(-0.075, 0.39);
    c.quadraticCurveTo(-0.19, 0.385, -0.2, 0.33);
    c.lineTo(-0.2, -0.1);
    c.quadraticCurveTo(0, -0.125, 0.2, -0.1);
    c.lineTo(0.2, 0.33);
    c.quadraticCurveTo(0.19, 0.385, 0.075, 0.39);
    c.closePath();
  }, C.tee, LW, {
    cel: celL(C.teeSh, -0.14),
    after: (c) => {
      // запах двобортного кітеля
      inner(c, [[0.1, 0.36], [0.085, 0.2], [0.095, -0.11]], ILW * 1.3, C.teeSh);
      inner(c, [[-0.06, 0.37], [0.05, 0.33], [0.1, 0.36]], ILW, C.teeSh);
      // два ряди чорних ґудзиків
      c.fillStyle = '#1c1714';
      for (const x of [-0.05, 0.05]) for (const y of [0.29, 0.2, 0.11, 0.02]) { c.beginPath(); c.arc(x, y, 0.012, 0, 7); c.fill(); }
      inner(c, [[-0.15, 0.05], [-0.12, 0.12]], ILW, C.teeSh);
      inner(c, [[0.14, -0.02], [0.16, 0.06]], ILW, C.teeSh);
    },
  });
  // комір-стійка
  outlined(ctx, (c) => c.roundRect(-0.075, 0.37, 0.15, 0.045, 0.012), C.tee, LW * 0.8, { cel: celL(C.teeSh, -0.06, 0.02) });
}
function drawUpperArmChef(ctx) {
  outlined(ctx, (c) => { c.moveTo(-0.066, 0.03); c.lineTo(-0.07, -0.25); c.quadraticCurveTo(0, -0.27, 0.07, -0.25); c.lineTo(0.066, 0.03); c.arc(0, 0.03, 0.066, 0, Math.PI); c.closePath(); },
    C.tee, LW, { cel: celL(C.teeSh, -0.035, 0.025), after: (c) => { inner(c, [[-0.03, -0.05], [-0.01, -0.12]], ILW, C.teeSh); inner(c, [[0.02, -0.16], [0.03, -0.22]], ILW, C.teeSh); } });
}
function drawForearmChef(ctx) {
  outlined(ctx, (c) => capsule(c, 0, -0.17, -0.235, 0.07, 0.064), C.skin, LW, { cel: celL(C.skinSh, -0.02, 0.018) });
  // рукав до зап'ястя, підвернутий манжет
  outlined(ctx, (c) => { c.moveTo(-0.045, 0.02); c.lineTo(-0.044, -0.17); c.lineTo(0.044, -0.17); c.lineTo(0.045, 0.02); c.closePath(); }, C.tee, LW, { cel: celL(C.teeSh, -0.025, 0.02) });
  outlined(ctx, (c) => c.roundRect(-0.05, -0.2, 0.1, 0.05, 0.01), C.tee, LW * 0.9, { cel: celL(C.teeSh, -0.03, 0.02) });
}
function drawHeadChef(ctx) {
  [[-0.245, 0.235, 1], [0.255, 0.235, -1]].forEach(([x, y, s]) => {
    outlined(ctx, (c) => c.ellipse(x, y, 0.04, 0.055, 0, 0, Math.PI * 2), C.skin, LW, { after: (c) => inner(c, [[x - 0.012 * s, y + 0.025], [x + 0.016 * s, y], [x - 0.012 * s, y - 0.025]], ILW, '#c99878') });
  });
  outlined(ctx, (c) => superPath(c, 0, 0.25, 0.25, 0.225, 2.7, 2.15), C.skin, LW, { cel: celL(C.skinSh, -0.19, 0.04) });
  // борода-лопата з вирізом під рот (evenodd)
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-0.25, 0.25);
  ctx.quadraticCurveTo(-0.27, 0.02, -0.12, -0.07);
  ctx.quadraticCurveTo(-0.0 + FX, -0.13, 0.12, -0.07);
  ctx.quadraticCurveTo(0.27, 0.02, 0.25, 0.25);
  ctx.lineTo(0.21, 0.25);
  ctx.quadraticCurveTo(0.17, 0.12, FX + 0.07, 0.16);
  ctx.lineTo(FX - 0.07, 0.16);
  ctx.quadraticCurveTo(-0.17, 0.12, -0.21, 0.25);
  ctx.closePath();
  ctx.moveTo(FX + 0.062, 0.105); ctx.ellipse(FX + 0.005, 0.105, 0.057, 0.04, 0, 0, Math.PI * 2);
  ctx.lineWidth = LW * 2; ctx.strokeStyle = OUT; ctx.stroke();
  ctx.fillStyle = C.hair; ctx.fill('evenodd');
  ctx.clip('evenodd');
  ctx.fillStyle = C.hairSh; ctx.fillRect(-0.3, -0.2, 0.12, 0.5);
  [[[-0.12, 0.08], [-0.1, 0.0], [-0.07, -0.05]], [[0.0, 0.03], [0.01, -0.04], [0.0, -0.09]], [[0.12, 0.08], [0.11, 0.0], [0.08, -0.05]]].forEach((p) => inner(ctx, p, ILW, C.hairSh));
  ctx.fillStyle = C.hairHi; ctx.beginPath(); ctx.ellipse(0.1, -0.02, 0.035, 0.012, -0.5, 0, 7); ctx.fill();
  ctx.restore();
}
function drawHairBackChef(ctx) {
  outlined(ctx, (c) => superPath(c, 0, 0.3, 0.262, 0.16, 2.4, 2.4), C.hair, LW, { cel: celL(C.hairSh, -0.16) });
}
function drawHairFrontChef(ctx) {
  // короткі скроні під ковпаком
  for (const s of [-1, 1]) outlined(ctx, (c) => { c.moveTo(s * 0.255, 0.26); c.quadraticCurveTo(s * 0.27, 0.4, s * 0.2, 0.43); c.lineTo(s * 0.17, 0.38); c.quadraticCurveTo(s * 0.21, 0.33, s * 0.225, 0.26); c.closePath(); }, C.hair, LW, { cel: celL(C.hairSh, -0.3, 0.05) });
}
function drawToque(ctx) {
  const W = '#f4f2f0', SH = '#c9bdb2';
  // пишна верхівка (три «хмарки»)
  outlined(ctx, (c) => {
    c.moveTo(-0.2, 0.5);
    c.quadraticCurveTo(-0.33, 0.62, -0.25, 0.78);
    c.quadraticCurveTo(-0.24, 0.92, -0.1, 0.9);
    c.quadraticCurveTo(0.0, 1.0, 0.1, 0.91);
    c.quadraticCurveTo(0.25, 0.93, 0.26, 0.79);
    c.quadraticCurveTo(0.34, 0.63, 0.2, 0.5);
    c.closePath();
  }, W, LW, { cel: celL(SH, -0.2, 0.06), after: (c) => { [[-0.12, 0.55, -0.11, 0.84], [0.0, 0.55, 0.0, 0.92], [0.12, 0.55, 0.11, 0.84]].forEach(([x0, y0, x1, y1]) => inner(c, [[x0, y0], [(x0 + x1) / 2 + 0.02, (y0 + y1) / 2], [x1, y1]], ILW, SH)); } });
  // обідок
  outlined(ctx, (c) => c.roundRect(-0.235, 0.4, 0.47, 0.12, 0.03), W, LW, { cel: celL(SH, -0.2, 0.05), after: (c) => inner(c, [[-0.23, 0.44], [0.23, 0.44]], ILW, SH) });
}

// ---------- обличчя: малює код ----------
// p: { open, look:[x,y], browL, browR (підйом), browInL, browInR (внутрішній кут вгору),
//      mouth: 'smile'|'smirk'|'grin'|'o'|'O'|'flat'|'frown', eyeScale, sweat }
function drawFace(ctx, p, W, PC) {
  const C = PC, FX = PC.fx;
  ctx.clearRect(-1, -1, 3, 3);
  const ex = [FX - 0.092, FX + 0.092], ey = 0.235;
  const rx = 0.034 * p.eyeScale, ry = 0.05 * p.eyeScale;
  ex.forEach((x, i) => {
    const op = p.open * (i === 1 && p.wink ? 0.0 : 1);
    if (op < 0.12) {
      // закрите око / «^» на сміху
      inner(ctx, p.happy ? [[x - rx, ey - 0.01], [x, ey + 0.03], [x + rx, ey - 0.01]] : [[x - rx, ey], [x, ey - 0.018], [x + rx, ey]], LW * 0.75);
      return;
    }
    ctx.save();
    ctx.beginPath(); ctx.ellipse(x, ey, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = C.iris; ctx.fill();
    ctx.clip();
    // повіка: шкіра зверху
    const lid = ey + ry - 2 * ry * op;
    if (op < 0.999) {
      ctx.fillStyle = C.skin; ctx.fillRect(x - 0.1, lid, 0.2, 0.2);
    }
    ctx.restore();
    if (op < 0.999) inner(ctx, [[x - rx * 1.05, lid + 0.002], [x, lid - 0.004], [x + rx * 1.05, lid + 0.002]], LW * 0.6);
  });
  // ніс «с»
  inner(ctx, [[FX + 0.012, 0.185], [FX - 0.012, 0.17], [FX + 0.008, 0.152]], ILW * 1.2, '#c48a66');
  // вуса шефа — над ротом, рухаються з ним
  if (C.kind === 'chef') {
    const lift = p.mouth === 'O' || p.mouth === 'grin' ? 0.012 : p.mouth === 'frown' ? -0.006 : 0;
    for (const s of [-1, 1]) outlined(ctx, (c) => { const x0 = FX + s * 0.004; c.moveTo(x0, 0.15); c.quadraticCurveTo(x0 + s * 0.06, 0.16 + lift, x0 + s * 0.085, 0.125 + lift); c.quadraticCurveTo(x0 + s * 0.05, 0.13 + lift, x0, 0.138); c.closePath(); }, C.hair, LW * 0.7);
  }
  // брови — кольору волосся, головний носій емоції
  ex.forEach((x, i) => {
    const up = i ? p.browR : p.browL, inn = i ? p.browInR : p.browInL;
    const s = i ? -1 : 1; // внутрішній кінець ближче до центру
    const y = ey + 0.085 + up;
    inner(ctx, [[x - s * 0.045, y - inn * 0.4], [x, y + 0.012], [x + s * 0.04, y + inn]], LW * 0.95, C.brow);
  });
  // рот
  const mx = FX + 0.005, my = C.kind === 'chef' ? 0.105 : 0.118;
  const m = p.mouth;
  if (m === 'smile') inner(ctx, [[mx - 0.04, my + 0.012], [mx, my - 0.02], [mx + 0.04, my + 0.012]], LW * 0.8);
  else if (m === 'smirk') inner(ctx, [[mx - 0.035, my + 0.0], [mx + 0.005, my - 0.012], [mx + 0.045, my + 0.022]], LW * 0.8);
  else if (m === 'flat') inner(ctx, [[mx - 0.035, my - 0.004], [mx - 0.01, my + 0.004], [mx + 0.012, my - 0.004], [mx + 0.035, my + 0.002]], LW * 0.8);
  else if (m === 'frown') inner(ctx, [[mx - 0.035, my - 0.014], [mx, my + 0.008], [mx + 0.035, my - 0.014]], LW * 0.8);
  else {
    ctx.save();
    ctx.beginPath();
    if (m === 'grin') { ctx.moveTo(mx - 0.06, my + 0.015); ctx.quadraticCurveTo(mx, my - 0.085, mx + 0.06, my + 0.015); ctx.closePath(); }
    else { const s = m === 'O' ? 1.35 : 1; ctx.ellipse(mx, my - 0.01, 0.024 * s, 0.032 * s, 0, 0, Math.PI * 2); }
    ctx.lineWidth = LW * 1.4; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.fillStyle = C.mouth; ctx.fill();
    ctx.clip();
    ctx.fillStyle = C.tongue; ctx.beginPath(); ctx.ellipse(mx + 0.005, my - (m === 'grin' ? 0.07 : 0.05), 0.035, 0.025, 0, 0, Math.PI * 2); ctx.fill();
    if (m === 'grin') { ctx.fillStyle = '#fbf6ee'; ctx.fillRect(mx - 0.07, my - 0.004, 0.14, 0.03); }
    ctx.restore();
  }
  // крапля поту (лише страх / натуга)
  if (p.sweat > 0.01) {
    ctx.save(); ctx.globalAlpha = p.sweat;
    ctx.beginPath(); ctx.moveTo(-0.2, 0.42); ctx.quadraticCurveTo(-0.23, 0.36, -0.2, 0.35); ctx.quadraticCurveTo(-0.17, 0.36, -0.2, 0.42);
    ctx.lineWidth = LW * 1.2; ctx.strokeStyle = OUT; ctx.stroke(); ctx.fillStyle = '#bfe3f2'; ctx.fill();
    ctx.restore();
  }
}

// ---------- збирання ригу ----------
export function makeCharacter(P = BOY) {
  C = P; FX = P.fx;
  const chef = P.kind === 'chef';
  const root = new THREE.Group();       // білборд по Y
  const body = new THREE.Group();       // стиск / нахил
  root.add(body);
  const pelvis = new THREE.Group(); pelvis.position.y = 0.825; body.add(pelvis);
  const torso = new THREE.Group(); pelvis.add(torso);
  torso.add(partMesh(0.5, 0.6, -0.25, -0.17, chef ? drawTorsoChef : drawTorso));

  const neck = new THREE.Group(); neck.position.set(0, 0.38, 0.004); torso.add(neck);
  const head = new THREE.Group(); neck.add(head);
  const hairBack = partMesh(0.62, 0.5, -0.31, 0.12, chef ? drawHairBackChef : drawHairBack, PPM_HEAD); hairBack.position.z = -0.002;
  const headMesh = partMesh(0.62, 0.66, -0.31, -0.16, chef ? drawHeadChef : drawHead, PPM_HEAD); headMesh.position.z = 0.001;
  const hairPivot = new THREE.Group(); hairPivot.position.set(0, 0.32, 0.006); head.add(hairPivot);
  const hairFront = partMesh(0.62, 0.48, -0.31, 0.2, chef ? drawHairFrontChef : drawHairFront, PPM_HEAD); hairFront.position.y = -0.32; hairPivot.add(hairFront);
  // ковпак: окремий шарнір на маківці (пружина, «підстрибує» від шоку)
  const toquePivot = new THREE.Group(); toquePivot.position.set(0, 0.42, 0.008); head.add(toquePivot);
  if (chef) { const tq = partMesh(0.7, 0.66, -0.35, 0.36, drawToque, PPM_HEAD); tq.position.y = -0.42; toquePivot.add(tq); }
  const hbPivot = new THREE.Group(); hbPivot.position.set(0, 0.3, 0); head.add(hbPivot);
  hairBack.position.y = -0.3; hbPivot.add(hairBack);
  head.add(headMesh);

  // обличчя — динамічний canvas
  const FW = 0.5, FH = 0.46, FOX = -0.25, FOY = 0.03;
  const faceCv = document.createElement('canvas');
  faceCv.width = Math.round(FW * PPM_HEAD); faceCv.height = Math.round(FH * PPM_HEAD);
  const fctx = faceCv.getContext('2d');
  fctx.translate(-FOX * PPM_HEAD, (FOY + FH) * PPM_HEAD); fctx.scale(PPM_HEAD, -PPM_HEAD);
  const faceTex = new THREE.CanvasTexture(faceCv); faceTex.colorSpace = THREE.SRGBColorSpace; faceTex.anisotropy = 8;
  const faceGeo = new THREE.PlaneGeometry(FW, FH); faceGeo.translate(FOX + FW / 2, FOY + FH / 2, 0);
  const face = new THREE.Mesh(faceGeo, new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.8, depthWrite: false }));
  face.position.z = 0.0035; face.renderOrder = 2;
  head.add(face);
  // HDR-відблиски в очах (2 на око, з одного боку в обох очах) §2.3
  const glintMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 6, 6) });
  const glints = [];
  [P.fx - 0.092, P.fx + 0.092].forEach((x) => {
    const big = new THREE.Mesh(new THREE.CircleGeometry(0.0115, 20), glintMat);
    const small = new THREE.Mesh(new THREE.CircleGeometry(0.0055, 16), glintMat);
    big.userData = { x: x + 0.012, y: 0.25 }; small.userData = { x: x - 0.013, y: 0.212 };
    [big, small].forEach((g) => { g.position.set(g.userData.x, g.userData.y, 0.005); g.renderOrder = 3; head.add(g); glints.push(g); });
  });

  // руки: L — дальня (ліворуч на екрані), R — ближня до тостера
  const arms = {};
  for (const [side, sx, z] of [['L', -0.165, -0.012], ['R', 0.165, 0.012]]) {
    const sh = new THREE.Group(); sh.position.set(sx, 0.335, z); torso.add(sh);
    sh.add(partMesh(0.16, 0.38, -0.08, -0.31, chef ? drawUpperArmChef : drawUpperArm));
    const el = new THREE.Group(); el.position.y = -0.245; el.position.z = 0.001; sh.add(el);
    el.add(partMesh(0.12, 0.29, -0.06, -0.26, chef ? drawForearmChef : drawForearm));
    const wr = new THREE.Group(); wr.position.set(0, -0.23, 0.002); el.add(wr);
    const hands = {};
    for (const f of ['relax', 'fist', 'open', 'point']) {
      const m = partMesh(0.2, 0.2, -0.08, -0.16, drawHand(f));
      if (side === 'L') m.scale.x = 1; // великий палець з боку тіла
      m.visible = f === 'relax'; wr.add(m); hands[f] = m;
    }
    const grip = new THREE.Object3D(); grip.position.set(0, -0.06, 0.01); wr.add(grip);
    arms[side] = { sh, el, wr, hands, grip };
  }
  arms.R.wr.scale.x = -1; // дзеркальна кисть (великий палець до тіла)

  const legs = {};
  for (const [side, sx, z] of [['L', -0.08, -0.006], ['R', 0.08, -0.004]]) {
    const hip = new THREE.Group(); hip.position.set(sx, 0.0, z); pelvis.add(hip);
    hip.add(partMesh(0.2, 0.46, -0.1, -0.43, drawThigh));
    const kn = new THREE.Group(); kn.position.y = -0.4; hip.add(kn);
    kn.add(partMesh(0.18, 0.42, -0.09, -0.39, drawShin));
    const an = new THREE.Group(); an.position.set(0, -0.36, 0.002); kn.add(an);
    an.add(partMesh(0.3, 0.12, -0.11, -0.08, drawShoe));
    legs[side] = { hip, kn, an };
  }

  // 2-сегментна IK у площині картки (координати відносно плеча)
  const A = 0.245, B = 0.23 + 0.06;
  function ik(arm, tx, ty, bendSign) {
    let d = Math.hypot(tx, ty);
    d = clamp(d, 0.05, A + B - 0.002);
    const base = Math.atan2(tx, -ty); // 0 = вниз
    const off = Math.acos(clamp((A * A + d * d - B * B) / (2 * A * d), -1, 1));
    const a1 = base + bendSign * off;
    const ex = A * Math.sin(a1), ey = -A * Math.cos(a1);
    const a2 = Math.atan2(tx - ex, -(ty - ey));
    arm.sh.rotation.z = a1;
    arm.el.rotation.z = a2 - a1;
  }

  // ---------- застосування пози ----------
  // pose: {x,y,sy,lean,head, hR:[x,y], hL:[x,y], formR, formL, wristR, wristL, legS, hairLag, face:{...}}
  function apply(pose) {
    body.position.set(pose.x, pose.y, 0);
    body.scale.set(1 / Math.sqrt(pose.sy), pose.sy, 1);
    torso.rotation.z = pose.lean;
    torso.scale.y = 1 + pose.breath;
    head.rotation.z = pose.head;
    hairPivot.rotation.z = pose.hairLag;
    hairPivot.scale.y = 1 + pose.hairPuff;
    hbPivot.rotation.z = pose.hairLag * 0.6;
    toquePivot.rotation.z = pose.hairLag * 1.6 + (pose.toqueTilt || 0);
    toquePivot.position.y = 0.42 + (pose.toqueUp || 0);
    // руки: цілі задано у просторі фігури → у простір плеча (з нахилом тулуба)
    for (const s of ['L', 'R']) {
      const arm = arms[s];
      const tgt = pose['h' + s];
      const shx = (s === 'L' ? -0.165 : 0.165), shy = 0.825 + 0.335;
      // компенсація нахилу тулуба (поворот навколо таза)
      const c = Math.cos(-pose.lean), sn = Math.sin(-pose.lean);
      const px = tgt[0], py = tgt[1] - 0.825;
      const lx = px * c - py * sn, ly = px * sn + py * c + 0.825;
      ik(arm, lx - shx, ly - shy, s === 'R' ? -1 : 1);
      arm.wr.rotation.z = pose['wrist' + s] || 0;
      for (const f in arm.hands) arm.hands[f].visible = f === pose['form' + s];
    }
    for (const s of ['L', 'R']) {
      legs[s].hip.scale.y = pose.legS; legs[s].kn.scale.y = 1; legs[s].hip.rotation.z = (s === 'L' ? 1 : -1) * 0.03;
    }
    // обличчя
    const f = pose.face;
    drawFace(fctx, f, FW, P);
    faceTex.needsUpdate = true;
    // відблиски: за поглядом, ховаються під повіками
    glints.forEach((g, i) => {
      const eyeIdx = i < 2 ? 0 : 1;
      const op = f.open * (eyeIdx === 1 && f.wink ? 0 : 1);
      g.visible = op > 0.55 && !f.happy;
      g.position.x = g.userData.x + f.look[0] * 0.012;
      g.position.y = g.userData.y + f.look[1] * 0.01;
      g.scale.setScalar(f.eyeScale * (f.eyeScale > 1.05 ? 1.25 : 1));
    });
  }

  return { root, body, arms, apply, head, toquePivot, eyeY: 0.825 + 0.38 + 0.235 };
}
