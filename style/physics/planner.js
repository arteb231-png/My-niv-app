// Планувальник шляху: персонаж обходить стіл, а не «ковзає» в нього і застрягає.
// Сітка XZ (крок 0,1 м), клітинка зайнята, якщо коло тіла в ній перетинає тверде тіло.
// A* з 8 сусідами → «натягування нитки» (прямі відрізки, де коло вільне на всьому шляху).

// circles — додаткові перешкоди (інші персонажі, що стоять чи сидять): [{ x, z, r }]
export function planPath(world, body, from, to, { cell = 0.1, ignore = null, clearance = 0.02, maxNodes = 400000, circles = [], height = null } = {}) {
  const P = body.p;
  const r = P.radius + clearance;
  const y = from.y ?? body.state.y;
  const y0 = y + 0.005, y1 = y + (height ?? P.height), stepTop = y + P.step;
  const free = (x, z) => world.circleFree(x, z, r, y0, y1, ignore, stepTop)
    && circles.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + r);

  const b = world.bounds(1);
  b.x0 = Math.min(b.x0, from.x - 1, to.x - 1); b.x1 = Math.max(b.x1, from.x + 1, to.x + 1);
  b.z0 = Math.min(b.z0, from.z - 1, to.z - 1); b.z1 = Math.max(b.z1, from.z + 1, to.z + 1);
  const nx = Math.ceil((b.x1 - b.x0) / cell) + 1, nz = Math.ceil((b.z1 - b.z0) / cell) + 1;
  if (nx * nz > maxNodes) throw new Error(`планувальник: сітка ${nx}×${nz} завелика, збільште cell`);
  const toI = (x, z) => [Math.round((x - b.x0) / cell), Math.round((z - b.z0) / cell)];
  const toW = (i, k) => ({ x: b.x0 + i * cell, z: b.z0 + k * cell });
  const blocked = new Int8Array(nx * nz).fill(-1); // -1 невідомо, 0 вільно, 1 зайнято
  const isBlocked = (i, k) => {
    if (i < 0 || k < 0 || i >= nx || k >= nz) return true;
    const id = k * nx + i;
    if (blocked[id] < 0) { const w = toW(i, k); blocked[id] = free(w.x, w.z) ? 0 : 1; }
    return blocked[id] === 1;
  };

  // пряма лінія вільна — шлях готовий
  if (segmentFree(free, from, to, r)) return { path: [{ x: from.x, z: from.z }, { x: to.x, z: to.z }], reached: true };

  let [si, sk] = toI(from.x, from.z);
  let [gi, gk] = toI(to.x, to.z);
  // ціль вільна точно, навіть якщо її клітинка (центр округлено) зачіпає перешкоду
  const goalOk = free(to.x, to.z);
  if (isBlocked(gi, gk)) [gi, gk] = nearestFree(isBlocked, gi, gk, nx, nz);
  if (isBlocked(si, sk)) [si, sk] = nearestFree(isBlocked, si, sk, nx, nz);

  const N = nx * nz;
  const g = new Float64Array(N).fill(Infinity), came = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
  const h = (i, k) => { const dx = Math.abs(i - gi), dz = Math.abs(k - gk); return Math.max(dx, dz) + (Math.SQRT2 - 1) * Math.min(dx, dz); };
  const heap = new MinHeap();
  const sId = sk * nx + si, gId = gk * nx + gi;
  g[sId] = 0; heap.push(sId, h(si, sk));
  const D = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
  let found = false;
  while (heap.size) {
    const id = heap.pop();
    if (closed[id]) continue;
    closed[id] = 1;
    if (id === gId) { found = true; break; }
    const i = id % nx, k = (id - i) / nx;
    for (const [di, dk, c] of D) {
      const ni = i + di, nk = k + dk;
      if (isBlocked(ni, nk)) continue;
      if (di && dk && (isBlocked(i + di, k) || isBlocked(i, k + dk))) continue; // не зрізати кути
      const nid = nk * nx + ni, ng = g[id] + c;
      if (ng < g[nid]) { g[nid] = ng; came[nid] = id; heap.push(nid, ng + h(ni, nk)); }
    }
  }
  // шляху немає (замкнено) — пряма: тіло впреться і сим. запише подію stuck, а не «телепортується»
  if (!found) return { path: [{ x: from.x, z: from.z }, { x: to.x, z: to.z }], reached: false };

  const cells = [];
  for (let id = gId; id !== -1; id = came[id]) { const i = id % nx; cells.push(toW(i, (id - i) / nx)); }
  cells.reverse();
  const lastCell = cells[cells.length - 1];
  const tail = goalOk && segmentFree(free, lastCell, to, r) ? [lastCell, { x: to.x, z: to.z }] : [lastCell];
  const reached = tail.length === 2;
  const raw = [{ x: from.x, z: from.z }, ...cells.slice(1, -1), ...tail];
  // натягування нитки
  const out = [raw[0]];
  let a = 0;
  while (a < raw.length - 1) {
    let bIdx = raw.length - 1;
    while (bIdx > a + 1 && !segmentFree(free, raw[a], raw[bIdx], r)) bIdx--;
    out.push(raw[bIdx]); a = bIdx;
  }
  return { path: out, reached };
}

function segmentFree(free, a, b, r) {
  const L = Math.hypot(b.x - a.x, b.z - a.z);
  const n = Math.max(1, Math.ceil(L / (r / 4)));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    if (!free(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)) return false;
  }
  return true;
}

/** Найближча (евклідово) вільна клітинка: кільця ростуть, доки радіус кільця < найкращої відстані. */
function nearestFree(isBlocked, i0, k0, nx, nz) {
  let best = null, bd = Infinity;
  for (let rad = 1; rad < Math.max(nx, nz) && rad * rad < bd; rad++) {
    for (let i = i0 - rad; i <= i0 + rad; i++) for (let k = k0 - rad; k <= k0 + rad; k++) {
      if (Math.max(Math.abs(i - i0), Math.abs(k - k0)) !== rad || isBlocked(i, k)) continue;
      const d = (i - i0) ** 2 + (k - k0) ** 2;
      if (d < bd) { bd = d; best = [i, k]; }
    }
  }
  return best ?? [i0, k0];
}

class MinHeap {
  constructor() { this.ids = []; this.ps = []; }
  get size() { return this.ids.length; }
  push(id, p) {
    const a = this.ids, q = this.ps; let i = a.length; a.push(id); q.push(p);
    while (i > 0) { const pa = (i - 1) >> 1; if (q[pa] <= q[i]) break; [a[i], a[pa]] = [a[pa], a[i]]; [q[i], q[pa]] = [q[pa], q[i]]; i = pa; }
  }
  pop() {
    const a = this.ids, q = this.ps, top = a[0], li = a.pop(), lp = q.pop();
    if (a.length) {
      a[0] = li; q[0] = lp; let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1; let m = i;
        if (l < a.length && q[l] < q[m]) m = l;
        if (r < a.length && q[r] < q[m]) m = r;
        if (m === i) break;
        [a[i], a[m]] = [a[m], a[i]]; [q[i], q[m]] = [q[m], q[i]]; i = m;
      }
    }
    return top;
  }
}
