// engine/world_air.js — SKY & AIR life: things that move above and around the set, never in the actors' way.
//   S.buildWorld({air:'auto'})  (default)  ·  air:'none'  ·  air:'flock,smoke,butterflies,leaves'  ·  URL &air=none
//   flock        a V of 5–9 ink birds crossing the sky every ~10–16 s (day/morning/sunset, outdoors)
//   smoke        soft puffs rising and drifting from every chimney (houses get a chimney by default; village roofs some)
//   butterflies  2–3 small paper butterflies fluttering over grass and flowers (day, green settings)
//   leaves       a few leaves drifting down from the trees near the set (green settings; more with weather=leaves)
// All deterministic per frame (pure functions of f), drawn on twos where it matters; cards are noSolid/noCollide.
import * as THREE from 'three';
import { mulberry } from './textures.js';

const GREEN=['yard','park','field','garden','river','empty'];
const AUTO_AIR={yard:['flock','smoke','butterflies','leaves'],garden:['flock','smoke','butterflies','leaves'],park:['flock','butterflies','leaves'],
  field:['flock','smoke','butterflies'],river:['flock','smoke','butterflies','leaves'],street:['flock','smoke'],market:['flock','smoke'],
  station:['flock','smoke'],rooftop:['flock','smoke'],empty:['flock']};
const INK='#211712';
function tex(w,h,draw){ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t; }
function quiet(m){ m.userData.noSolid=true; m.userData.noCollide=true; m.castShadow=false; m.receiveShadow=false; m.frustumCulled=false; return m; }
const fract=x=>x-Math.floor(x);

