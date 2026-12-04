// Допоміжне: текстури, картки, написи, частинки. Детерміновано: жодного Math.random() у русі.
import * as THREE from 'three';
import { PX, CW, CH } from './chars.js';

export const LINE = '#2a1d17';
export function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = u => u <= 0 ? 0 : u >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * u);
export const easeOut = u => 1 - Math.pow(1 - clamp(u), 3);
export const easeIn = u => Math.pow(clamp(u), 3);
export const seg = (t, a, b) => clamp((t - a) / (b - a));
// ключі [[t, v], ...] → значення з easing між сусідніми
export function keys(t, ks, e = ease) {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) {
    const u = e((t - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0]));
    const a = ks[i - 1][1], b = ks[i][1];
    if (typeof a === 'number') return lerp(a, b, u);
    if (Array.isArray(a)) return a.map((v, j) => lerp(v, b[j], u));
    const o = {}; for (const k in a) o[k] = typeof a[k] === 'number' ? lerp(a[k], b[k], u) : (u < 0.5 ? a[k] : b[k]); return o;
  }
  return ks[ks.length - 1][1];
}
// біти: [[t, {..}], ...] → стан, що тримається (накопичується)
export function beats(t, bs) { const s = {}; for (const [bt, v] of bs) if (t >= bt) Object.assign(s, v); return s; }

// ---------- процедурні текстури ----------
export function canvasTex(w, h, draw, { repeat = null, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'); draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  t.anisotropy = 4;
  return t;
}
export function noiseFill(ctx, w, h, base, amp, seed = 1, n = 4000, size = 3) {
  ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const v = (r() - 0.5) * amp;
    ctx.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
    ctx.fillRect(r() * w, r() * h, size * (0.5 + r()), size * (0.5 + r()));
  }
}
export function worn(ctx, w, h, seed, k = 1) { // плями, подряпини (§3.1 «прожитість»)
  const r = rng(seed);
  for (let i = 0; i < 30 * k; i++) {
    ctx.fillStyle = `rgba(40,25,15,${0.04 + r() * 0.06})`;
    ctx.beginPath(); ctx.ellipse(r() * w, r() * h, 5 + r() * 30, 3 + r() * 18, r() * 3, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1;
  for (let i = 0; i < 25 * k; i++) { const x = r() * w, y = r() * h; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.5) * 40, y + (r() - 0.5) * 10); ctx.stroke(); }
}

// ---------- картка-персонаж (§2.5) ----------
export class Card {
  constructor(drawFn, { H = 0.6, res = PX, name = '' } = {}) {
    this.draw = drawFn; this.H = H; this.res = res; this.cache = new Map(); this.key = '';
    const geo = new THREE.PlaneGeometry(CW * H, CH * H);
    geo.translate(0, CH * H / 2, 0);
    this.mat = new THREE.MeshStandardMaterial({ transparent: false, alphaTest: 0.5, roughness: 0.62, metalness: 0, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.castShadow = true; this.mesh.receiveShadow = false; this.mesh.name = name;
    this.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaTest: 0.5 });
    this.mesh.customDepthMaterial = this.depth;
    this.root = new THREE.Group(); this.root.add(this.mesh);
    // контактна тінь (AO) під ступнями
    const ao = new THREE.Mesh(new THREE.CircleGeometry(0.42 * H * 1.6, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false, map: aoTex() }));
    ao.rotation.x = -Math.PI / 2; ao.position.y = 0.012; ao.scale.set(1.3, 0.7, 1); this.ao = ao; this.root.add(ao);
    this.info = null;
  }
  set(state, hires = false) {
    const key = JSON.stringify(state) + (hires ? 'H' : '');
    if (key === this.key) return this.info;
    this.key = key;
    let e = this.cache.get(key);
    if (!e) {
      const S = this.res * (hires ? 2 : 1);
      const c = document.createElement('canvas'); c.width = Math.round(CW * S); c.height = Math.round(CH * S);
      const info = this.draw(c.getContext('2d'), state, S);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      e = { t, info };
      if (this.cache.size > 160) { const k0 = this.cache.keys().next().value; this.cache.get(k0).t.dispose(); this.cache.delete(k0); }
      this.cache.set(key, e);
    }
    this.mat.map = e.t; this.depth.map = e.t; this.mat.needsUpdate = true; this.depth.needsUpdate = true;
    this.info = e.info; return e.info;
  }
  // поворот тільки навколо Y (billboard), ребро НІКОЛИ не видно
  face(cam, sq = 1, st = 1) {
    const p = this.root.getWorldPosition(_v);
    this.mesh.rotation.y = Math.atan2(cam.position.x - p.x, cam.position.z - p.z) - this.root.rotation.y;
    this.mesh.scale.set(st, sq, 1);
  }
}
const _v = new THREE.Vector3();
let _ao;
function aoTex() {
  if (_ao) return _ao;
  _ao = canvasTex(128, 128, (c, w, h) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  }, { srgb: false });
  return _ao;
}

