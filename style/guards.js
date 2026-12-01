// Автоматичні сторожі кадру (STYLE §14.3, редакція 7). Вставляються в scene.js.
// Під час рендеру пишуть у консоль рядки `GUARD <тип> f=<кадр> ...`.
// render.js показує консоль сторінки в лозі (out/render*.log), тож після рендеру:
//   grep -c GUARD out/render*.log   → має бути 0 (інакше — виправити план і перерендерити ці кадри).
// Сторожа не залежать від сцени: потрібні тільки camera, W, H і список того, що перевіряти.

const _v = new THREE.Vector3();
function toScreen(p) { _v.copy(p).project(camera); return { x: (_v.x + 1) / 2, y: (1 - _v.y) / 2, z: _v.z }; }

// 1. Субтитр не лягає на обличчя (STYLE §8). Смуга субтитрів — 0.62–0.78 висоти кадру, центр ±0.32 ширини.
//    heads: [{ name, pos: () => Vector3 (світова точка центру обличчя), r: радіус голови у світових одиницях }]
const SUB_BAND = { y0: 0.62, y1: 0.78, x0: 0.18, x1: 0.82 };
function guardFaces(n, heads, hasSub) {
  if (!hasSub) return;
  for (const h of heads) {
    const c = toScreen(h.pos()); if (c.z > 1 || c.x < 0 || c.x > 1) continue;
    const edge = toScreen(h.pos().clone().add(new THREE.Vector3(0, h.r, 0))), rr = Math.abs(c.y - edge.y); // радіус голови на екрані
    if (c.y + rr * 0.6 > SUB_BAND.y0 && c.y - rr * 0.6 < SUB_BAND.y1 && c.x > SUB_BAND.x0 && c.x < SUB_BAND.x1)
      console.warn(`GUARD face-under-sub f=${n} ${h.name} y=${c.y.toFixed(2)}`);
  }
}

// 2. Читабельний текст повністю в кадрі (безпечна зона 5 %), поки він у кадрі (STYLE §14.3).
//    boards: [{ name, corners: () => [Vector3 ×4] }] — кути таблички / вивіски / наклейки у світі.
function guardBoards(n, boards) {
  for (const b of boards) {
    const cs = b.corners().map(toScreen); if (cs.every(c => c.z > 1)) continue;
    const inside = cs.filter(c => c.x > 0 && c.x < 1 && c.y > 0 && c.y < 1).length;
    if (inside > 0 && cs.some(c => c.x < 0.05 || c.x > 0.95 || c.y < 0.04 || c.y > 0.96))
      console.warn(`GUARD board-cut f=${n} ${b.name}`);
  }
}

// 3. Текст на текстурі ніколи не вилазить за край таблички: кегль підбирається під ширину (STYLE §14.3).
function fitText(g, text, maxW, weight = 900, size = 120, family = 'Inter') {
  do { g.font = `${weight} ${size}px ${family}`; size -= 2; } while (g.measureText(text).width > maxW && size > 8);
  if (g.measureText(text).width > maxW) console.warn(`GUARD text-overflow "${text}"`);
  return size + 2;
}

