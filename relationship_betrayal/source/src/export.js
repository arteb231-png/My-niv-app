// Експорт сцени й покадрового стану для рендеру в Blender (glb + JSON).
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function init(B) {
  const { THREE, scene, camera } = B;
  let objs = [], mats = [], texs = [], sprites = [], points = [], lights = [], base = null;
  const r4 = (x) => Math.round(x * 1e4) / 1e4;
  const vis = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const isTr = (o) => !(o.isSprite || o.isPoints || o.isLight || o === B.S.sky.dome || (o.type === 'Object3D' && !o.children.length));

  function prep() {
    scene.updateMatrixWorld(true);
    // InstancedMesh → звичайний меш (статичні)
    const inst = []; scene.traverse((o) => o.isInstancedMesh && inst.push(o));
    for (const o of inst) {
      const gs = [], M = new THREE.Matrix4();
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); const g = o.geometry.clone(); g.applyMatrix4(M); gs.push(g); }
      const m = new THREE.Mesh(mergeGeometries(gs), o.material); m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale);
      m.visible = o.visible; m.castShadow = o.castShadow; o.parent.add(m); o.parent.remove(o);
    }
    scene.traverse((o) => objs.push(o));
    objs.forEach((o, i) => { o.userData.orig = o.name; o.name = 'o' + i; o.userData.bi = i; });
    const mset = new Map(), tset = new Map();
    const addT = (t) => { if (t && !tset.has(t)) tset.set(t, tset.size); };
    for (const o of objs) if (o.material) for (const m of [].concat(o.material)) if (!mset.has(m)) {
      mset.set(m, mset.size);
      let f = ''; if (m.side === THREE.BackSide) f += '_BS'; if (m.isMeshBasicMaterial) f += '_BASIC'; if (m.blending === THREE.AdditiveBlending) f += '_ADD';
      if (m.side === THREE.DoubleSide) f += '_DS';
      m.name = 'm' + mset.get(m) + f; addT(m.map); addT(m.emissiveMap);
    }
    mats = [...mset.keys()]; texs = [...tset.keys()];
    texs.forEach((t, i) => (t.userData.bv = t.version));
    const meta = { objs: [], mats: [], sprites: [], points: [], lights: [], texSlots: [] };
    objs.forEach((o, i) => meta.objs.push({ n: o.name, orig: o.userData.orig, type: o.type, parent: o.parent ? o.parent.name : null, tr: isTr(o) }));
    mats.forEach((m, j) => meta.mats.push({ n: m.name, type: m.type, map: texs.indexOf(m.map), emap: texs.indexOf(m.emissiveMap), alphaTest: m.alphaTest, transparent: m.transparent, side: m.side,
      rep: m.map ? [m.map.repeat.x, m.map.repeat.y, m.map.offset.x, m.map.offset.y, m.map.wrapS === THREE.RepeatWrapping ? 1 : 0] : null, toneMapped: m.toneMapped, fog: m.fog }));
    const sprTex = new Map();
    for (const o of objs) {
      if (o.isSprite) { const t = o.material.map; if (!sprTex.has(t)) sprTex.set(t, sprTex.size); sprites.push(o);
        meta.sprites.push({ n: o.name, tex: sprTex.get(t), add: o.material.blending === THREE.AdditiveBlending, fog: o.material.fog }); }
      if (o.isPoints) { points.push(o); const g = o.geometry, m = o.material; if (m.map && !sprTex.has(m.map)) sprTex.set(m.map, sprTex.size);
        meta.points.push({ n: o.name, parent: o.parent.name, size: m.size, att: m.sizeAttenuation, color: m.color.toArray(), opacity: m.opacity, add: m.blending === THREE.AdditiveBlending,
          vc: !!m.vertexColors, tex: m.map ? sprTex.get(m.map) : -1, pos: Array.from(g.attributes.position.array, r4), fog: m.fog }); }
      if (o.isLight) { lights.push(o); meta.lights.push({ n: o.name, type: o.type, shadow: o.castShadow, decay: o.decay, distance: o.distance }); }
    }
    meta.spriteTex = [...sprTex.keys()].map((t) => imgURL(t));
    meta.snowSeed = B.snowSeed; if (B.dust) meta.dust = B.dust; if (B.ash) meta.ash = B.ash; meta.ink = '#2a1d17';
    base = snap(true);
    meta.basevis = base.tr.map((x, k) => [x[0], base.vv[k]]); meta.basems = base.ms;
    return meta;
  }
  function imgURL(t) { const im = t.image; if (im.toDataURL) return im.toDataURL('image/png'); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); return c.toDataURL('image/png'); }

  async function glb() {
    const keep = objs.map((o) => o.visible);
    objs.forEach((o) => (o.visible = isTr(o)));
    // без тіней/лінійних костюмів: експортер хоче звичайні матеріали
    const res = await new GLTFExporter().parseAsync(scene, { binary: true, onlyVisible: true, maxTextureSize: 2048 });
    objs.forEach((o, i) => (o.visible = keep[i]));
    const u8 = new Uint8Array(res); let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return btoa(s);
  }

  const P = new THREE.Vector3(), Qt = new THREE.Quaternion(), Sc = new THREE.Vector3();
  function snap(full) {
    scene.updateMatrixWorld(true);
    const tr = [], vv = [];
    objs.forEach((o, i) => { if (!isTr(o)) return; o.matrix.decompose(P, Qt, Sc);
      tr.push([i, r4(P.x), r4(P.y), r4(P.z), r4(Qt.w), r4(Qt.x), r4(Qt.y), r4(Qt.z), r4(Sc.x), r4(Sc.y), r4(Sc.z)]); vv.push(vis(o) ? 1 : 0); });
    const ms = mats.map((m) => [m.color ? m.color.toArray().map(r4) : null, m.emissive ? m.emissive.toArray().map(r4) : null, r4(m.emissiveIntensity ?? 0), r4(m.opacity), m.visible ? 1 : 0]);
    return { tr, vv, ms };
  }

  function frame(t, id) {
    B.update(t, id);
    const s = snap(), out = { t, id, tr: [], vv: [], ms: [], tex: [] };
    s.tr.forEach((a, k) => { const b = base.tr[k]; for (let j = 1; j < 11; j++) if (Math.abs(a[j] - b[j]) > 2e-4) { out.tr.push(a); break; } });
    s.vv.forEach((v, k) => { if (v !== base.vv[k]) out.vv.push([base.tr[k][0], v]); });
    s.ms.forEach((a, j) => { if (JSON.stringify(a) !== JSON.stringify(base.ms[j])) out.ms.push([j, a]); });
    texs.forEach((x, k) => { if (x.version !== x.userData.bv) { x.userData.bv = x.version; out.tex.push([k, imgURL(x)]); } });
    camera.updateMatrixWorld(true); camera.matrixWorld.decompose(P, Qt, Sc);
    out.cam = { p: P.toArray().map(r4), q: [Qt.w, Qt.x, Qt.y, Qt.z].map(r4), fov: camera.fov, near: camera.near, far: camera.far, focus: B.dofMat.uniforms.focus.value, ap: B.dofMat.uniforms.ap.value };
    out.lights = lights.map((l) => { l.matrixWorld.decompose(P, Qt, Sc); const o = { v: vis(l) ? 1 : 0, p: P.toArray().map(r4), c: l.color.toArray().map(r4), i: r4(l.intensity) };
      if (l.isHemisphereLight) o.g = l.groundColor.toArray().map(r4);
      if (l.isDirectionalLight) o.d = l.target.getWorldPosition(new THREE.Vector3()).sub(P).normalize().toArray().map(r4);
      return o; });
    out.env = { exp: B.renderer.toneMappingExposure, day: B.S.sky.mat.uniforms.day.value, stars: B.S.sky.stars.material.opacity, fog: scene.fog ? [scene.fog.color.toArray(), scene.fog.density] : null,
      warm: B.grade.uniforms.warm.value, flash: B.grade.uniforms.flash.value, snow: [B.snow.visible ? 1 : 0, ...camera.position.toArray().map(r4)] };
    // камера-позиція для снігу береться до «тремтіння руки»? — updSnow отримує camera.position тієї ж миті
    out.spr = sprites.map((o, k) => { if (!vis(o)) return null; o.matrixWorld.decompose(P, Qt, Sc);
      return [k, P.toArray().map(r4), r4(Sc.x), r4(Sc.y), r4(o.material.rotation), r4(o.material.opacity), o.material.color.toArray().map(r4)]; }).filter(Boolean);
    out.pts = points.map((o) => { if (!vis(o)) return null; const r = { n: o.name, op: r4(o.material.opacity) };
      if (o.material.vertexColors) r.col = Array.from(o.geometry.attributes.color.array, (x) => Math.round(x * 1000) / 1000);
      return r; }).filter(Boolean);
    return out;
  }
  window.bx = { prep, glb, frame, layers: B.layers, NF: B.NF, FPS: B.FPS };
}
