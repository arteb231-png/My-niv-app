// engine/atmosphere.js — TIME OF DAY, SKY, PRACTICAL LAMPS, SUNBEAMS + DUST MOTES, WEATHER. Used by engine/world.js.
// Everything is deterministic from the frame number (update(f,fps)); particles live on layer 1 (colour pass only, no ink edges).
import * as THREE from 'three';
export const TIME_NAMES=['morning','day','sunset','evening','night'];
export const WEATHER_NAMES=['clear','rain','snow','fog','leaves'];
// sky: horizon / mid / zenith colours; sun: direction (exterior; interiors use their own default), colour, intensity; hemi: sky, ground, I;
// fog: haze colour; post: haze colour + amount, mood multiply/add (applied after the ink, so lines stay readable); lamps: practical light 0..1
export const TIME={
  morning:{sky:[[1.0,0.86,0.72],[0.74,0.84,0.95],[0.48,0.67,0.92]],sunDir:[-0.85,0.34,0.45],sunCol:'#ffe1bb',sunI:2.9,hemi:['#d2e2ff','#8a7a5a',1.8],fog:'#efe3d2',haze:[1.0,0.86,0.76],hazeAmt:0.34,mul:[1.02,1.0,0.96],add:[0,0,0],lamps:0,beams:0.34,beamCol:'#ffe7c2',stars:0,moon:0,clouds:[1,0.95,0.9]},
  day:    {sky:[[0.98,0.87,0.70],[0.58,0.77,0.95],[0.34,0.56,0.88]],sunDir:null,sunCol:'#ffd49a',sunI:3.3,hemi:['#bcd7ff','#7d7048',1.9],fog:null,haze:[0.95,0.589,0.5225],hazeAmt:0.3,mul:[1,1,1],add:[0,0,0],lamps:0,beams:0.22,beamCol:'#fff1d0',stars:0,moon:0,clouds:[1,0.97,0.9]},
  sunset: {sky:[[1.0,0.56,0.32],[0.93,0.55,0.52],[0.33,0.34,0.62]],sunDir:[0.82,0.18,0.42],sunCol:'#ff9a58',sunI:3.0,hemi:['#ffb38a','#6a4a40',1.5],fog:'#f0b48c',haze:[1.0,0.56,0.42],hazeAmt:0.42,mul:[1.05,0.94,0.86],add:[0,0,0],lamps:0.35,beams:0.42,beamCol:'#ffb070',stars:0,moon:0,clouds:[1.0,0.7,0.55]},
  evening:{sky:[[0.96,0.6,0.46],[0.45,0.45,0.70],[0.12,0.15,0.36]],sunDir:[0.62,0.12,0.5],sunCol:'#a7b8ff',sunI:1.3,hemi:['#8090c8','#3e3a48',1.6],fog:'#58628c',haze:[0.45,0.5,0.76],hazeAmt:0.36,mul:[0.84,0.85,1.0],add:[0.01,0.01,0.03],lamps:0.85,beams:0.1,beamCol:'#c0ccff',stars:0.3,moon:0.5,clouds:[0.7,0.62,0.75]},
  night:  {sky:[[0.13,0.17,0.31],[0.06,0.08,0.19],[0.02,0.03,0.09]],sunDir:[-0.4,0.62,0.5],sunCol:'#a9c0ff',sunI:1.05,hemi:['#5c6c9c','#2a2a36',1.45],fog:'#1f2642',haze:[0.16,0.21,0.4],hazeAmt:0.42,mul:[0.66,0.72,0.96],add:[0.0,0.0,0.025],lamps:1,beams:0.07,beamCol:'#aebfff',stars:1,moon:1,clouds:[0.32,0.36,0.5]}};
