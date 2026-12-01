// Жива камера (STYLE §5.6, редакція 6) — готовий блок для scene.js.
// Ідея: послідовні плани в одному місці й настрої = один ДУБЛЬ. Між ними камера не ріже,
// а за GLIDE кадрів переїжджає з кінцевої точки попереднього плану в точку наступного
// (дуга трохи вгору, щоб не пройти крізь меблі; фокус і FOV перетікають; поворот — slerp).
// Склейка лишається тільки там, де стрибає місце або час (TAKE_CUTS).
// Вимагає з scene.js: SHOTS, setupShot(id, n, t), camera, bokeh, composer, smooth, lerp.
// Перевірено в «Ще 5 хвилин» (out/glide/test_live_camera.mp4): 17 с — 0 склейок, 11 планів-бітів.

const TAKE_CUTS = new Set([/* id планів, з яких починається новий дубль: нове місце або час */]);
const GLIDE = 20; // ≈0.67 с на переїзд; далі — власний повільний рух плану
function camPose() { return { p: camera.position.clone(), q: camera.quaternion.clone(), fov: camera.fov, f: bokeh.uniforms.focus.value, a: bokeh.uniforms.aperture.value }; }
function handheld(n) { // дихання «з рук»: тримання кадру ніколи не мертве (але не тряска, §7)
  camera.position.x += 0.012 * Math.sin(n * 0.031) + 0.005 * Math.sin(n * 0.083 + 1.3);
  camera.position.y += 0.008 * Math.sin(n * 0.027 + 0.7) + 0.004 * Math.sin(n * 0.071);
}
function renderShot(s, n) {
  const i = SHOTS.indexOf(s), d = n - s.f0, len = s.f1 - s.f0 + 1, g = Math.min(GLIDE, Math.round(len * 0.6));
  let from = null;
  if (i > 0 && !TAKE_CUTS.has(s.id) && d < g) { const pr = SHOTS[i - 1]; setupShot(pr.id, pr.f1, 1); from = camPose(); }
  setupShot(s.id, n, d / (s.f1 - s.f0));
  if (from) {
    const to = camPose(), k = smooth((d + 1) / g), k2 = k * k * (3 - 2 * k);
    const lift = Math.min(0.5, from.p.distanceTo(to.p) * 0.22) * Math.sin(Math.PI * k2); // дуга вгору: камера не опускається нижче очей
    camera.position.lerpVectors(from.p, to.p, k2); camera.position.y += lift;
    camera.quaternion.slerpQuaternions(from.q, to.q, k2); camera.fov = lerp(from.fov, to.fov, k2); camera.updateProjectionMatrix();
    bokeh.uniforms.focus.value = lerp(from.f, to.f, k2); bokeh.uniforms.aperture.value = lerp(from.a, to.a, k2) * (1 - 0.6 * Math.sin(Math.PI * k2));
  }
  handheld(n);
  composer.render();
}
