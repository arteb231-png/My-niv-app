// The garden spread (Ep. 7): page art + pop-up pieces in colour + the paper rainbow + the grey kite + the three pink finds + pull-tabs
import * as THREE from 'three';
import * as A from './art.js';
import * as D from './dotart.js';
import { cv, paperFill, GRAIN, smoothOpen } from './paper.js';
import { mulberry, seg, back, ss, TAU } from './lib.js';
import { BW, BD } from './book.js';
import { cutMesh, thread } from './cutmesh.js';
import { colorizeGroup } from './colorize.js';
import { T } from './story.js';

const PW = 2048, PH = Math.round(2048 * BD / BW);
const gx = xm => (xm / BW + .5) * PW, gz = zm => zm / BD * PH;

function page(fn) { const c = cv(PW, PH), x = c.getContext('2d'); fn(x); x.save(); x.globalAlpha = .7; x.fillStyle = x.createPattern(GRAIN, 'repeat'); x.fillRect(0, 0, PW, PH); x.restore(); return c; }
function grad(x, stops) { const g = x.createLinearGradient(0, 0, 0, PH); stops.forEach(([o, c]) => g.addColorStop(o, c)); x.fillStyle = g; x.fillRect(0, 0, PW, PH); }
function dots(x, seed, n, cols, r0 = 5, r1 = 11) { const R = mulberry(seed); for (let i = 0; i < n; i++) { x.beginPath(); x.arc(R() * PW, R() * PH, r0 + R() * (r1 - r0), 0, TAU); x.fillStyle = cols[(R() * cols.length) | 0]; x.fill(); } }

export function pages() {
  const sky = page(x => {
    grad(x, [[0, '#6fc0ee'], [.7, '#c6ebf8'], [1, '#eaf8ec']]);
    const R = mulberry(3);
    for (let i = 0; i < 7; i++) { const cx = R() * PW, cy = PH * (.1 + R() * .4), w = 180 + R() * 240; x.fillStyle = 'rgba(255,255,255,.55)'; for (let k = 0; k < 5; k++) { x.beginPath(); x.ellipse(cx + (k - 2) * w * .22, cy - Math.sin(k / 4 * Math.PI) * w * .12, w * .2, w * .13, 0, 0, TAU); x.fill(); } }
    // (Ep. 6: the rainbow is a cut-paper piece on the backdrop now, see buildSets)
  });
  const ground = page(x => {
    grad(x, [[0, '#8cce68'], [1, '#a4d97e']]);
    for (let i = 0; i < 10; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.03)'; x.fillRect(0, PH * i / 10, PW, PH / 10); }
    // stepping-stone path from the apple tree to the front edge
    const R = mulberry(8);
    const pts = [[-.12, .1], [-.08, .16], [-.02, .19], [.05, .2], [.1, .23], [.07, .28]];
    x.lineCap = 'round'; x.beginPath(); smoothOpen(x, pts.map(([a, b]) => [gx(a), gz(b)])); x.lineWidth = 140; x.strokeStyle = 'rgba(214,184,119,.55)'; x.stroke();
    for (let i = 0; i < 22; i++) { const u = i / 21, k = Math.min(pts.length - 2, Math.floor(u * (pts.length - 1))), f = u * (pts.length - 1) - k; const px = gx(pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f) + (R() - .5) * 50, pz = gz(pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f) + (R() - .5) * 30; x.beginPath(); x.ellipse(px, pz, 34 + R() * 12, 22 + R() * 6, R() * 3, 0, TAU); x.fillStyle = '#efe0b8'; x.fill(); x.lineWidth = 5; x.strokeStyle = '#3a2a24'; x.stroke(); }
    dots(x, 5, 170, ['#ffffff', '#ffe066', '#ff9ec1', '#b58cff'], 5, 10);
    x.strokeStyle = '#6fb553'; x.lineWidth = 6; x.lineCap = 'round';
    for (let i = 0; i < 70; i++) { const px = R() * PW, py = R() * PH; x.beginPath(); x.moveTo(px - 12, py); x.lineTo(px - 5, py - 20); x.moveTo(px, py); x.lineTo(px + 2, py - 26); x.moveTo(px + 11, py); x.lineTo(px + 11, py - 18); x.stroke(); }
  });
  return { sky, ground };
}

