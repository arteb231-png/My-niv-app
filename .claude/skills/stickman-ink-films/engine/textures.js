// engine/textures.js — PROCEDURAL HAND-INKED TEXTURES (offline, canvas, seed-driven) for any surface of any location.
//   import { makeTexture, TEX_NAMES } from '../../engine/textures.js';
//   const t = makeTexture(THREE, 'brick', {seed:3, rep:[4,1], tint:'#e8d2b8', grime:0.6});  mesh.material.map = t;
// Names: brick, wood_planks, tile, plaster, wallpaper, asphalt, grass, concrete.
// Every texture is light/neutral so the material colour still tints it; it carries wobbly hand-drawn ink lines, per-seed
// variation, a scuff/grime gradient toward the BOTTOM of the face (wall/floor junction) and soft ambient occlusion at the top.
// o: seed, size (px, default 512), rep [u,v], tint (base colour, default per type), grime 0..1, ao 0..1, ink (line colour).
export const TEX_NAMES=['brick','wood_planks','tile','plaster','wallpaper','asphalt','grass','concrete'];
export function mulberry(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const BASE={brick:'#e7c9ae',wood_planks:'#d9b48a',tile:'#eef0ea',plaster:'#f2e8d8',wallpaper:'#efe2cc',asphalt:'#8d8a86',grass:'#9cb86a',concrete:'#cfcac2'};
function hexRgb(h){ const n=parseInt(h.slice(1),16); return [n>>16&255,n>>8&255,n&255]; }
const rgba=(c,a)=>'rgba('+c[0]+','+c[1]+','+c[2]+','+a+')';
const shade=(c,k)=>c.map(v=>Math.max(0,Math.min(255,Math.round(v*k))));
// a wobbly ink line (hand-drawn)
function wline(g,r,x0,y0,x1,y1,w,col,j=1.6){ const n=Math.max(2,Math.round(Math.hypot(x1-x0,y1-y0)/24)); g.strokeStyle=col; g.lineWidth=w*(0.8+0.4*r()); g.beginPath();
  for(let i=0;i<=n;i++){ const t=i/n, x=x0+(x1-x0)*t+(r()-0.5)*j, y=y0+(y1-y0)*t+(r()-0.5)*j; i?g.lineTo(x,y):g.moveTo(x,y); } g.stroke(); }
function speckle(g,r,w,h,n,c,a,s=3){ for(let i=0;i<n;i++){ g.fillStyle=rgba(shade(c,0.7+r()*0.5),a*r()); g.fillRect(r()*w,r()*h,s*(0.5+r()),s*(0.5+r())); } }
export function paintTexture(name,g,w,h,o={}){ const r=mulberry((o.seed??1)*7919+name.length*131), base=hexRgb(o.tint||BASE[name]||'#dddddd'), ink=o.ink||'rgba(52,36,28,0.55)';
  g.fillStyle=rgba(base,1); g.fillRect(0,0,w,h);
  if(name==='brick'){ const rows=16+Math.floor(r()*6), bh=h/rows, bw=bh*2.2;
    for(let y=0;y<rows;y++){ const off=(y%2)*bw/2; for(let x=-bw;x<w+bw;x+=bw){ const k=0.84+r()*0.26; g.fillStyle=rgba(shade(base,k),1); g.fillRect(x+off+2,y*bh+2,bw-4,bh-4);
        if(r()<0.18){ g.fillStyle=rgba(shade(base,0.7),0.35); g.fillRect(x+off+4+r()*bw*0.5,y*bh+4,bw*0.3,bh*0.4); } } }
    for(let y=0;y<=rows;y++) wline(g,r,0,y*bh,w,y*bh,2.2,ink);
    for(let y=0;y<rows;y++){ const off=(y%2)*bw/2; for(let x=off;x<w+bw;x+=bw) wline(g,r,x,y*bh,x,(y+1)*bh,2,ink,1); } }
  else if(name==='wood_planks'){ const n=6+Math.floor(r()*4), pw=w/n;
    for(let i=0;i<n;i++){ g.fillStyle=rgba(shade(base,0.86+r()*0.22),1); g.fillRect(i*pw,0,pw,h);
      for(let k=0;k<7;k++){ g.strokeStyle=rgba(shade(base,0.62),0.35); g.lineWidth=1.2; g.beginPath(); const x=i*pw+pw*(0.15+0.7*r()); g.moveTo(x,0); g.bezierCurveTo(x+(r()-0.5)*pw*0.4,h*0.33,x+(r()-0.5)*pw*0.4,h*0.66,x+(r()-0.5)*6,h); g.stroke(); }
      if(r()<0.6){ g.fillStyle=rgba(shade(base,0.55),0.5); g.beginPath(); g.ellipse(i*pw+pw*r(),h*r(),5+r()*6,3+r()*4,0,0,7); g.fill(); }
      wline(g,r,i*pw,0,i*pw,h,2.6,ink,1.2); const cut=h*r(); wline(g,r,i*pw,cut,(i+1)*pw,cut,2,ink,1); } }
  else if(name==='tile'){ const n=8+Math.floor(r()*3)*2, s=w/n; const alt=r()<0.5;
    for(let y=0;y<n;y++) for(let x=0;x<n;x++){ const k=(alt&&(x+y)%2)?0.88:0.96+r()*0.06; g.fillStyle=rgba(shade(base,k),1); g.fillRect(x*s+2,y*s+2,s-4,s-4);
      g.fillStyle='rgba(255,255,255,0.35)'; g.fillRect(x*s+5,y*s+5,s*0.35,3); }
    for(let i=0;i<=n;i++){ wline(g,r,0,i*s,w,i*s,2,ink,1); wline(g,r,i*s,0,i*s,h,2,ink,1); } }
  else if(name==='plaster'){ speckle(g,r,w,h,1400,base,0.18,4);
    for(let i=0;i<26;i++){ g.fillStyle=rgba(shade(base,0.9+r()*0.15),0.25); g.beginPath(); g.ellipse(r()*w,r()*h,30+r()*90,12+r()*40,r()*3,0,7); g.fill(); }
    for(let i=0;i<5;i++){ const x=r()*w,y=r()*h; wline(g,r,x,y,x+(r()-0.5)*80,y+20+r()*60,1,'rgba(70,50,40,0.25)',4); } }
  else if(name==='wallpaper'){ const st=w/(6+Math.floor(r()*4)), motif=Math.floor(r()*3), c2=shade(base,0.82);
    for(let x=0;x<w;x+=st){ g.fillStyle=rgba(shade(base,(x/st)%2?0.95:1.02),1); g.fillRect(x,0,st,h); }
    for(let y=st/2;y<h;y+=st) for(let x=st/2;x<w;x+=st){ const yy=y+((x/st)%2)*st/2; g.fillStyle=rgba(c2,0.8); g.strokeStyle=rgba(shade(base,0.6),0.6); g.lineWidth=1.5;
      g.beginPath(); if(motif===0){ g.arc(x,yy,st*0.13,0,7); } else if(motif===1){ g.moveTo(x,yy-st*0.18); g.lineTo(x+st*0.12,yy); g.lineTo(x,yy+st*0.18); g.lineTo(x-st*0.12,yy); g.closePath(); } else { for(let k=0;k<5;k++){ const a=k/5*6.283; g.moveTo(x,yy); g.lineTo(x+Math.cos(a)*st*0.16,yy+Math.sin(a)*st*0.16); } } g.fill(); g.stroke(); }
    speckle(g,r,w,h,500,base,0.1,3); }
  else if(name==='asphalt'){ speckle(g,r,w,h,5000,base,0.5,3); for(let i=0;i<8;i++){ const x=r()*w,y=r()*h; wline(g,r,x,y,x+(r()-0.5)*160,y+(r()-0.5)*90,1.4,'rgba(40,35,30,0.45)',6); }
    for(let i=0;i<14;i++){ g.fillStyle=rgba(shade(base,0.8),0.25); g.beginPath(); g.ellipse(r()*w,r()*h,20+r()*60,10+r()*30,r()*3,0,7); g.fill(); } }
  else if(name==='grass'){ for(let i=0;i<9000;i++){ const t=r(); g.strokeStyle=rgba([70+t*70|0,108+t*62|0,40+t*30|0],0.55); g.lineWidth=1.2+r()*1.2; const x=r()*w,y=r()*h; g.beginPath(); g.moveTo(x,y); g.lineTo(x+(r()-0.5)*5,y-5-r()*8); g.stroke(); }
    for(let i=0;i<30;i++){ g.fillStyle='rgba(60,80,30,0.16)'; g.beginPath(); g.ellipse(r()*w,r()*h,30+r()*70,15+r()*30,r()*3,0,7); g.fill(); } }
  else if(name==='concrete'){ speckle(g,r,w,h,2600,base,0.3,3); const n=2+Math.floor(r()*2), s=w/n;
    for(let i=0;i<=n;i++){ wline(g,r,0,i*s,w,i*s,2.2,ink,1); wline(g,r,i*s,0,i*s,h,2.2,ink,1); }
    for(let i=0;i<4;i++){ const x=r()*w,y=r()*h; wline(g,r,x,y,x+(r()-0.5)*90,y+(r()-0.5)*90,1,'rgba(50,40,35,0.35)',5); } }
  // grime toward the bottom (floor junction) + soft AO at the top (ceiling junction)
  const gr=o.grime??0.5; if(gr>0){ const G=g.createLinearGradient(0,h*0.72,0,h); G.addColorStop(0,'rgba(60,44,32,0)'); G.addColorStop(1,'rgba(60,44,32,'+(0.38*gr)+')'); g.fillStyle=G; g.fillRect(0,h*0.72,w,h*0.28);
    for(let i=0;i<Math.round(30*gr);i++){ g.fillStyle='rgba(70,52,38,'+(0.12*r())+')'; g.beginPath(); g.ellipse(r()*w,h*(0.9+0.1*r()),10+r()*40,3+r()*8,0,0,7); g.fill(); } }
  const ao=o.ao??0.35; if(ao>0){ const A=g.createLinearGradient(0,0,0,h*0.12); A.addColorStop(0,'rgba(40,30,25,'+(0.3*ao)+')'); A.addColorStop(1,'rgba(40,30,25,0)'); g.fillStyle=A; g.fillRect(0,0,w,h*0.12); } }
export function makeTexture(THREE,name,o={}){ const sz=o.size||512; const c=document.createElement('canvas'); c.width=sz; c.height=sz; paintTexture(name,c.getContext('2d'),sz,sz,o);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=THREE.RepeatWrapping; t.wrapT=THREE.ClampToEdgeWrapping; const rep=o.rep||[1,1]; t.repeat.set(rep[0],rep[1]); if(rep[1]!==1) t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; return t; }
