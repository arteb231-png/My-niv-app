// Toon/texture helpers, character card, ink + hatching + paper post-pass.
import * as THREE from 'three';
import { CARD_M, CARD_PX, PPM, GROUND_PX, drawCharacter } from '../rig/rig.js';
export { THREE };

let gradMap;
export function grad() {
  if (gradMap) return gradMap;
  gradMap = new THREE.DataTexture(new Uint8Array([92, 92, 92, 255, 178, 178, 178, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
  gradMap.minFilter = gradMap.magFilter = THREE.NearestFilter; gradMap.needsUpdate = true; return gradMap;
}
const cache = {};
export function toon(color, extra = {}) { const k = color + JSON.stringify(extra); return cache[k] || (cache[k] = new THREE.MeshToonMaterial({ color, gradientMap: grad(), ...extra })); }
export function toonTex(tex) { return new THREE.MeshToonMaterial({ map: tex, gradientMap: grad() }); }
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// ---------- character card ----------
// a flat transparent card that casts a real shadow + a soft contact shadow under the feet
export class CharacterCard {
  constructor(scene, spec) {
    this.spec = spec;
    this.canvas = document.createElement('canvas'); this.canvas.width = this.canvas.height = CARD_PX;
    this.ctx = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    const geo = new THREE.PlaneGeometry(CARD_M, CARD_M); geo.translate(0, CARD_M / 2 - (CARD_PX - GROUND_PX) / PPM, 0);
    this.mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, alphaTest: 0.08, side: THREE.DoubleSide }));
    this.mesh.castShadow = true; this.mesh.renderOrder = 2; this.mesh.userData.card = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.tex, alphaTest: 0.5 });
    const nm = new THREE.MeshBasicMaterial({ color: 0x8080ff, map: this.tex, alphaTest: 0.5, side: THREE.DoubleSide });
    nm.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb = vec3(0.5,0.5,1.0);'); };
    this.mesh.userData.normalMat = nm;
    scene.add(this.mesh);
    const cs = canvasTex(128, 128, g => { const r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, 'rgba(40,25,15,0.62)'); r.addColorStop(1, 'rgba(40,25,15,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
    this.contact = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.45), new THREE.MeshBasicMaterial({ map: cs, transparent: true, depthWrite: false }));
    this.contact.rotation.x = -Math.PI / 2; this.contact.renderOrder = 1; this.contact.userData.noNormal = true; scene.add(this.contact);
    this.show(false);
  }
  show(v) { this.mesh.visible = v; this.contact.visible = v; }
  // st: actor state {x,z,F,p,...}; draws the character then extra card FX
  draw(st, f, yaw, extra) {
    this.show(true);
    this.mesh.position.set(st.x, st.yw || 0, st.z); this.mesh.rotation.y = yaw;
    const s = this.spec.scale || 1; this.contact.position.set(st.x, 0.012, st.z); this.contact.scale.setScalar(s * (1 - Math.min(0.6, (st.yw || 0) + (st.p.y || 0) * 1.5)));
    this.ctx.clearRect(0, 0, CARD_PX, CARD_PX);
    const sk = drawCharacter(this.ctx, { ...this.spec, ...(st.specOver || {}) }, st.p, { facing: st.F, f, ...st.opts });
    if (extra) extra(this.ctx, sk);
    this.tex.needsUpdate = true;
    return sk;
  }
}