export function airLayer(S,ctx,spec='auto'){
  if(spec==='none'||spec===false||spec==='0'||spec===0||ctx.indoor) return null;
  let list=spec==='auto'||spec==null||spec===true?(AUTO_AIR[ctx.setting]||['flock']):String(spec).split(/[+,]/).map(s=>s.trim());
  const night=ctx.time==='night'||ctx.time==='evening';
  if(night) list=list.filter(k=>k==='smoke');
  if(ctx.weather==='rain'||ctx.weather==='snow') list=list.filter(k=>k!=='butterflies');
  if(ctx.weather==='leaves'&&!list.includes('leaves')) list.push('leaves');
  if(!list.length) return null;
  const r=mulberry((ctx.seed|0)*7919+ctx.setting.length*31+5), g=new THREE.Group(); S.scene.add(g); const ups=[];
  const haze=new THREE.Color(...ctx.P.sky[0]);

  if(list.includes('flock')){ // one V of birds, crossing every period; a second, smaller one offset
    for(let k=0;k<2;k++){ const n=k?5:5+Math.floor(r()*4), per=11+r()*6, ph=r(), dir=r()<0.5?1:-1, y0=8+r()*5, z=-26-r()*14, sp=0.7+r()*0.3; const birds=[];
      for(let i=0;i<n;i++){ const geo=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3)); const l=quiet(new THREE.Line(geo,new THREE.LineBasicMaterial({color:new THREE.Color(INK).lerp(haze,0.35),fog:false}))); g.add(l);
        const row=Math.ceil(i/2), side=i===0?0:(i%2?1:-1); birds.push({l,geo,dx:-row*1.1*sp,dy:-row*0.25,dz:side*row*0.9,fp:r()*6}); }
      ups.push(t=>{ const c=fract(t/per+ph+k*0.5); const X=dir*(-45+90*c);
        for(const b of birds){ const x=X+dir*b.dx, y=y0+b.dy+0.4*Math.sin(c*8+k), zz=z+b.dz, w=0.55, fl=Math.sin(t*8+b.fp)*0.3; const p=b.geo.attributes.position.array;
          p.set([x-w,y+fl,zz, x,y,zz, x+w,y+fl,zz]); b.geo.attributes.position.needsUpdate=true; b.l.visible=c>0.03&&c<0.97; } }); } }

  if(list.includes('smoke')){ const src=[]; S.scene.updateMatrixWorld(true); S.scene.traverse(m=>{ if(m.userData&&m.userData.chimney){ const p=new THREE.Vector3(0,m.userData.chimney.top,0); m.localToWorld(p); src.push(p); } });
    const puffT=tex(128,128,(q,w,h)=>{ const gr=q.createRadialGradient(64,64,8,64,64,60); gr.addColorStop(0,'rgba(245,242,236,0.95)'); gr.addColorStop(0.7,'rgba(230,226,220,0.7)'); gr.addColorStop(1,'rgba(230,226,220,0)'); q.fillStyle=gr; q.beginPath(); q.arc(64,64,60,0,7); q.fill(); q.strokeStyle='rgba(33,23,18,0.25)'; q.lineWidth=3; q.beginPath(); q.arc(64,64,40,3.6,5.6); q.stroke(); });
    for(const p of src.slice(0,8)){ const N=7, life=5.5+r()*2, ph=r()*life, wind=0.35+r()*0.25, puffs=[];
      for(let i=0;i<N;i++){ const m=quiet(new THREE.Sprite(new THREE.SpriteMaterial({map:puffT,transparent:true,depthWrite:false,fog:false}))); g.add(m); puffs.push(m); }
      ups.push(t=>{ for(let i=0;i<N;i++){ const a=fract((t+ph)/life+i/N), m=puffs[i]; const s=0.4+a*1.3; m.position.set(p.x+wind*a*2.2+0.12*Math.sin(a*6+i),p.y+a*2.4,p.z); m.scale.set(s,s,1); m.material.opacity=Math.min(1,a*5)*Math.pow(1-a,0.8)*0.95; } }); } }

  if(list.includes('butterflies')&&GREEN.includes(ctx.setting)){ const cols=['#f2c94c','#f6efe2','#e8822a','#9fc5e8'];
    for(let i=0;i<3;i++){ const col=cols[Math.floor(r()*cols.length)]; const mk=(open)=>tex(64,48,(q,w,h)=>{ q.translate(32,24); q.strokeStyle=INK; q.lineWidth=2.5; q.fillStyle=col;
        for(const sx of [-1,1]){ q.beginPath(); q.ellipse(sx*(open?13:5),-6,open?12:5,10,sx*0.5,0,7); q.fill(); q.stroke(); q.beginPath(); q.ellipse(sx*(open?9:4),9,open?8:4,7,-sx*0.4,0,7); q.fill(); q.stroke(); }
        q.fillStyle=INK; q.fillRect(-1.5,-12,3,24); });
      const tA=mk(true), tB=mk(false); const m=quiet(new THREE.Sprite(new THREE.SpriteMaterial({map:tA,transparent:true,alphaTest:0.3,fog:true}))); m.scale.set(0.3,0.22,1); g.add(m);
      const cx=(r()*2-1)*3.2, cz=-1.6-r()*2.2, ph=r()*20, sp=0.25+r()*0.2;
      ups.push((t,f)=>{ const u=t*sp+ph; m.position.set(cx+1.3*Math.sin(u)+0.4*Math.sin(u*2.7),0.55+0.35*Math.abs(Math.sin(u*1.7))+0.08*Math.sin(t*9+ph),cz+0.6*Math.cos(u*0.8)); m.material.map=(Math.floor(f/2)%2)?tA:tB; }); } }

  if(list.includes('leaves')&&GREEN.includes(ctx.setting)){ const trees=[]; S.scene.traverse(m=>{ if(m.isMesh&&m.geometry&&m.geometry.type==='IcosahedronGeometry'&&m.geometry.parameters.radius>0.3){ const p=new THREE.Vector3(); m.getWorldPosition(p); if(p.y>1.2&&p.z<-1.2&&p.z>-9&&Math.abs(p.x)<7) trees.push(p); } });
    if(!trees.length) trees.push(new THREE.Vector3(-3,3,-4),new THREE.Vector3(3,3,-5));
    const n=ctx.weather==='leaves'?3:5; const cols=['#d9a43a','#c8653b','#9cb84a','#e0b13a'];
    for(let i=0;i<n;i++){ const col=cols[i%cols.length]; const t0=tex(48,32,(q)=>{ q.translate(24,16); q.rotate(0.3); q.fillStyle=col; q.strokeStyle=INK; q.lineWidth=2; q.beginPath(); q.ellipse(0,0,18,9,0,0,7); q.fill(); q.stroke(); q.beginPath(); q.moveTo(-16,0); q.lineTo(16,0); q.stroke(); });
      const m=quiet(new THREE.Sprite(new THREE.SpriteMaterial({map:t0,transparent:true,alphaTest:0.3,fog:true}))); m.scale.set(0.2,0.13,1); g.add(m);
      const T=trees[i%trees.length], fall=7+r()*5, ph=r()*fall, ox=(r()-0.5)*1.2;
      ups.push(t=>{ const a=fract((t+ph)/fall); const h=T.y*(1-a); m.position.set(T.x+ox+0.5*Math.sin(a*9+i)+a*0.8,Math.max(0.02,h),T.z+0.3*Math.cos(a*7)); m.material.rotation=Math.sin(a*12+i)*0.9; m.material.opacity=a>0.92?(1-a)/0.08:1; }); } }

  return { kinds:list, update(f,fps){ const t=f/fps; for(const u of ups) u(t,f); } };
}
