// engine/engine.js — renderer, toon materials, canvas textures, the ink/hatching/paper post-pass, character card
// No GPU needed: runs on SwiftShader in headless Chromium. Deterministic: all noise is seeded by frame number.
export function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}}
export function createRenderer(THREE,W,H){ const r=new THREE.WebGLRenderer({antialias:false, preserveDrawingBuffer:true});
  r.setPixelRatio(1); r.setSize(W,H); document.body.appendChild(r.domElement);
  r.shadowMap.enabled=true; r.shadowMap.type=THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate=false; return r; }
export function makeCtex(THREE){ return function ctex(w,h,draw,rep=[1,1],srgb=true){ const c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d'); draw(g,w,h);
  const t=new THREE.CanvasTexture(c); if(srgb) t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(rep[0],rep[1]); t.anisotropy=8; return t; }; }
export function makeToon(THREE){ const grad=new THREE.DataTexture(new Uint8Array([70,70,70,255,150,150,150,255,255,255,255,255]),3,1); grad.minFilter=grad.magFilter=THREE.NearestFilter; grad.needsUpdate=true;
  return (color,o={})=>new THREE.MeshToonMaterial({color,gradientMap:grad,...o}); }
// a flat character card: the 2D InkMan canvas on a plane that casts a real shadow and gets ink edges in the post pass
export function makeCard(THREE, man, CARD_W, CARD_H){ const tex=new THREE.CanvasTexture(man.c); tex.colorSpace=THREE.SRGBColorSpace; tex.anisotropy=8; tex.generateMipmaps=true;
  const card=new THREE.Mesh(new THREE.PlaneGeometry(CARD_W,CARD_H), new THREE.MeshBasicMaterial({map:tex,transparent:true,alphaTest:0.04,side:THREE.DoubleSide,fog:false}));
  card.castShadow=true; card.receiveShadow=false;
  card.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:tex,alphaTest:0.5,side:THREE.DoubleSide});
  card.userData.nmat=new THREE.ShaderMaterial({ uniforms:{map:{value:tex}}, side:THREE.DoubleSide,
    vertexShader:'varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform sampler2D map; varying vec2 vUv; void main(){ if(texture2D(map,vUv).a<0.5) discard; gl_FragColor=vec4(0.5,0.5,1.0,1.0);}' });
  card.userData.tex=tex; return card; }
// ink edges (depth+normal), screen-space hatching in shadows, bloom on HDR highlights, distance haze, paper grain, vignette, grade
export function makePost(THREE, renderer, camera, W, H){
  // ---------- post (ink lines, hatching, paper) ----------
  const nRT=new THREE.WebGLRenderTarget(W,H,{depthTexture:new THREE.DepthTexture(W,H),type:THREE.UnsignedByteType});
  const mRT=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,samples:4});
  const normalMat=new THREE.MeshNormalMaterial();
  const postMat=new THREE.ShaderMaterial({ uniforms:{tColor:{value:mRT.texture},tNormal:{value:nRT.texture},tDepth:{value:nRT.depthTexture},res:{value:new THREE.Vector2(W,H)},cn:{value:camera.near},cf:{value:camera.far},fr:{value:0},heat:{value:0},smear:{value:0},mbNear:{value:new THREE.Vector2()},mbFar:{value:new THREE.Vector2()},mbTaps:{value:12},focus:{value:3},aperture:{value:0},ink:{value:new THREE.Color('#211712')},hazeCol:{value:new THREE.Vector3(0.95,0.589,0.5225)},hazeAmt:{value:0.3},moodMul:{value:new THREE.Vector3(1,1,1)},moodAdd:{value:new THREE.Vector3(0,0,0)},fbSepia:{value:0},fbVig:{value:0},fbGrain:{value:0},boil:{value:0},blackPt:{value:0}},
    vertexShader:'varying vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:[
    'uniform sampler2D tColor,tNormal,tDepth; uniform vec2 res; uniform float cn,cf,fr,heat,smear,mbTaps,focus,aperture; uniform vec2 mbNear,mbFar; uniform vec3 ink; uniform vec3 hazeCol,moodMul,moodAdd; uniform float hazeAmt,fbSepia,fbVig,fbGrain,boil,blackPt; varying vec2 vUv;',
    'float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),u.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),u.x),u.y);}',
    'float lin(float d){ float z=d*2.-1.; return 2.*cn*cf/(cf+cn-z*(cf-cn)); }',
    'void main(){ vec2 px=1./res; vec2 g=gl_FragCoord.xy; float bo=floor(fr/2.)*boil;   /* Dec 2026 CLEAN look: boil=0 -> no screen wobble, ink breaks and grain stay still (no flicker/shake); boil=1 = classic */',
    ' vec2 wob=(vec2(vn(g*0.02+bo*1.7),vn(g*0.02+31.+bo*1.3))-0.5)*2.*px*3.2*boil; vec2 uv=vUv+wob;',
    ' vec2 hz=vec2(0.); if(heat>0.){ float d0=lin(texture2D(tDepth,vUv).r); hz=vec2(sin(g.y*0.09+fr*0.55)+0.6*sin(g.y*0.31-fr*0.9+g.x*0.012),0.4*sin(g.x*0.05+fr*0.4))*px*heat*smoothstep(4.,26.,d0); uv+=hz; }',
    ' float dc=lin(texture2D(tDepth,uv).r); vec3 nc=texture2D(tNormal,uv).rgb*2.-1.; float ed=0.,en=0.; float r=2.8;',
    ' for(int i=0;i<8;i++){ float a=float(i)*0.7853982; vec2 o=vec2(cos(a),sin(a))*r*px; float d=lin(texture2D(tDepth,uv+o).r); ed=max(ed,abs(d-dc)/dc); vec3 n=texture2D(tNormal,uv+o).rgb*2.-1.; en=max(en,1.-dot(nc,n)); }',
    ' float far=smoothstep(10.,70.,dc); float edge=max(smoothstep(0.05,0.11,ed),smoothstep(0.3,0.6,en)); edge*=(1.-far*0.85);',
    ' vec3 col=texture2D(tColor,vUv+hz).rgb; float blurPx=0.;',
    // camera motion blur, 180° shutter (book §11.9, А.12): per-pixel screen motion = far motion + (focus motion − far motion)·focus/depth
    ' { float zc=lin(texture2D(tDepth,vUv).r); vec2 mv=mbFar+(mbNear-mbFar)*clamp(focus/max(zc,0.05),0.,2.5); float mpx=length(mv*res);',
    '   if(mpx>2.5){ vec3 acc=vec3(0.); float n=0.; for(int i=0;i<16;i++){ if(float(i)>=mbTaps) break; float u=float(i)/(mbTaps-1.)-0.5; acc+=texture2D(tColor,vUv+hz+mv*u).rgb; n+=1.; } col=acc/n; blurPx=mpx; }',
    // depth of field (book §13.7, А.6): circle of confusion from |1 − focus/depth|; in-focus neighbours do not bleed into the blur
    '   else if(aperture>0.){ float coc=min(aperture*abs(1.-focus/max(zc,0.05))*res.y, res.y*0.009); if(coc>0.6){ vec3 acc=col; float ws=1.;',
    '     for(int i=0;i<16;i++){ float a=float(i)*2.39996; float r=sqrt((float(i)+0.5)/16.)*coc; vec2 o=vec2(cos(a),sin(a))*r*px; float zs=lin(texture2D(tDepth,vUv+o).r);',
    '       float cs=aperture*abs(1.-focus/max(zs,0.05))*res.y; float w=clamp(cs/coc,0.,1.); acc+=texture2D(tColor,vUv+o).rgb*w; ws+=w; } col=acc/ws; blurPx=coc; } } }',
    ' float dd=lin(texture2D(tDepth,vUv).r); float sk0=step(0.9995, texture2D(tDepth,vUv).r); col=mix(col, hazeCol, smoothstep(5.,45.,dd)*hazeAmt*(1.-sk0));',
    ' vec3 bl=vec3(0.); for(int i=0;i<28;i++){ float a=float(i)*2.39996; vec2 o=vec2(cos(a),sin(a))*(3.+float(i)*1.9)*px; vec3 c2=texture2D(tColor,vUv+o).rgb; bl+=max(c2-vec3(1.1),0.)*(1.-float(i)/30.); } col+=bl*0.14*vec3(1.0,0.78,0.5);',
    ' float lum=dot(col,vec3(0.2126,0.7152,0.0722));',
    ' float sky=step(0.9995, texture2D(tDepth,vUv).r);',
    ' float hv=(g.x+g.y)/11.+vn(g*0.025)*0.9; float l1=1.-smoothstep(0.05,0.13,abs(fract(hv)-0.5));',
    ' float hv2=(g.x-g.y)/13.+vn(g*0.03+7.)*0.9; float l2=1.-smoothstep(0.05,0.12,abs(fract(hv2)-0.5));',
    ' float brk=smoothstep(0.25,0.55,vn(g*vec2(0.012,0.03)+bo*0.3));',
    ' float s1=1.-smoothstep(0.07,0.15,lum), s2=1.-smoothstep(0.025,0.055,lum);',
    ' float hatch=(l1*s1+l2*s2*0.9)*brk*(1.-far)*(1.-sky)*0.55;',
    ' vec3 inkL=ink; float bk=1.-clamp(blurPx/7.,0.,0.85); col=mix(col,inkL*0.9+col*0.25,clamp(hatch*bk,0.,1.)); col=mix(col,inkL,edge*0.9*bk);',
    ' col=col/(1.+col*0.2); col=pow(max(col,0.),vec3(1./2.2)); float lg=dot(col,vec3(0.3,0.59,0.11)); col=mix(col, mix(vec3(0.25,0.18,0.32),vec3(1.0,0.93,0.8),lg), 0.22*(1.-sky)*mix(1.,smoothstep(0.04,0.3,lg),step(0.0001,blackPt))); col=clamp((col-blackPt)/(1.-blackPt),0.,8.);',
    ' float paper=vn(g*0.5)*0.5+vn(g*0.12)*0.35+vn(g*vec2(0.02,0.9))*0.15; col*=0.94+0.1*paper;',
    ' vec2 q=vUv-0.5; col*=mix(0.86,1.04,smoothstep(0.9,0.3,length(q*vec2(1.0,0.8))));',
    ' col=mix(col,col*vec3(1.03,0.98,0.95),0.5); col=col*moodMul+moodAdd;',
    ' if(fbSepia>0.001){ float lm=dot(col,vec3(0.299,0.587,0.114)); vec3 sep=vec3(lm*1.12+0.045, lm*0.92+0.015, lm*0.64); col=mix(col,sep,fbSepia); }',
    ' if(fbGrain>0.001){ float gn=(hs(floor(g*0.5)+bo*13.7)-0.5)*0.15*fbGrain; float sc=step(0.996,hs(vec2(floor(g.x*0.3),bo*3.1)))*0.18*fbGrain; col+=gn-sc; }',
    ' if(fbVig>0.001){ float vr=length((vUv-0.5)*vec2(1.18,1.06)); col*=mix(1.0, smoothstep(0.98,0.32,vr), fbVig); }',
    ' gl_FragColor=vec4(col,1.); }'].join('\n'), depthTest:false, depthWrite:false });
  const postScene=new THREE.Scene(); const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),postMat); quad.frustumCulled=false; postScene.add(quad); const postCam=new THREE.Camera();
  let ovScene=null, ovTex=null, ovDraw=null;
  function setOverlay(canvas, drawFn){
    ovTex=new THREE.CanvasTexture(canvas); ovTex.colorSpace=THREE.SRGBColorSpace; ovTex.minFilter=THREE.LinearFilter;
    ovScene=new THREE.Scene(); const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2), new THREE.MeshBasicMaterial({map:ovTex,transparent:true,depthTest:false,depthWrite:false}));
    m.frustumCulled=false; ovScene.add(m); ovDraw=drawFn;
  }
  function render(scene, L0, f){ postMat.uniforms.fr.value=f;
    let hasOv=false; if(ovDraw){ hasOv=!!ovDraw(f); if(hasOv&&ovTex) ovTex.needsUpdate=true; }
    const saved=L0.map(m=>m.material); L0.forEach(m=>m.material=m.userData.nmat||normalMat);
    camera.layers.set(0); renderer.setRenderTarget(nRT); renderer.setClearColor(new THREE.Color(0.5,0.5,1.0),1); renderer.clear(); renderer.render(scene,camera);
    L0.forEach((m,i)=>m.material=saved[i]);
    camera.layers.enableAll(); renderer.shadowMap.needsUpdate=true; renderer.setRenderTarget(mRT); renderer.setClearColor(0x000000,1); renderer.clear(); renderer.render(scene,camera);
    renderer.setRenderTarget(null); renderer.render(postScene,postCam);
    if(hasOv&&ovScene){ renderer.autoClear=false; renderer.render(ovScene,postCam); renderer.autoClear=true; } }
  return { mat:postMat, render, setOverlay };
}
// load a character spec named in the page URL (?spec=specs/foo.json); defaults to the hero
export async function loadSpecFromURL(){ const q=new URLSearchParams(location.search); const s=q.get('spec'); if(!s) return {}; const r=await fetch('/'+s); return await r.json(); }
