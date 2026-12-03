// [Р8] Наповнювач світу: реквізит, що робить локацію «прожитою». STYLE3 §3.1.
// const D = makeDresser(THREE, { seed: 7, RoundedBoxGeometry });
//   D.wall(parent, { x, y, z, w, h, ry, base, trim, decor })   — стіна з плінтусом, панеллю, розетками, вимикачем, рамками, плакатами, кабелем, плямами
//   D.floor(parent, { x, z, w, d, kind:'planks'|'tiles'|'lino', rug })
//   D.shelf(parent, { x, y, z, w, h, levels, kind:'home'|'store'|'office' })  — заставлена полиця (InstancedMesh)
//   D.scatter(parent, { x, y, z, w, d, n, kinds })               — дрібниці на поверхні: чашки, папери, книжки, ручки, тарілки, банки
//   D.plant(parent, { x, y, z, size, kind:'leafy'|'tall'|'cactus' })
//   D.windowView(parent, { x, y, z, w, h, ry, kind:'city'|'trees'|'dusk', curtains })
//   D.lampShade(parent, { x, y, z, color, light })                — підвісна лампа (з PointLight за бажанням)
//   D.extras(parent, { charCanvas, items:[[name, ex, x, z]], S, scale, dim })  — фонові люди-картки
//   D.dust(scene, { center, size, n }) → update(t)                  — пил у світлі (життя в повітрі)
//   D.worn(base, { w, h, stains, scratches, edge })                 — CanvasTexture «з історією»: плями, подряпини, брудні краї
// Усе — Group, що вже додана до parent; тіні ввімкнені.