// 4. Голова забарвлена локацією (STYLE §2.5): міряємо реальний колір обличчя у готовому кадрі.
//    ctx — 2D-контекст вихідного полотна ПІСЛЯ drawImage(рендер), mood: 'night' | 'warm' | 'day'.
//    Ніч: L* ≤ 70 і хрома ≥ 8 (не нейтрально-сіре); теплий інтер'єр: b* ≥ +8.
function lab(r, g, b) {
  const f = c => { c /= 255; return c > 0.04045 ? Math.pow((c + 0.055) / 1.055, 2.4) : c / 12.92; };
  const R = f(r), G = f(g), B = f(b);
  const X = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.9505, Y = 0.2126 * R + 0.7152 * G + 0.0722 * B, Z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.089;
  const h = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  return [116 * h(Y) - 16, 500 * (h(X) - h(Y)), 200 * (h(Y) - h(Z))];
}
// р8: міряємо ШКІРУ, а не центр голови. У «Серці» центр обличчя переляканого Тарасика влучав у білок ока
// (b* = −1 при реальній шкірі b* = +17) → 12 хибних тривог. Тепер: 8 точок на кільці 0.45 r навколо центру
// (щоки, підборіддя, лоб), відкидаємо білки/відблиски (L* > 92) і контури/волосся (L* < 30), беремо медіану.
function guardHeadTone(n, heads, mood, ctx, W, H) {
  for (const hd of heads) {
    const c = toScreen(hd.pos()); if (c.z > 1 || c.x < 0.05 || c.x > 0.95 || c.y < 0.05 || c.y > 0.95) continue;
    const e = toScreen(hd.pos().clone().add(new THREE.Vector3(0, hd.r, 0))), rr = Math.abs(c.y - e.y) * H;
    const samples = [];
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4, x = Math.round(c.x * W + Math.cos(a) * rr * 0.45), y = Math.round(c.y * H + Math.sin(a) * rr * 0.45);
      const px = ctx.getImageData(x - 1, y - 1, 3, 3).data; let r = 0, g = 0, b = 0;
      for (let i = 0; i < px.length; i += 4) { r += px[i]; g += px[i + 1]; b += px[i + 2]; }
      const s = lab(r / 9, g / 9, b / 9); if (s[0] >= 30 && s[0] <= 92) samples.push(s);
    }
    if (samples.length < 3) continue; // обличчя закрите — нема чого міряти
    const med = i => samples.map(s => s[i]).sort((p, q) => p - q)[samples.length >> 1];
    const L = med(0), A = med(1), B = med(2), chroma = Math.hypot(A, B);
    if (mood === 'night' && (L > 70 || chroma < 8)) console.warn(`GUARD head-neutral f=${n} ${hd.name} L=${L.toFixed(0)} C=${chroma.toFixed(0)}`);
    if (mood === 'warm' && B < 8) console.warn(`GUARD head-cold f=${n} ${hd.name} b=${B.toFixed(0)}`);
  }
}

// 5. [р8] Камера не завмирає всередині дубля (STYLE §5.6). «Серце» 24.7 с: переїзд 0.25 м за 3 с → 40 кадрів «стоїть» (FAIL).
//    Викликати щокадру після встановлення камери. Поріг — як у check_style: 36 кадрів поспіль без помітного руху.
let _camPrev = null, _camStill = 0;
function guardCamMove(n, isCut) {
  const p = camera.position.clone(), q = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  if (_camPrev && !isCut) {
    const dp = p.distanceTo(_camPrev.p), da = q.angleTo(_camPrev.q);
    _camStill = (dp < 0.0015 && da < 0.0006) ? _camStill + 1 : 0;   // < 1.5 мм і < 0.035° за кадр — око не бачить руху
    if (_camStill === 36) console.warn(`GUARD cam-still f=${n} (36 кадрів без руху — збільшити переїзд дубля)`);
  } else _camStill = 0;
  _camPrev = { p, q };
}

// 6. [р8] Кого називає оповідач — той у кадрі (STYLE §12.2). «Серце»: «Мама» 6.0 с — порожній дверний отвір; «Серце» 33.0 с — серця нема,
//    камера на неоновій вивісці; 31.5 с — серце наполовину за краєм. named: [{ head, f0, f1 }] — інтервал кадрів, коли ім'я звучить (±10 кадрів).
function guardNamed(n, named) {
  for (const k of named) {
    if (n < k.f0 || n > k.f1) continue;
    const c = toScreen(k.head.pos());
    if (c.z > 1 || c.x < 0.12 || c.x > 0.88 || c.y < 0.08 || c.y > 0.62) console.warn(`GUARD named-offscreen f=${n} ${k.head.name} (${c.x.toFixed(2)},${c.y.toFixed(2)})`);
  }
}

// 7. [р9] Камера не входить у геометрію (STYLE §5.7). «Люся і Василь»: камера в стелі, тополі, пасажирі, печі;
//    у фільм потрапила крона тополі на весь кадр (11–12 с). solids: [{ name, box: THREE.Box3 }] — бокси твердих предметів
//    у світових координатах (стеля, сидіння, картки людей, крони). Зазор 0.15 м.
function guardCamClear(n, solids, margin = 0.15) {
  const p = camera.position;
  for (const s of solids) {
    const b = typeof s.box === 'function' ? s.box() : s.box;
    if (b.distanceToPoint(p) < margin) console.warn(`GUARD cam-inside f=${n} ${s.name} (${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)})`);
  }
}

// 8. [р10] Вираз не «перемикається» між кадрами (STYLE §2.6 р10, вимога автора): зміна — тільки під закритим кліпанням.
//    Реалізація з доріжками відіграшу — style/acting.js (guardExprPop, acting-jitter).
// 9. [р10] Фізичний контакт (STYLE §2.5 р10, вимога автора): сидячий сидить НА сидінні (промінь униз від тазу влучає
//    в подушку), має стегна й гомілки; стоячий — стопами на підлозі (|y| ≤ 2 см). Реалізація — guardSeat у style/acting.js.