const V3=a=>new THREE.Vector3(a[0],a[1],a[2]);
export function makeSkyMaterial(){ return new THREE.ShaderMaterial({ side:THREE.BackSide, depthWrite:false, fog:false,
  uniforms:{c0:{value:V3([0.98,0.87,0.70])},c1:{value:V3([0.58,0.77,0.95])},c2:{value:V3([0.34,0.56,0.88])},cl:{value:V3([1,0.97,0.9])},sunD:{value:new THREE.Vector3(-0.6,0.5,0.6)},sunC:{value:V3([1,0.9,0.7])},stars:{value:0},moon:{value:0},t:{value:0},cover:{value:1},overcast:{value:0}},
  vertexShader:'varying vec3 vD; void main(){ vD=normalize(position); vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=p.xyww; }',
  fragmentShader:['uniform vec3 c0,c1,c2,cl,sunD,sunC; uniform float stars,moon,t,cover,overcast; varying vec3 vD;',
   'float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),u.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),u.x),u.y);}',
   'void main(){ vec3 d=normalize(vD); float h=d.y; vec3 c=mix(c0,c1,smoothstep(0.0,0.3,h)); c=mix(c,c2,smoothstep(0.3,0.85,h));',
   ' float sd=max(dot(d,normalize(sunD)),0.); c+=sunC*(1.-overcast*0.92)*(pow(sd,8.)*0.25+smoothstep(0.9985,0.9993,sd)*(0.8+moon*0.4));',
   ' float az=atan(d.x,-d.z)+t*0.004; float cl0=vn(vec2(az*4.,h*12.))*0.6+vn(vec2(az*11.,h*36.))*0.4; float band=smoothstep(0.05,0.18,h)*(1.-smoothstep(0.5,0.7,h)); float m=smoothstep(0.62-0.06*cover,0.70-0.06*cover,cl0)*band;',
   ' float clOv=mix(m*0.9, 0.35+0.45*smoothstep(0.32,0.72,cl0)*smoothstep(0.0,0.22,h), overcast); c=mix(c,cl,clOv); float e=(smoothstep(0.615-0.06*cover,0.625-0.06*cover,cl0)-smoothstep(0.635-0.06*cover,0.65-0.06*cover,cl0))*(1.-overcast*0.75); c=mix(c,c*0.62,e*band*0.7);',
   ' if(stars>0.){ vec2 sp=vec2(az*60.,h*120.); float s=step(0.985,hs(floor(sp)))*smoothstep(0.08,0.3,h)*(1.-m); c+=vec3(0.9,0.92,1.0)*s*stars*(0.5+0.5*sin(t*0.2+hs(floor(sp))*40.)); }',
   ' gl_FragColor=vec4(c,1.); }'].join('\n') }); }
// apply a time preset to the stage lights, sky, fog and post pass
export function applyTime(S,name,ctx){ const P=TIME[name]||TIME.day; const indoor=ctx.indoor;
  if(P.sunDir&&!indoor) S.sunDir.set(...P.sunDir).normalize();
  if(P.sunDir&&indoor) S.sunDir.set(P.sunDir[0]*0.8,Math.max(0.45,P.sunDir[1]+0.35),0.6).normalize();
  S.sun.color.set(P.sunCol); S.sun.intensity=P.sunI*(indoor?0.92:1);
  S.hemi.color.set(P.hemi[0]); S.hemi.groundColor.set(P.hemi[1]); S.hemi.intensity=P.hemi[2];
  if(P.fog) S.scene.fog.color.set(P.fog);
  const U=S.POST.mat.uniforms; U.hazeCol.value.set(...P.haze); U.hazeAmt.value=P.hazeAmt; U.moodMul.value.set(...P.mul); U.moodAdd.value.set(...P.add);
  if(!indoor&&S.sky){ const m=makeSkyMaterial(); m.uniforms.c0.value.set(...P.sky[0]); m.uniforms.c1.value.set(...P.sky[1]); m.uniforms.c2.value.set(...P.sky[2]); m.uniforms.cl.value.set(...P.clouds);
    m.uniforms.sunD.value.copy(S.sunDir); m.uniforms.sunC.value.set(...(name==='night'?[0.85,0.9,1.0]:name==='sunset'?[1,0.6,0.3]:[1,0.92,0.75])); m.uniforms.stars.value=P.stars; m.uniforms.moon.value=P.moon;
    S.sky.material=m; ctx.skyMat=m; }
  return P; }
// radial glow sprite texture
let _glow=null; export function glowTex(){ if(_glow) return _glow; const c=document.createElement('canvas'); c.width=c.height=128; const g=c.getContext('2d'); const G=g.createRadialGradient(64,64,0,64,64,64);
  G.addColorStop(0,'rgba(255,255,255,1)'); G.addColorStop(0.25,'rgba(255,255,255,0.55)'); G.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=G; g.fillRect(0,0,128,128); _glow=new THREE.CanvasTexture(c); return _glow; }