// ---------- напис/табло в світі (контур, читається за 1 с) ----------
export class Label {
  constructor({ w = 1.2, h = 0.5, px = 256, draw }) {
    this.w = w; this.h = h; this.px = px; this.drawFn = draw; this.key = '';
    this.c = document.createElement('canvas'); this.c.width = Math.round(w * px); this.c.height = Math.round(h * px);
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace;
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, toneMapped: false, depthWrite: false });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.mat);
    this.mesh.renderOrder = 5;
  }
  set(...args) {
    const key = JSON.stringify(args);
    if (key === this.key) return; this.key = key;
    const ctx = this.c.getContext('2d'); ctx.clearRect(0, 0, this.c.width, this.c.height);
    this.drawFn(ctx, this.c.width, this.c.height, ...args); this.tex.needsUpdate = true;
  }
}
export function outlinedText(ctx, txt, x, y, size, fill, { stroke = LINE, sw = 0.16, font = 'Inter', weight = 900, align = 'center' } = {}) {
  ctx.font = `${weight} ${size}px ${font}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = size * sw; ctx.strokeStyle = stroke; ctx.strokeText(txt, x, y);
  ctx.fillStyle = fill; ctx.fillText(txt, x, y);
}
export function panel(ctx, x, y, w, h, r, fill, lw = 6) {
  ctx.beginPath(); ctx.roundRect(x + lw / 2, y + lw / 2, w - lw, h - lw, r); ctx.lineWidth = lw; ctx.strokeStyle = LINE; ctx.stroke(); ctx.fillStyle = fill; ctx.fill();
}

// ---------- спрайт-частинки (детерміновані) ----------
export function softTex(col = '255,255,255') {
  return canvasTex(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, `rgba(${col},1)`); g.addColorStop(0.4, `rgba(${col},0.6)`); g.addColorStop(1, `rgba(${col},0)`);
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  });
}
export class Particles {
  // f(i, t, out) → заповнює out = {x,y,z,s,a} ; a = прозорість (0 — сховано)
  constructor(n, { tex, size = 0.1, color = 0xffffff, blending = THREE.NormalBlending, f, depthWrite = false, opacity = 1 }) {
    this.n = n; this.f = f;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 3); this.al = new Float32Array(n); this.sz = new Float32Array(n);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('alpha', new THREE.BufferAttribute(this.al, 1));
    g.setAttribute('psize', new THREE.BufferAttribute(this.sz, 1));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: tex }, color: { value: new THREE.Color(color) }, scale: { value: 600 }, opacity: { value: opacity } },
      vertexShader: `attribute float alpha; attribute float psize; varying float vA; uniform float scale;
        void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vA=alpha*smoothstep(0.5,1.4,-mv.z); gl_PointSize=psize*scale/(-mv.z); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 color; uniform float opacity; varying float vA;
        void main(){ vec4 c=texture2D(map,gl_PointCoord); gl_FragColor=vec4(color*c.rgb, c.a*vA*opacity); if(gl_FragColor.a<0.004) discard; }`,
      transparent: true, depthWrite, blending,
    });
    this.points = new THREE.Points(g, this.mat); this.points.frustumCulled = false; this.size = size;
    this.o = { x: 0, y: 0, z: 0, s: 1, a: 1 };
  }
  update(t, ctx) {
    const o = this.o;
    for (let i = 0; i < this.n; i++) {
      o.x = o.y = o.z = 0; o.s = 1; o.a = 1; this.f(i, t, o, ctx);
      this.pos[i * 3] = o.x; this.pos[i * 3 + 1] = o.y; this.pos[i * 3 + 2] = o.z; this.al[i] = o.a; this.sz[i] = o.s * this.size;
    }
    const g = this.points.geometry; g.attributes.position.needsUpdate = true; g.attributes.alpha.needsUpdate = true; g.attributes.psize.needsUpdate = true;
  }
}
export function hash(i, k = 0) { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }
