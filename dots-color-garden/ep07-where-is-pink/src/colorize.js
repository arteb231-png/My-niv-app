// Grey ↔ colour for paper art: the uncoloured state is graphite on cream; colour comes back as a wipe.
//   mode 'fill'  : the card fills with colour from its bottom edge up to uCol (0..1), like a cup filling
//   mode 'radial': colour spreads in UV space from uC, radius uR (aspect = width/height of the sheet)
import * as THREE from 'three';

const GREY = `
  float gL = dot(diffuseColor.rgb, vec3(.299, .587, .114));
  vec3 gG = mix(vec3(pow(gL, 1.15)) * vec3(.97, .955, .93), vec3(.74, .70, .63), .16);
`;
export function colorize(mat, mode = 'fill', o = {}) {
  const U = { uCol: { value: o.col ?? 0 }, uC: { value: new THREE.Vector2(...(o.c || [.5, 0])) }, uR: { value: 0 }, uAsp: { value: o.asp ?? 1 } };
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => {
    if (prev) prev(s, r);
    Object.assign(s.uniforms, U);
    s.fragmentShader = 'uniform float uCol, uR, uAsp; uniform vec2 uC;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      ${GREY}
      ${mode === 'fill'
        ? 'float k = smoothstep(vMapUv.y - .035, vMapUv.y + .035, uCol * 1.08 - .04);'
        : 'vec2 dd = (vMapUv - uC) * vec2(uAsp, 1.); float k = 1. - smoothstep(uR - .06, uR, length(dd));'}
      diffuseColor.rgb = mix(gG, diffuseColor.rgb, k);`);
  };
  mat.customProgramCacheKey = () => 'grey-' + mode + (prev ? '-b' : '');
  mat.needsUpdate = true;
  return U;
}
// Every front material in a cut-out group (cutMesh) gets its own copy with a 'fill' wipe; returns the uniforms
export function colorizeGroup(g, col = 0) {
  const f = g.userData.front || g.children.find(c => c.userData && c.userData.front)?.userData.front;
  const meshes = []; g.traverse(o => { if (o.isMesh && o.material && o.material.map && o.material.side === THREE.FrontSide) meshes.push(o); });
  const all = [];
  for (const m of meshes) { m.material = m.material.clone(); all.push(colorize(m.material, 'fill', { col })); }
  return { set(v) { for (const u of all) u.uCol.value = v; }, get v() { return all[0]?.uCol.value ?? 0; } };
}