export function layer1(o){ o.traverse(m=>{ m.layers.set(1); m.userData.noSolid=true; }); o.userData.noSolid=true; return o; }
// practical lamps (evening / night / sunset): warm point lights + glow on every tagged lamp (built.lamps) and lit bulbs; exterior lamp posts glow too
export function makeLamps(S,ctx,P){ const k=P.lamps; if(k<=0) return null; const g=new THREE.Group(); S.scene.add(g); let n=0;
  const lamps=ctx.lamps.slice(0,4);
  for(const L of lamps){ L.updateMatrixWorld(true); const p=new THREE.Vector3(); L.getWorldPosition(p); p.y-=0.55; const pl=new THREE.PointLight('#ffcf8a',(ctx.indoor?7:5)*k,ctx.indoor?9:7,1.2); pl.position.copy(p); g.add(pl); n++;
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:'#ffd89a',transparent:true,opacity:0.75*k,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})); sp.scale.set(0.9,0.9,1); sp.position.copy(p); g.add(sp); }
  S.scene.traverse(m=>{ if(m.isMesh&&m.material&&m.material.isMeshBasicMaterial&&!m.userData.window&&m.material.color){ const c=m.material.color; if(c.r>0.9&&c.g>0.8&&c.b>0.55&&c.b<0.9&&!lamps.length){ /* lamp-post bulbs */
        const p=new THREE.Vector3(); m.getWorldPosition(p); const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:'#ffd27a',transparent:true,opacity:0.8*k,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})); sp.scale.set(1.4,1.4,1); sp.position.copy(p); g.add(sp);
        if(n<4){ const pl=new THREE.PointLight('#ffc477',4*k,6,1.2); pl.position.copy(p); g.add(pl); n++; } } } });
  // exterior building windows light up
  if(!ctx.indoor&&k>0.5) S.scene.traverse(m=>{ if(m.isMesh&&m.userData.extWindow){ const r=ctx.rng(); m.material=new THREE.MeshBasicMaterial({color:r<0.7?'#ffd27a':'#6d7aa8',fog:true}); } });
  layer1(g); g.traverse(o=>{ if(o.isLight) o.layers.enableAll(); }); return g; }
// soft light shafts: through interior windows, or slanting through exterior foliage; + floating dust motes
export function makeSunbeams(S,ctx,P,amount=1){ const op=P.beams*amount*(ctx.indoor?1:0.6); if(op<=0.02) return null; const g=new THREE.Group(); S.scene.add(g); const col=new THREE.Color(P.beamCol);
  const c=document.createElement('canvas'); c.width=64; c.height=256; const x=c.getContext('2d'); const G=x.createLinearGradient(0,0,0,256); G.addColorStop(0,'rgba(255,255,255,0.9)'); G.addColorStop(1,'rgba(255,255,255,0)');
  x.fillStyle=G; x.fillRect(0,0,64,256); const E=x.createLinearGradient(0,0,64,0); E.addColorStop(0,'rgba(0,0,0,1)'); E.addColorStop(0.3,'rgba(0,0,0,0)'); E.addColorStop(0.7,'rgba(0,0,0,0)'); E.addColorStop(1,'rgba(0,0,0,1)');
  x.globalCompositeOperation='destination-out'; x.fillStyle=E; x.fillRect(0,0,64,256); const T=new THREE.CanvasTexture(c);
  const mat=new THREE.MeshBasicMaterial({map:T,color:col,transparent:true,opacity:op,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,fog:false});
  const beams=[];
  const beam=(from,dir,w,len)=>{ const b=new THREE.Group(); for(let i=0;i<3;i++){ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,len),mat); m.position.y=-len/2; m.rotation.y=i*Math.PI/3; b.add(m); }
    b.position.copy(from); const up=new THREE.Vector3(0,-1,0); b.quaternion.setFromUnitVectors(up,dir.clone().normalize()); g.add(b); beams.push({from,dir:dir.clone().normalize(),len,w}); };
  if(ctx.indoor){ for(const W of ctx.windows.slice(0,3)){ if(W.userData.window.scroll) continue; W.updateMatrixWorld(true); const p=new THREE.Vector3(); W.getWorldPosition(p); const nrm=new THREE.Vector3(0,0,1).transformDirection(W.matrixWorld);
      const d=nrm.clone().multiplyScalar(0.75).add(new THREE.Vector3(S.sunDir.x*-0.3,-0.75,0)); const ww=W.userData.window.w||1.2; beam(p.clone().addScaledVector(nrm,0.06),d,ww*0.9,4.2); } }
  else { const r=ctx.rng; const n=3+Math.floor(r()*2); const sd=S.sunDir.clone(); for(let i=0;i<n;i++){ const p=new THREE.Vector3(-5+i*3.2+r()*1.5,7.5,-4-r()*4); beam(p,new THREE.Vector3(-sd.x,-sd.y-0.6,-sd.z*0.4),0.9+r()*0.8,10); } }
  // dust motes inside the beams
  const N=beams.length*70, pos=new Float32Array(N*3), base=[]; const r=ctx.rng;
  for(let i=0;i<N;i++){ const B=beams[i%beams.length]; const t=r()*B.len*0.9; base.push({B,t,u:(r()-0.5)*B.w*0.8,v:(r()-0.5)*B.w*0.5,ph:r()*6.28}); }
  const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const pts=new THREE.Points(geo,new THREE.PointsMaterial({map:glowTex(),color:col,size:0.035,transparent:true,opacity:Math.min(1,op*3),depthWrite:false,blending:THREE.AdditiveBlending,fog:false})); g.add(pts); layer1(g);
  const side=new THREE.Vector3();
  return { group:g, update(f,fps){ const t=f/fps; for(let i=0;i<N;i++){ const q=base[i], B=q.B; side.set(-B.dir.z,0,B.dir.x).normalize(); const tt=(q.t+t*0.05)%(B.len*0.9);
      pos[i*3]=B.from.x+B.dir.x*tt+side.x*(q.u+0.05*Math.sin(t*0.7+q.ph)); pos[i*3+1]=B.from.y+B.dir.y*tt+q.v+0.04*Math.sin(t*0.5+q.ph*2); pos[i*3+2]=B.from.z+B.dir.z*tt+side.z*(q.u); } geo.attributes.position.needsUpdate=true; } }; }
// WEATHER around the camera (exterior). Interiors get weather in their window views (world_layers.js).
export function makeWeather(S,ctx,kind,P){ if(!kind||kind==='clear') return null; const r=ctx.rng; const g=new THREE.Group(); S.scene.add(g); const gp=new THREE.Group(); S.scene.add(gp); const cam=S.camera; let upd=null;
  // particles are on layer 0: they write depth (so depth of field keeps them sharp) and the ink pass rims them like hand-drawn streaks/flakes
  const fwd=new THREE.Vector3(), ctr=new THREE.Vector3();
  // overcast sky for wet / foggy weather (exteriors): linear-space muted grey so post gamma (1/2.2) renders true overcast, not bright blue
  if(!ctx.indoor&&S.sky&&(kind==='rain'||kind==='snow'||kind==='fog')){ const m=ctx.skyMat||makeSkyMaterial(); if(!ctx.skyMat){ m.uniforms.c0.value.set(...P.sky[0]); m.uniforms.c1.value.set(...P.sky[1]); m.uniforms.c2.value.set(...P.sky[2]); m.uniforms.cl.value.set(...P.clouds); m.uniforms.sunD.value.copy(S.sunDir); m.uniforms.stars.value=P.stars; m.uniforms.moon.value=P.moon; }
    const ovPal=kind==='rain'?{c0:[0.30,0.32,0.36],c1:[0.21,0.24,0.28],c2:[0.15,0.18,0.22],cl:[0.36,0.38,0.42],fog:'#9ca4b0',hz:[0.56,0.59,0.64],sunK:0.52,ov:0.95}:
      kind==='snow'?{c0:[0.52,0.54,0.58],c1:[0.42,0.45,0.50],c2:[0.34,0.38,0.44],cl:[0.64,0.66,0.70],fog:'#d4dae2',hz:[0.76,0.78,0.82],sunK:0.70,ov:0.88}:
      {c0:[0.56,0.57,0.55],c1:[0.48,0.50,0.49],c2:[0.40,0.42,0.42],cl:[0.62,0.63,0.61],fog:'#d8dad5',hz:[0.78,0.79,0.77],sunK:0.62,ov:0.92};
    const k=ctx.time==='night'?0.45:0.96;
    m.uniforms.c0.value.lerp(V3(ovPal.c0),k); m.uniforms.c1.value.lerp(V3(ovPal.c1),k); m.uniforms.c2.value.lerp(V3(ovPal.c2),k); m.uniforms.cl.value.lerp(V3(ovPal.cl),k);
    m.uniforms.overcast.value=ovPal.ov; m.uniforms.cover.value=2.8; m.uniforms.sunC.value.multiplyScalar(0.15);
    S.sky.material=m; ctx.skyMat=m;
    S.sun.intensity*=ovPal.sunK; S.hemi.color.lerp(new THREE.Color(ovPal.fog),ctx.time==='night'?0.2:0.65);
    if(ctx.time!=='night'){ S.scene.fog.color.lerp(new THREE.Color(ovPal.fog),0.65); S.POST.mat.uniforms.hazeCol.value.lerp(V3(ovPal.hz),0.65); } }
  // keep particles out of the 2.2 m around the lens (no giant streaks/flakes across the frame)
  const away=(x,z)=>{ const dx=x-cam.position.x, dz=z-cam.position.z; return dx*dx+dz*dz<4.8?[x+fwd.x*4.5,z+fwd.z*4.5]:[x,z]; };
  const center=()=>{ cam.getWorldDirection(fwd); fwd.y=0; fwd.normalize(); ctr.copy(cam.position).addScaledVector(fwd,5); };
  if(kind==='fog'){ const f0=[S.scene.fog.near,S.scene.fog.far]; S.setFogBase(Math.max(0.5,f0[0]*0.08),Math.max(7,f0[1]*(ctx.indoor?0.5:0.14))); S.scene.fog.color.lerp(new THREE.Color('#e4e2dc'),ctx.time==='night'?0.15:0.5);
    const U=S.POST.mat.uniforms; U.hazeAmt.value=Math.min(0.75,U.hazeAmt.value+0.28); U.hazeCol.value.lerp(new THREE.Vector3(0.9,0.9,0.88),ctx.time==='night'?0.1:0.5); }
  if(ctx.indoor) { layer1(g); return null; }
  if(kind==='rain'){ const N=1800, pos=new Float32Array(N*6), seeds=[]; for(let i=0;i<N;i++) seeds.push([(r()-0.5)*16,r()*9,(r()-0.5)*12,0.35+r()*0.3,0.8+r()*0.4]);
    const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
    const ls=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:ctx.time==='night'?'#8a96c0':'#4a5268',transparent:true,opacity:0.7,fog:false})); ls.frustumCulled=false; gp.add(ls);
    // damp ground: darker floor + puddles with sky sheen and rings
    S.scene.traverse(m=>{ if(m.isMesh&&m.geometry&&m.geometry.type==='PlaneGeometry'&&Math.abs(m.rotation.x+Math.PI/2)<0.01&&m.material&&m.material.color&&!m.userData.wet){ m.material=m.material.clone(); m.material.color.multiplyScalar(0.78); m.userData.wet=true; } });
    const sheen=new THREE.MeshBasicMaterial({color:new THREE.Color(...(P.sky[1])).lerp(new THREE.Color('#ffffff'),0.25),transparent:true,opacity:0.5,depthWrite:false,fog:true});
    const rings=[]; for(let i=0;i<9;i++){ const p=new THREE.Mesh(new THREE.CircleGeometry(1,24),sheen); p.rotation.x=-Math.PI/2; p.scale.set(0.5+r()*0.9,0.3+r()*0.5,1); p.position.set(-4+r()*8,0.006,-1-r()*4.5); g.add(p);
      const ring=new THREE.Mesh(new THREE.RingGeometry(0.9,1,24),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:0.4,depthWrite:false})); ring.rotation.x=-Math.PI/2; ring.position.copy(p.position); ring.position.y=0.008; g.add(ring); rings.push({ring,ph:r(),s:p.scale.x*0.5}); }
    upd=(f,fps)=>{ center(); const t=f/fps; for(let i=0;i<N;i++){ const s=seeds[i]; const y=((s[1]-t*9*s[4])%9+9)%9; const [x,z]=away(ctr.x+s[0]+y*0.18, ctr.z+s[2]);
        pos[i*6]=x; pos[i*6+1]=y; pos[i*6+2]=z; pos[i*6+3]=x+s[3]*0.18; pos[i*6+4]=y+s[3]; pos[i*6+5]=z; } geo.attributes.position.needsUpdate=true;
      for(const q of rings){ const k=((t*1.3+q.ph)%1); q.ring.scale.setScalar(0.05+k*q.s); q.ring.material.opacity=0.45*(1-k); } }; }
  if(kind==='snow'){ const N=1500, pos=new Float32Array(N*3), seeds=[]; for(let i=0;i<N;i++) seeds.push([(r()-0.5)*16,r()*8,(r()-0.5)*12,r()*6.28,0.5+r()*0.6]);
    const c=document.createElement('canvas'); c.width=c.height=64; const x=c.getContext('2d');
    const sg=x.createRadialGradient(32,32,2,32,32,30); sg.addColorStop(0,'rgba(255,255,255,1)'); sg.addColorStop(0.55,'rgba(255,255,255,0.92)'); sg.addColorStop(1,'rgba(255,255,255,0)');
    x.fillStyle=sg; x.beginPath(); x.arc(32,32,30,0,7); x.fill();
    const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
    const pts=new THREE.Points(geo,new THREE.PointsMaterial({map:new THREE.CanvasTexture(c),color:new THREE.Color(1.45,1.48,1.55),size:0.17,transparent:true,opacity:0.96,depthWrite:false,fog:true}));
    pts.frustumCulled=false; g.add(pts);
    { const c2=document.createElement('canvas'); c2.width=c2.height=512; const q=c2.getContext('2d'); for(let i=0;i<260;i++){ q.fillStyle='rgba(250,251,255,'+(0.5+r()*0.5)+')'; q.beginPath(); q.ellipse(r()*512,r()*512,20+r()*60,10+r()*30,r()*3,0,7); q.fill(); }
      const T=new THREE.CanvasTexture(c2); T.wrapS=T.wrapT=THREE.RepeatWrapping; T.repeat.set(10,10); const cover=new THREE.Mesh(new THREE.PlaneGeometry(90,90),new THREE.MeshToonMaterial({color:'#f7f8fc',map:T,transparent:true,opacity:0.92,depthWrite:false}));
      cover.rotation.x=-Math.PI/2; cover.position.y=0.004; cover.receiveShadow=true; g.add(cover); }
    S.scene.fog.color.lerp(new THREE.Color('#eef0f4'),0.3);
    upd=(f,fps)=>{ center(); const t=f/fps; for(let i=0;i<N;i++){ const s=seeds[i]; const y=((s[1]-t*0.7*s[4])%8+8)%8; const [x,z]=away(ctr.x+s[0]+0.35*Math.sin(t*0.8+s[3]), ctr.z+s[2]+0.2*Math.cos(t*0.6+s[3])); pos[i*3]=x; pos[i*3+1]=y; pos[i*3+2]=z; } geo.attributes.position.needsUpdate=true; }; }
  if(kind==='leaves'){ const N=240; const shp=new THREE.Shape(); shp.moveTo(0,-0.05); shp.quadraticCurveTo(0.04,0,0,0.05); shp.quadraticCurveTo(-0.04,0,0,-0.05);
    const im=new THREE.InstancedMesh(new THREE.ShapeGeometry(shp),new THREE.MeshToonMaterial({side:THREE.DoubleSide,color:'#ffffff'}),N); const cols=['#d9792b','#c8452f','#e3b23c','#a8552a','#e09a3a'];
    const seeds=[]; for(let i=0;i<N;i++){ seeds.push([(r()-0.5)*16,r()*7,(r()-0.5)*12,r()*6.28,0.6+r()*0.6,1.3+r()*0.9]); im.setColorAt(i,new THREE.Color(cols[i%5])); } im.frustumCulled=false; gp.add(im);
    // fallen leaves on the ground
    const gl=new THREE.InstancedMesh(new THREE.ShapeGeometry(shp),new THREE.MeshToonMaterial({side:THREE.DoubleSide,color:'#ffffff'}),160); const M=new THREE.Matrix4(), Q=new THREE.Quaternion(), E=new THREE.Euler(), Pp=new THREE.Vector3(), Sc=new THREE.Vector3();
    for(let i=0;i<160;i++){ E.set(-Math.PI/2,0,r()*6.28); Q.setFromEuler(E); Pp.set(-6+r()*12,0.005,-6+r()*8.5); const s=1+r()*0.8; Sc.set(s,s,s); M.compose(Pp,Q,Sc); gl.setMatrixAt(i,M); gl.setColorAt(i,new THREE.Color(cols[(i*3)%5])); } S.scene.add(layer1(gl));
    upd=(f,fps)=>{ center(); const t=f/fps; for(let i=0;i<N;i++){ const s=seeds[i]; const y=((s[1]-t*0.8*s[4])%7+7)%7; { const [x,z]=away(ctr.x+s[0]+0.8*Math.sin(t*0.6+s[3])+t*0.4, ctr.z+s[2]); Pp.set(x,y,z); } E.set(t*2*s[5]+s[3],t*1.3+s[3],t*s[5]); Q.setFromEuler(E); Sc.set(s[5],s[5],s[5]); M.compose(Pp,Q,Sc); im.setMatrixAt(i,M); } im.instanceMatrix.needsUpdate=true; }; }
  layer1(g); gp.traverse(m=>{ m.userData.noSolid=true; }); gp.userData.noSolid=true; return upd?{group:g,update:upd}:null; }