// ---------- pop-up pieces ----------
// rec: {g, m, d (delay after rise), dir, sway, ph, grey (colour control), red (a find: shown in colour), keep (does not fold at the end)}
function popper(list, parent, item, x, y, z, o = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const m = cutMesh(item, o); if (o.flip) m.scale.x = -1;
  g.add(m); parent.add(g);
  const rec = { g, m, t0: o.t0 ?? 0, d: o.d ?? 0, dir: o.dir ?? (z > .15 ? -1 : 1), sway: o.sway || 0, ph: o.ph ?? x * 40, keep: !!o.keep, red: !!o.red };
  rec.grey = colorizeGroup(m, 1);   // the garden is in colour; only the kite is grey
  list.push(rec); return rec;
}
const dz = z => (.3 - z) * .9;   // back to front
export function riseOf(r, t) {
  const t0 = r.t0 + r.d, up = back(seg(t, t0, t0 + .55), 1.7);
  const tf = T.fold[0] + r.g.position.z * 4;   // fold down in the order they rose: far pieces first
  const dn = r.keep ? 1 : 1 - ss(seg(t, tf, tf + .45));
  return Math.min(up, dn);
}

export function buildSets(book) {
  const L = [], S = book.stage, K = book.sky, ex = {};
  // the garden is already standing when the film starts (t0 = -10)
  const B = (item, x, z, o = {}) => popper(L, S, item, x, 0, z, { t0: -10, d: dz(z), ...o });
  // the hills are green since Ep. 4
  ex.hills = [B(A.hill(.26, .08, '#b5e39a', '#93cc78', 11, { bumps: 2 }), -.11, .012), B(A.hill(.24, .07, '#a9dd8c', '#88c46c', 12, { bumps: 3 }), .11, .016), B(A.hill(.2, .045, '#8fd06e', '#6fb553', 13, { bumps: 2, dots: ['#fff', '#ffe066'] }), .16, .04)];
  B(A.pine(.075, '#3f9f5a', '#2e7c45', 23), -.2, .05, { sway: .02 });
  B(A.lolliTree(.055, '#6fcc55', '#4ea93e', 22), .19, .055, { sway: .03 });
  ex.tree = B(D.appleTree(.105), -.12, .07, { sway: .012 });
  B(A.fence(.07, .017), -.005, .085);
  B(A.lolliTree(.04, '#5cbf4a', '#3f9934', 25), .085, .07, { sway: .03 });
  const R0 = mulberry(90);
  for (let i = 0; i < 9; i++) { const x = -.2 + i * .05 + (R0() - .5) * .02; if (Math.abs(x - .06) < .03) continue; B(A.flower(.016 + R0() * .008, ['#ff7aa8', '#ffd23f', '#ffffff', '#b58cff'][i % 4], i), x, .235 + R0() * .03, { sway: .08 }); }
  B(A.bush(.065, .028, '#4fae4c', '#3a8a3a', 31), -.185, .27);
  B(A.bush(.055, .024, '#5cbb52', '#44953e', 32), .19, .272);
  // sun on a stick behind the far hills: rises when the colours come back
  { const g = new THREE.Group(), m = cutMesh(A.sunOnStick(.018, .09)); g.add(m); g.position.set(.05, -.11, .006); S.add(g); ex.sun = g; ex.sunGrey = colorizeGroup(m, 0); ex.sunMesh = m; }
  // clouds on strings (on the backdrop)
  ex.clouds = [];
  for (const [x, y, w, sd] of [[-.13, .2, .06, 1], [.12, .22, .05, 2], [-.01, .245, .04, 3]]) {
    const g = new THREE.Group(), m = cutMesh(A.cloud(w, sd)); g.add(m);
    for (const dx of [-w * .15, w * .2]) { const th = thread(.2); th.position.set(dx, 0, -.0004); g.add(th); }
    g.position.set(x, y, .03); K.add(g); ex.clouds.push({ g, y, ph: x * 30, grey: colorizeGroup(m, 0) });
  }

  // last episode's red things stay in the garden
  ex.apples = [];
  for (const [ax, ay, r] of [[-.024, .08, .0095], [.02, .088, .009], [-.002, .058, .01]]) {
    const g = new THREE.Group(), m = cutMesh(D.apple(r)); g.add(m); g.position.set(ax, ay, .0025); ex.tree.g.add(g); ex.apples.push(g);
  }
  B(D.strawberry(.03), .088, .128, { sway: .02 });
  B(A.mushroom(.034, '#e8413a', 7), .118, .105);

  // last episode's blue things stay too
  B(D.blueberryBush(.045, .03), -.19, .19);
  B(A.waveStrip(.06, .02, '#4aa3e8', '#2f78c4', 5, 4), .2, .175);

  // last episode's yellow things stay too
  B(D.sunflower(.06), -.215, .13, { sway: .02 });
  B(D.bluebird(.02, { body: '#ffd23f', shade: '#e0a81c', wing: '#ffe680', belly: '#fff3c4' }), .062, .112);

  // last episode's green things stay too
  B(D.cactus(.045), .215, .115);
  B(D.frog(.022), -.17, .115);

  // the fox has its orange since Ep. 5 (main.js keeps the happy card)
  ex.fox = [B(D.fox(.062), -.025, .06), B(D.fox(.062, true), -.025, .0602)];

  // the paper rainbow on the backdrop is whole since Ep. 6
  { const g = new THREE.Group(), m = cutMesh(D.rainbowArch(.17, .017, ['#ff6b6b', '#ffb347', '#ffe066', '#7ed97a', '#6cc3f0', '#9b5de5']));
    g.add(m); g.position.set(0, .015, .01); K.add(g); ex.rainbow = g; }
  // the kite flying in front of the rainbow: grey, it lost its pink
  { const g = new THREE.Group(), m = cutMesh(D.kite(.1)); g.add(m); g.position.set(.045, .065, .016); K.add(g);
    ex.kite = g; ex.kiteM = m; ex.pink = colorizeGroup(m, 0); }

  // ----- the three pink finds (pop up when their tab is pulled) -----
  ex.bberry = popper(L, S, D.pig(.04), -.12, 0, .135, { t0: T.pop[0], red: true, dir: 1 });
  ex.bird = popper(L, S, D.iceCream(.055), .045, 0, .15, { t0: T.pop[1], red: true, dir: 1 });
  ex.pond = popper(L, S, D.flamingo(.08), .155, 0, .13, { t0: T.pop[2], red: true, dir: 1 });

  // ----- pull-tabs: flat on the page, sticking out past the front edge -----
  ex.tabs = [];
  for (const x of [-.12, .045, .155]) {
    const g = new THREE.Group(), m = cutMesh(D.pullTab(.026, .055, '#fff3dc', '#ff5f9e')); m.rotation.x = -Math.PI / 2; g.add(m);
    g.position.set(x, .0007, .262); S.add(g); ex.tabs.push({ g, x, grey: colorizeGroup(m, 1) });
  }
  { const g = new THREE.Group(), m = cutMesh(D.pullTab(.026, .055, '#f3e2cc', '#8b5a2b', '?')); m.rotation.x = -Math.PI / 2; g.add(m); g.position.set(-.03, .0007, .25); S.add(g); ex.blueTab = g; }
  return { L, ex };
}

export function updatePops(L, t) {
  for (const r of L) {
    const k = riseOf(r, t);
    r.g.visible = k > .002; if (!r.g.visible) continue;
    r.g.rotation.x = r.dir * (Math.PI / 2) * (1 - k);
    if (r.sway) r.m.rotation.z = Math.sin(t * 1.6 + r.ph) * r.sway * k;
  }
}