export function makeDresser(THREE, { seed = 1, RoundedBoxGeometry = null } = {}) {
  let s = seed >>> 0; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
  const box = (w, h, d, r = 0.02) => (RoundedBoxGeometry ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)) : new THREE.BoxGeometry(w, h, d));
  const add = (p, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const FONT = (px) => `900 ${px}px Montserrat, Inter, sans-serif`;
  const group = (p, x = 0, y = 0, z = 0, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; };
  const shade = (hex, k) => { const c = new THREE.Color(hex); c.offsetHSL(0, 0, k); return c; };
  const PAL = {
    home: ['#c8502a', '#e8b84a', '#3a6a8a', '#6a8a4a', '#8a4a6a', '#e8dcc0', '#4a3a2a', '#d8d0c0'],
    store: ['#d8402a', '#f2b632', '#2f6ab8', '#3ab8a8', '#f26a8a', '#8ad84a', '#7a4ab8', '#f4f0e8'],
    office: ['#3a4a6a', '#e8e4dc', '#c8302a', '#5a7a9a', '#d8c8a0', '#2a2a2e'],
  };

  // ---------- фактура «з історією»
  function worn(base, { w = 512, h = 512, stains = 10, scratches = 30, edge = 0.25, tile = null } = {}) {
    return tex(w, h, (g) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      if (tile) tile(g, w, h);
      for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '0,0,0'},${rnd() * 0.035})`; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 14, 2 + rnd() * 14); }
      for (let i = 0; i < stains; i++) { const x = rnd() * w, y = rnd() * h, r = 10 + rnd() * 50; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(90,70,40,${0.08 + rnd() * 0.1})`); gr.addColorStop(1, 'rgba(90,70,40,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
      g.strokeStyle = 'rgba(40,30,20,0.18)'; g.lineWidth = 1.2;
      for (let i = 0; i < scratches; i++) { const x = rnd() * w, y = rnd() * h, a = rnd() * 6.28, l = 6 + rnd() * 30; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
      if (edge > 0) { const gr = g.createLinearGradient(0, h, 0, h * (1 - edge)); gr.addColorStop(0, 'rgba(60,45,30,0.22)'); gr.addColorStop(1, 'rgba(60,45,30,0)'); g.fillStyle = gr; g.fillRect(0, h * (1 - edge), w, h * edge); }
    });
  }

  // ---------- плакат / рамка / наліпка
  function poster(p, { x, y, z, w = 0.5, h = 0.7, kind = pick(['poster', 'frame', 'calendar', 'note']), text } = {}) {
    const g = group(p, x, y, z);
    if (kind === 'frame') {
      add(g, box(w + 0.06, h + 0.06, 0.03), std(pick(['#5a3a22', '#2a2a2e', '#c8a050', '#f4f0e8'])), 0, 0, 0);
      const hue = rnd();
      add(g, new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex(128, 160, (c, cw, ch) => { const gr = c.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, `hsl(${hue * 360},45%,72%)`); gr.addColorStop(1, `hsl(${(hue * 360 + 40) % 360},40%,45%)`); c.fillStyle = gr; c.fillRect(0, 0, cw, ch); c.fillStyle = `hsl(${(hue * 360 + 180) % 360},30%,30%)`; c.beginPath(); c.moveTo(0, ch); c.lineTo(cw * 0.35, ch * 0.5); c.lineTo(cw * 0.6, ch * 0.75); c.lineTo(cw * 0.8, ch * 0.4); c.lineTo(cw, ch); c.fill(); c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(cw * 0.7, ch * 0.25, 10, 0, 7); c.fill(); }), roughness: 0.4 }), 0, 0, 0.017);
    } else if (kind === 'calendar') {
      add(g, new THREE.PlaneGeometry(w * 0.7, h * 0.8), new THREE.MeshStandardMaterial({ map: tex(140, 180, (c, cw, ch) => { c.fillStyle = '#f8f6f0'; c.fillRect(0, 0, cw, ch); c.fillStyle = '#c8302a'; c.fillRect(0, 0, cw, 40); c.fillStyle = '#fff'; c.font = FONT(22); c.textAlign = 'center'; c.fillText(text || pick(['БЕРЕЗЕНЬ', 'ЛИПЕНЬ', 'ЖОВТЕНЬ']), cw / 2, 28); c.fillStyle = '#555'; c.font = FONT(12); for (let i = 0; i < 30; i++) c.fillText(String(i + 1), 16 + (i % 7) * 18, 62 + Math.floor(i / 7) * 22); c.strokeStyle = '#c8302a'; c.lineWidth = 2; c.beginPath(); c.arc(16 + 3 * 18, 58 + 2 * 22, 9, 0, 7); c.stroke(); }), roughness: 0.8, side: THREE.DoubleSide }), 0, 0, 0.005);
    } else if (kind === 'note') {
      for (let k = 0; k < 3; k++) { const m = add(g, new THREE.PlaneGeometry(0.12, 0.12), std(pick(['#f2e24a', '#f29aba', '#9ad8f2', '#aaf29a'])), (k - 1) * 0.14 + (rnd() - 0.5) * 0.04, (rnd() - 0.5) * 0.08, 0.004 + k * 0.001); m.rotation.z = (rnd() - 0.5) * 0.3; }
    } else {
      const bg = pick(['#f2c52a', '#2f6ab8', '#d8402a', '#3ab8a8', '#f4ecd8']), fg = bg === '#f4ecd8' ? '#2a1d17' : '#ffffff';
      const t = text || pick(['ЗНИЖКИ', 'КОНЦЕРТ', 'ЙОГА', 'ПІЦА', 'ТИША!', 'КАВА', 'ВИСТАВКА', 'КІНО']);
      const m = add(g, new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex(200, 280, (c, cw, ch) => { c.fillStyle = bg; c.fillRect(0, 0, cw, ch); c.fillStyle = fg; c.globalAlpha = 0.25; c.beginPath(); c.arc(cw * 0.5, ch * 0.4, cw * 0.35, 0, 7); c.fill(); c.globalAlpha = 1; c.font = FONT(t.length > 6 ? 30 : 40); c.textAlign = 'center'; c.fillText(t, cw / 2, ch * 0.78); c.font = FONT(14); c.fillText('· · · · · ·', cw / 2, ch * 0.88); }), roughness: 0.85, side: THREE.DoubleSide }), 0, 0, 0.004);
      m.rotation.z = (rnd() - 0.5) * 0.06;
      [[-1, 1], [1, 1]].forEach(([sx, sy]) => add(g, new THREE.SphereGeometry(0.012, 6, 4), std('#c8302a'), sx * w * 0.42, sy * h * 0.45, 0.01));
    }
    return g;
  }

  // ---------- стіна: плінтус, панель, розетки, вимикач, декор, кабель, плями
  function wall(p, { x = 0, y = 0, z = 0, w = 6, h = 3, ry = 0, base = '#efe6d4', trim = '#8a6a4a', panel = null, decor = true, skip = [] } = {}) {
    const g = group(p, x, y, z, ry);
    const t = worn(base, { stains: 14, scratches: 20, edge: 0.18 }); t.repeat.set(w / 3, h / 3);
    add(g, new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), 0, h / 2, 0);
    add(g, new THREE.BoxGeometry(w, 0.1, 0.03), std(trim), 0, 0.05, 0.015);
    if (panel) { add(g, new THREE.PlaneGeometry(w, 0.9), std(panel, { roughness: 0.6 }), 0, 0.45 + 0.05, 0.004); add(g, new THREE.BoxGeometry(w, 0.04, 0.035), std(trim), 0, 0.95, 0.018); }
    add(g, new THREE.BoxGeometry(w, 0.06, 0.04), std(shade(base, -0.08)), 0, h - 0.03, 0.02);
    if (!decor) return g;
    const free = (xx, ww) => !skip.some(([a, b]) => xx + ww / 2 > a && xx - ww / 2 < b);
    // розетки й вимикач
    const plate = std('#f4f2ec', { roughness: 0.4 });
    for (let k = 0; k < Math.max(1, Math.round(w / 2.5)); k++) { const xx = -w / 2 + 0.4 + rnd() * (w - 0.8); if (!free(xx, 0.1)) continue; add(g, box(0.09, 0.09, 0.015, 0.01), plate, xx, 0.32, 0.008); [-0.015, 0.015].forEach((dx) => add(g, new THREE.CylinderGeometry(0.006, 0.006, 0.01, 6), std('#2a2a2a'), xx + dx, 0.32, 0.016).rotation.x = Math.PI / 2); }
    { const xx = -w / 2 + 0.3 + rnd() * 0.6; if (free(xx, 0.1)) add(g, box(0.08, 0.12, 0.015, 0.01), plate, xx, 1.15, 0.008); }
    // кабель під стелею з одним провисом
    const cy = h - 0.2, pts = []; for (let k = 0; k <= 12; k++) { const u = k / 12; pts.push(V(-w / 2 + u * w, cy - Math.sin(u * Math.PI) * 0.04 * (rnd() * 0.5 + 0.5), 0.012)); }
    add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.006, 5), std('#f4f2ec'), 0, 0, 0);
    // рамки, плакати, календар, наліпки — купками, не рівним рядом
    const n = Math.max(2, Math.round(w * 0.9));
    for (let k = 0; k < n; k++) {
      const xx = -w / 2 + 0.35 + (k + rnd() * 0.6) * (w - 0.7) / n, kind = pick(['frame', 'frame', 'poster', 'calendar', 'note']);
      const ww = kind === 'poster' ? 0.4 + rnd() * 0.2 : 0.25 + rnd() * 0.25; if (!free(xx, ww + 0.1)) continue;
      poster(g, { x: xx, y: 1.35 + rnd() * 0.6, z: 0.006, w: ww, h: ww * (1.2 + rnd() * 0.3), kind });
    }
    // вентиляційна решітка
    { const xx = w / 2 - 0.4 - rnd() * 0.5; if (free(xx, 0.25)) { const v = add(g, box(0.25, 0.15, 0.015, 0.01), std('#e8e8e4'), xx, h - 0.4, 0.008); for (let k = 0; k < 5; k++) add(g, new THREE.BoxGeometry(0.21, 0.01, 0.006), std('#8a8a86'), xx, h - 0.45 + k * 0.025, 0.017); } }
    return g;
  }

  // ---------- підлога: дошки/плитка з варіацією + килим + потертості
  function floor(p, { x = 0, z = 0, w = 8, d = 6, kind = 'planks', base = '#9a6a42', rug = true } = {}) {
    const g = group(p, x, 0, z);
    const t = worn(base, { w: 1024, h: 1024, stains: 20, scratches: 80, edge: 0, tile: (c, cw, ch) => {
      if (kind === 'planks') { for (let y = 0; y < ch; y += 64) { let xx = -rnd() * 200; while (xx < cw) { const l = 160 + rnd() * 260; c.fillStyle = shade(base, (rnd() - 0.5) * 0.1).getStyle(); c.fillRect(xx, y, l - 3, 61); c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(xx + l - 3, y, 3, 64); xx += l; } c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(0, y + 61, cw, 3); } }
      else if (kind === 'tiles') { for (let y = 0; y < ch; y += 128) for (let xx = 0; xx < cw; xx += 128) { c.fillStyle = shade(base, ((xx + y) / 128) % 2 ? 0.06 : -0.04 + (rnd() - 0.5) * 0.03).getStyle(); c.fillRect(xx + 2, y + 2, 124, 124); } }
    } });
    t.repeat.set(w / 4, d / 4);
    const f = add(g, new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, roughness: kind === 'tiles' ? 0.35 : 0.7 }), 0, 0, 0); f.rotation.x = -Math.PI / 2; f.castShadow = false;
    if (rug) {
      const rw = Math.min(2.4, w * 0.4), rd = Math.min(1.6, d * 0.35), c1 = pick(['#8a2a2a', '#2a4a7a', '#4a6a3a', '#7a5a2a']);
      const r = add(g, new THREE.PlaneGeometry(rw, rd), new THREE.MeshStandardMaterial({ map: tex(256, 170, (c, cw, ch) => { c.fillStyle = c1; c.fillRect(0, 0, cw, ch); c.strokeStyle = '#e8d8b0'; c.lineWidth = 6; c.strokeRect(12, 12, cw - 24, ch - 24); c.strokeRect(26, 26, cw - 52, ch - 52); c.fillStyle = '#e8d8b0'; for (let k = 0; k < 5; k++) { c.save(); c.translate(cw / 2, ch / 2); c.rotate(k * 0.63); c.fillRect(-40, -4, 80, 8); c.restore(); } }), roughness: 0.95 }), (rnd() - 0.5) * w * 0.2, 0.004, (rnd() - 0.5) * d * 0.2);
      r.rotation.x = -Math.PI / 2; r.rotation.z = (rnd() - 0.5) * 0.15; r.castShadow = false;
    }
    return g;
  }

  // ---------- заставлена полиця (каркас + InstancedMesh речей)
  function shelf(p, { x = 0, y = 0, z = 0, w = 1.6, h = 1.8, depth = 0.35, levels = 4, kind = 'home', frame = '#7a5232' } = {}) {
    const g = group(p, x, y, z); const fm = std(frame);
    add(g, new THREE.BoxGeometry(w, h, 0.03), fm, 0, h / 2, -depth / 2);
    [-w / 2, w / 2].forEach((xx) => add(g, new THREE.BoxGeometry(0.035, h, depth), fm, xx, h / 2, 0));
    const ys = []; for (let k = 0; k <= levels; k++) { const yy = 0.04 + k * (h - 0.08) / levels; ys.push(yy); add(g, new THREE.BoxGeometry(w, 0.03, depth), fm, 0, yy, 0); }
    const pal = PAL[kind] || PAL.home, M = new THREE.Matrix4(), C = new THREE.Color(), Qn = new THREE.Quaternion(), E = new THREE.Euler();
    const boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), std('#ffffff', { roughness: 0.6 }), 260);
    const jars = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 14), std('#ffffff', { roughness: 0.35 }), 80);
    let nb = 0, nj = 0;
    for (let k = 0; k < levels; k++) {
      const y0 = ys[k] + 0.015, room = ys[k + 1] - ys[k] - 0.04; let xx = -w / 2 + 0.04;
      while (xx < w / 2 - 0.08) {
        const r = rnd();
        if (kind !== 'store' && r < 0.1) { xx += 0.08 + rnd() * 0.15; continue; }               // проміжок
        if (r < 0.55 || kind === 'store') {                                                    // книжки / коробки
          const bw = kind === 'store' ? 0.1 + rnd() * 0.12 : 0.03 + rnd() * 0.04, bh = room * (0.55 + rnd() * 0.4), bd = depth * (0.6 + rnd() * 0.3);
          const lean = kind !== 'store' && rnd() < 0.12 ? 0.25 : 0;
          E.set(0, 0, lean); Qn.setFromEuler(E); M.compose(V(xx + bw / 2 + lean * bh * 0.5, y0 + bh / 2, (rnd() - 0.5) * 0.03), Qn, V(bw, bh, bd)); boxes.setMatrixAt(nb, M); boxes.setColorAt(nb, C.set(pick(pal)).offsetHSL(0, 0, (rnd() - 0.5) * 0.1)); nb++; xx += bw + (lean ? bh * 0.4 : 0.004);
        } else if (r < 0.8) {                                                                  // банки, вази
          const jr = 0.035 + rnd() * 0.04, jh = Math.min(room * 0.8, jr * (1.5 + rnd() * 2));
          M.compose(V(xx + jr, y0 + jh / 2, 0), Qn.identity(), V(jr * 2, jh, jr * 2)); jars.setMatrixAt(nj, M); jars.setColorAt(nj, C.set(pick(pal))); nj++; xx += jr * 2 + 0.02;
        } else {                                                                               // стос лежачих книжок / складені коробки
          let yy = y0; const bw = 0.12 + rnd() * 0.08; for (let q = 0; q < 2 + Math.floor(rnd() * 3); q++) { const th = 0.025 + rnd() * 0.02; if (yy + th > y0 + room) break; M.compose(V(xx + bw / 2, yy + th / 2, 0), Qn.identity(), V(bw, th, depth * 0.6)); boxes.setMatrixAt(nb, M); boxes.setColorAt(nb, C.set(pick(pal))); nb++; yy += th; } xx += bw + 0.02;
        }
        if (nb > 250 || nj > 75) break;
      }
    }
    boxes.count = nb; jars.count = nj; [boxes, jars].forEach((m) => { m.castShadow = m.receiveShadow = true; g.add(m); });
    return g;
  }

  // ---------- дрібниці на поверхні
  const SMALL = {
    mug: (g) => { const c = pick(['#f2c52a', '#2f6ab8', '#f4f0e8', '#c8302a']); add(g, new THREE.CylinderGeometry(0.04, 0.036, 0.09, 14), std(c, { roughness: 0.4 }), 0, 0.045, 0); add(g, new THREE.TorusGeometry(0.025, 0.007, 6, 10), std(c), 0.045, 0.05, 0); },
    papers: (g) => { for (let k = 0; k < 3; k++) { const m = add(g, new THREE.PlaneGeometry(0.2, 0.28), std('#f8f6ee', { side: THREE.DoubleSide }), (rnd() - 0.5) * 0.04, 0.002 + k * 0.002, (rnd() - 0.5) * 0.04); m.rotation.x = -Math.PI / 2; m.rotation.z = (rnd() - 0.5) * 0.5; } },
    books: (g) => { let y = 0; for (let k = 0; k < 2 + Math.floor(rnd() * 2); k++) { const th = 0.025 + rnd() * 0.015; const m = add(g, box(0.16, th, 0.22, 0.004), std(pick(PAL.home)), (rnd() - 0.5) * 0.02, y + th / 2, 0); m.rotation.y = (rnd() - 0.5) * 0.3; y += th; } },
    pen: (g) => { const m = add(g, new THREE.CylinderGeometry(0.005, 0.005, 0.14, 6), std(pick(['#2f6ab8', '#c8302a', '#2a2a2a'])), 0, 0.006, 0); m.rotation.z = Math.PI / 2; m.rotation.y = rnd() * 3; },
    plate: (g) => { add(g, new THREE.CylinderGeometry(0.1, 0.08, 0.015, 20), std('#f4f2ec', { roughness: 0.3 }), 0, 0.008, 0); if (rnd() < 0.6) add(g, new THREE.SphereGeometry(0.03, 8, 6), std(pick(['#c8302a', '#e8a83a', '#8ac83a'])), 0.02, 0.035, 0); },
    jar: (g) => { add(g, new THREE.CylinderGeometry(0.045, 0.045, 0.12, 14), new THREE.MeshStandardMaterial({ color: '#d8e8e0', transparent: true, opacity: 0.6, roughness: 0.1 }), 0, 0.06, 0); add(g, new THREE.CylinderGeometry(0.048, 0.048, 0.02, 14), std(pick(['#c8302a', '#e8c83a'])), 0, 0.13, 0); },
    phone: (g) => { add(g, box(0.07, 0.008, 0.14, 0.004), std('#1a1a1e', { roughness: 0.2 }), 0, 0.004, 0).rotation.y = rnd() * 3; },
    keys: (g) => { add(g, new THREE.TorusGeometry(0.02, 0.004, 6, 12), std('#c8c8c8', { metalness: 0.8, roughness: 0.3 }), 0, 0.004, 0).rotation.x = Math.PI / 2; for (let k = 0; k < 2; k++) add(g, box(0.05, 0.004, 0.015, 0.002), std('#d8b84a', { metalness: 0.8 }), 0.03 + k * 0.01, 0.004, k * 0.015).rotation.y = k * 0.6; },
    bottle: (g) => { add(g, new THREE.CylinderGeometry(0.03, 0.035, 0.2, 12), new THREE.MeshStandardMaterial({ color: pick(['#3a8a4a', '#8a5a2a', '#d8e8f0']), transparent: true, opacity: 0.75, roughness: 0.1 }), 0, 0.1, 0); add(g, new THREE.CylinderGeometry(0.012, 0.02, 0.06, 10), std('#3a8a4a'), 0, 0.23, 0); },
  };
  function scatter(p, { x = 0, y = 0, z = 0, w = 1, d = 0.6, n = 6, kinds = Object.keys(SMALL), avoid = [] } = {}) {
    const g = group(p, x, y, z); const placed = [];
    for (let k = 0; k < n * 4 && placed.length < n; k++) {
      const px = (rnd() - 0.5) * w, pz = (rnd() - 0.5) * d;
      if (placed.some(([a, b]) => Math.hypot(a - px, b - pz) < 0.14) || avoid.some(([a, b, r]) => Math.hypot(a - px, b - pz) < r)) continue;
      const it = group(g, px, 0, pz, rnd() * 6.28); SMALL[pick(kinds)](it); placed.push([px, pz]);
    }
    return g;
  }

  // ---------- рослина в горщику
  function plant(p, { x = 0, y = 0, z = 0, size = 1, kind = pick(['leafy', 'tall', 'cactus']) } = {}) {
    const g = group(p, x, y, z); g.scale.setScalar(size);
    const pot = pick(['#c8603a', '#e8e4dc', '#3a6a8a', '#2a2a2e']);
    add(g, new THREE.CylinderGeometry(0.13, 0.1, 0.22, 16), std(pot, { roughness: 0.6 }), 0, 0.11, 0);
    add(g, new THREE.CylinderGeometry(0.12, 0.12, 0.02, 16), std('#4a3424'), 0, 0.215, 0);
    const leaf = std(pick(['#3a8a4a', '#4a9a3a', '#2a7a5a']), { roughness: 0.6, side: THREE.DoubleSide });
    if (kind === 'cactus') { add(g, new THREE.CapsuleGeometry(0.06, 0.22, 4, 10), std('#4a8a4a'), 0, 0.38, 0); const a = add(g, new THREE.CapsuleGeometry(0.035, 0.08, 4, 8), std('#4a8a4a'), 0.08, 0.38, 0); a.rotation.z = -0.6; }
    else { const nL = kind === 'tall' ? 9 : 14; for (let k = 0; k < nL; k++) { const a = k * 2.4, up = kind === 'tall' ? 0.5 + rnd() * 0.5 : 0.2 + rnd() * 0.25; const m = add(g, new THREE.SphereGeometry(0.08, 8, 6), leaf, Math.cos(a) * 0.08, 0.22 + up * 0.7, Math.sin(a) * 0.08); m.scale.set(0.55, 0.12, 1.4); m.rotation.set(-0.6 + rnd() * 0.4, a, 0.8 * (rnd() - 0.5)); m.position.x += Math.cos(a) * up * 0.25; m.position.z += Math.sin(a) * up * 0.25; } }
    return g;
  }

  // ---------- вікно з видом, підвіконням, фіранками, вазоном
  function windowView(p, { x = 0, y = 1.6, z = 0, w = 1.3, h = 1.2, ry = 0, kind = 'city', curtains = true, frame = '#f4f2ec' } = {}) {
    const g = group(p, x, y, z, ry);
    const view = tex(512, 480, (c, cw, ch) => {
      const sky = { city: ['#8ac0e8', '#e0eef8'], trees: ['#9ad0f0', '#e8f4f8'], dusk: ['#2a3a7a', '#f0a070'] }[kind] || ['#8ac0e8', '#e0eef8'];
      const gr = c.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]); c.fillStyle = gr; c.fillRect(0, 0, cw, ch);
      if (kind === 'trees') { for (let k = 0; k < 9; k++) { c.fillStyle = `hsl(${100 + rnd() * 30},${35 + rnd() * 15}%,${30 + rnd() * 15}%)`; c.beginPath(); c.arc(rnd() * cw, ch * (0.55 + rnd() * 0.3), 50 + rnd() * 70, 0, 7); c.fill(); } }
      else { for (let layer = 0; layer < 2; layer++) { let xx = 0; while (xx < cw) { const bw = 40 + rnd() * 70, bh = ch * (0.25 + rnd() * 0.45) * (layer ? 0.8 : 1); c.fillStyle = layer ? (kind === 'dusk' ? '#1a1a30' : '#5a6a80') : (kind === 'dusk' ? '#2a2a44' : '#8a9ab0'); c.fillRect(xx, ch - bh, bw, bh); c.fillStyle = kind === 'dusk' ? '#f2d27a' : 'rgba(255,255,255,0.5)'; for (let wy = ch - bh + 10; wy < ch - 10; wy += 18) for (let wx = xx + 6; wx < xx + bw - 8; wx += 14) if (rnd() < (kind === 'dusk' ? 0.35 : 0.6)) c.fillRect(wx, wy, 6, 9); xx += bw + 4; } } }
    });
    add(g, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: view, toneMapped: false, color: 0xd6d6d6 }), 0, 0, -0.02).castShadow = false;
    const fm = std(frame, { roughness: 0.5 });
    [[0, h / 2, w + 0.1, 0.07], [0, -h / 2, w + 0.1, 0.07], [-w / 2, 0, 0.07, h], [w / 2, 0, 0.07, h], [0, 0, 0.04, h], [0, h * 0.15, w, 0.04]].forEach(([xx, yy, ww, hh]) => add(g, new THREE.BoxGeometry(ww, hh, 0.06), fm, xx, yy, 0));
    add(g, new THREE.BoxGeometry(w + 0.3, 0.05, 0.25), fm, 0, -h / 2 - 0.05, 0.1);
    plant(g, { x: w * 0.3, y: -h / 2 - 0.025, z: 0.1, size: 0.7 });
    SMALL.jar(group(g, -w * 0.3, -h / 2 - 0.025, 0.12));
    if (curtains) { const cm = std(pick(['#e8d8a0', '#c8d8e8', '#e8c0b0']), { side: THREE.DoubleSide, roughness: 0.9 }); [-1, 1].forEach((sg) => { for (let k = 0; k < 4; k++) add(g, new THREE.CylinderGeometry(0.05, 0.06, h + 0.3, 8, 1, true, 0, Math.PI), cm, sg * (w / 2 + 0.1 + k * 0.07), 0, 0.12).rotation.y = Math.PI; }); add(g, new THREE.CylinderGeometry(0.015, 0.015, w + 0.8, 8), std('#5a3a22'), 0, h / 2 + 0.17, 0.12).rotation.z = Math.PI / 2; }
    return g;
  }

  // ---------- підвісна лампа
  function lampShade(p, { x = 0, y = 2.5, z = 0, color = '#d8402a', light = true, intensity = 3, cord = 0.6 } = {}) {
    const g = group(p, x, y, z);
    add(g, new THREE.ConeGeometry(0.28, 0.22, 24, 1, true), std(color, { side: THREE.DoubleSide }), 0, 0, 0);
    add(g, new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff2c8 }), 0, -0.1, 0).castShadow = false;
    add(g, new THREE.CylinderGeometry(0.006, 0.006, cord, 6), std('#2a2a2a'), 0, 0.11 + cord / 2, 0);
    if (light) { const L = new THREE.PointLight(0xffd8a0, intensity, 6, 1.6); L.position.set(0, -0.2, 0); g.add(L); }
    return g;
  }

  // ---------- фонові люди-картки (притлумлені, щоб не крали увагу)
  function extras(p, { charCanvas, items, S = 160, scale = 1, dim = 0.82, HM = 0.63 }) {
    const g = group(p); const cards = [];
    for (const [name, ex, x, z, opt = {}] of items) {
      const c = charCanvas(name, S, { ex, light: 'left', w: 2.9, ...opt }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const pw = 2.9 * HM * scale, ph = 3.45 * HM * scale;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, color: new THREE.Color(dim, dim, dim) }));
      m.position.set(x, ph / 2 - 0.15 * HM * scale, z); m.castShadow = true; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaTest: 0.5, map: t }); g.add(m); cards.push(m);
    }
    g.userData.face = (cam) => cards.forEach((m) => { m.rotation.y = Math.atan2(cam.x - m.position.x - g.position.x, cam.z - m.position.z - g.position.z); });
    return g;
  }

  // ---------- пил у світлі
  function dust(scene, { center = V(0, 1.5, 0), size = V(3, 2, 2), n = 120, color = 0xfff0d0 } = {}) {
    const pos = new Float32Array(n * 3), seeds = [];
    for (let i = 0; i < n; i++) seeds.push([rnd(), rnd(), rnd(), 0.5 + rnd()]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size: 0.008, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }));
    scene.add(pts);
    return (t) => { for (let i = 0; i < n; i++) { const [a, b, c, sp] = seeds[i]; pos[i * 3] = center.x + (a - 0.5) * size.x + Math.sin(t * 0.3 * sp + i) * 0.08; pos[i * 3 + 1] = center.y + (((b + t * 0.02 * sp) % 1) - 0.5) * size.y; pos[i * 3 + 2] = center.z + (c - 0.5) * size.z + Math.cos(t * 0.25 * sp + i) * 0.08; } geo.attributes.position.needsUpdate = true; };
  }

  return { rnd, pick, worn, poster, wall, floor, shelf, scatter, plant, windowView, lampShade, extras, dust, SMALL };
}