// ---------- post ----------
export const POST_FRAG = /* glsl */`
uniform sampler2D tColor, tDepth, tNormal; uniform vec2 res; uniform float near, far, seed, fogNear, fogFar;
varying vec2 vUv;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.03; a*=.5; } return v; }
float lin(vec2 uv){ float z = texture2D(tDepth, uv).x; return (near*far)/(far - z*(far-near)); }
void main(){
  vec2 px = 1./res;
  vec2 wob = (vec2(noise(vUv*res/38. + seed), noise(vUv*res/38. + seed + 17.)) - .5) * 2.4 * px;
  vec2 uv = vUv + wob;
  vec3 col = texture2D(tColor, vUv).rgb;
  float d = lin(uv), o = 1.7;
  float lap = abs(lin(uv - vec2(o,0.)*px) + lin(uv + vec2(o,0.)*px) + lin(uv + vec2(0.,o)*px) + lin(uv - vec2(0.,o)*px) - 4.*d) / max(d, 0.5);
  float edge = smoothstep(0.016, 0.045, lap);
  vec3 nl = texture2D(tNormal, uv - vec2(o,0.)*px).xyz*2.-1., nr = texture2D(tNormal, uv + vec2(o,0.)*px).xyz*2.-1.;
  vec3 nu = texture2D(tNormal, uv + vec2(0.,o)*px).xyz*2.-1., nd = texture2D(tNormal, uv - vec2(0.,o)*px).xyz*2.-1.;
  edge = max(edge, smoothstep(0.18, 0.5, (1.-dot(nl,nr)) + (1.-dot(nu,nd))));
  float fogF = smoothstep(fogNear, fogFar, d);
  edge *= (1. - fogF*0.92) * (0.75 + 0.35*noise(vUv*res/6. + seed*3.));
  float lum = dot(col, vec3(.299,.587,.114)); vec2 sp = vUv*res;
  float h1 = smoothstep(.55, .25, lum) * step(.5, fract((sp.x + sp.y)/9.));
  float h2 = smoothstep(.36, .16, lum) * step(.5, fract((sp.x - sp.y)/9.));
  float hatch = max(h1, h2) * (1.-fogF) * (0.35 + 0.4*noise(sp/22.));
  col = mix(col, col*0.55, hatch*0.55);
  col = mix(col, vec3(.11,.085,.065), clamp(edge,0.,1.));
  col *= 0.93 + 0.09*fbm(vUv*res/3.2) + 0.03*noise(vec2(vUv.x*res.x/1.4, vUv.y*res.y/60.));
  col = mix(col, col*vec3(1.03,0.99,0.92), 0.5);
  vec2 q = vUv - .5; col *= 1. - dot(q*vec2(1.2,0.8), q*vec2(1.2,0.8))*0.55;
  gl_FragColor = vec4(col, 1.);
  #include <colorspace_fragment>
}`;

export class InkPost {
  constructor(renderer, W, H) {
    this.r = renderer;
    const dt = new THREE.DepthTexture(W, H); dt.type = THREE.UnsignedIntType;
    this.rtC = new THREE.WebGLRenderTarget(W, H, { depthTexture: dt }); this.rtC.texture.colorSpace = THREE.SRGBColorSpace;
    this.rtN = new THREE.WebGLRenderTarget(W, H);
    this.nmat = new THREE.MeshNormalMaterial();
    this.mat = new THREE.ShaderMaterial({
      uniforms: { tColor: { value: this.rtC.texture }, tDepth: { value: dt }, tNormal: { value: this.rtN.texture }, res: { value: new THREE.Vector2(W, H) }, near: { value: 0.1 }, far: { value: 600 }, seed: { value: 0 }, fogNear: { value: 30 }, fogFar: { value: 150 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: POST_FRAG,
    });
    this.scene = new THREE.Scene(); this.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat));
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  render(scene, camera, f) {
    const u = this.mat.uniforms; u.seed.value = Math.floor(f / 3) * 1.37; u.near.value = camera.near; u.far.value = camera.far;
    u.fogNear.value = scene.fog.near; u.fogFar.value = scene.fog.far;
    this.r.setRenderTarget(this.rtC); this.r.render(scene, camera);
    const saved = [];
    scene.traverse(o => {
      if (!o.isMesh) return; saved.push([o, o.material, o.visible]);
      if (o.userData.noNormal) o.visible = false;
      else if (o.userData.normalMat) o.material = o.userData.normalMat;
      else if (o.material.transparent) o.visible = false;
      else o.material = this.nmat;
    });
    const fog = scene.fog; scene.fog = null;
    this.r.setRenderTarget(this.rtN); this.r.setClearColor(0x8080ff); this.r.clear(); this.r.render(scene, camera);
    scene.fog = fog; for (const [o, m, v] of saved) { o.material = m; o.visible = v; }
    this.r.setRenderTarget(null); this.r.render(this.scene, this.cam);
  }
}
