// rig/character.js — the flat hand-inked character (2D canvas) driven by a CHARACTER SPEC. Default spec = the v4 hero.
import { clamp, lerp, sstep } from './anim.js';
import { blendFace } from '../face/faces.js';
import { mergeSpec, mix, has } from './spec.js';
export const PPM=600, CW=2160, CH=1440, Y0=-0.04, CARD_W=CW/PPM, CARD_H=CH/PPM;
const HR=0.2; // head-local drawing units; the head frame is scaled by spec.body.headR/0.2
// palette slots, filled from the spec at the start of every draw (lets several characters share the module)
let INK,FAR,RIM,PAPER,CAP,CAPD,TEE,TEED,TEEL,TEEF,TEEX,ORN,SH,SHL,SHF,SHFL,SN,SNS,SNF,SNFS,SNA,LACE,SKL,SKD,LID,CREAM,FORN,FACC,FLACE,FSOLE;
function applyPalette(S){ const p=S.palette, T=S.clothes.top, B=S.clothes.bottom, N=S.clothes.shoes, cap=S.accessories.find(a=>a.type==='cap');
  INK=p.ink; FAR=p.far; RIM=p.rim; PAPER=S.head.skin; SKL=S.head.skinLight; SKD=S.head.skinShade; CREAM=p.cream; ORN=p.ornament; FORN=p.farOrnament; FACC=p.farAccent; FLACE=p.farLace; FSOLE=p.farSoleLine;
  LID=S.head.lid||(S.head.skin==='#f4e6cb'?p.lid:S.head.skin);
  CAP=cap?cap.color:'#e8a12a'; CAPD=cap?(cap.dark||mix(cap.color,'#1a1430',0.3)):'#b86d17';
  TEE=T.color; TEED=T.dark; TEEL=T.light; TEEF=T.far; TEEX=T.hi;
  SH=B.color; SHL=B.light; SHF=B.far; SHFL=B.farLight; SN=N.color; SNS=N.sole; SNF=N.far; SNFS=N.farSole; SNA=N.accent||TEE; LACE=N.lace||CAP; }
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1]], mul=(a,k)=>[a[0]*k,a[1]*k], norm=a=>{const l=Math.hypot(a[0],a[1])||1; return [a[0]/l,a[1]/l];}, lerp2=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const DROP={tee:0,dress:0,none:0,hoodie:0.05,jacket:0.07,vyshyvanka:0.05}, FLARE={tee:0,dress:0,none:0,hoodie:0.03,jacket:0.05,vyshyvanka:0.06};
function h(n){const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);}
let INSTANCES=0; const hashStr=s=>{ let v=2166136261; for(const c of String(s)) v=((v^c.charCodeAt(0))*16777619)>>>0; return v/4294967296; };
// ---------- LIFE: auto-blink, idle breathing, lip-sync, face FX (defaults on for every character; setLife() to change) ----------
// auto-blink: every 2.5–4.5 s (75–135 frames), 3–5 frames long, staggered by the character seed; suppressed while the
// emotion keeps the eyes tight (laugh / happy arcs, crying, squint / rage lids) or a scripted blink is running.
export function autoBlink(f,seed=0){ let t=Math.floor(20+h(seed*977+1)*60), k=0;
  while(t<=f+3){ const d=3+Math.floor(h(seed*131+k*7.3)*3); if(Math.abs(f-t)<=d/2) return Math.max(0,1-Math.abs(f-t)/(d/2+0.5)); t+=75+Math.floor(h(seed*53+k*3.1)*60); k++; if(k>4000) break; }
  return 0; }
export const FACE_FX_NAMES=['blush','red_face','sweat','steam','sparks','hearts','question','exclamation'];
export class InkMan{
  constructor(spec){ this.spec=mergeSpec(spec||{}); const b=this.spec.body; this.prop={LT:b.torso,LUA:b.upperArm,LLA:b.foreArm,LTH:b.thigh,LSH:b.shin,HR:b.headR};
    this.tw=b.torsoW; this.ty=b.torso/0.30; this.hk=b.headR/0.2; const tt=this.spec.clothes.top.type; this.topDrop=DROP[tt]??0; this.topFlare=FLARE[tt]??0;
    this.c=document.createElement('canvas'); this.c.width=CW; this.c.height=CH; this.g=this.c.getContext('2d'); this.cx=0;
    this._lookRules=[]; this._gaze=null; this._z=0;
    const lf=this.spec.life||{}; this.life={blink:lf.blink??true, breathe:lf.breathe??1, squash:lf.squash??true, footDust:lf.footDust??true, seed:lf.seed??(hashStr(this.spec.name||'')*97+(INSTANCES++)*13.7), talk:null, talkSmooth:3, faceFx:null}; }
  // setLife({blink:true|false, breathe:0..2 (amplitude, 0 = off), seed, talk:f=>0..1|null, faceFx:f=>[{name,k,t}]})
  setLife(o={}){ Object.assign(this.life,o); return this; }
  setTalk(fn){ this.life.talk=fn; return this; }
  setFaceFx(fn){ this.life.faceFx=fn; return this; }
  setFacing(v){ this.view=v==='3/4'||v==='three_quarter'?'front34':v||'side'; return this; }
  facingMode(){ const v=this._facing||this.view||'side'; return v==='front'?'front':(v==='three_quarter'||v==='3/4'||v==='front34')?'three_quarter':'side'; }
  // idle breathing: chest/shoulders/neck/head rise ~4 mm·amp (hands stay put so held props keep their contact), period ≈ 3.4 s
  breathe(R,f){ const a=this.life.breathe; if(!a) return R; const ph=2*Math.PI*f/(96+20*h(this.life.seed*3.3))+this.life.seed*6.1, b=0.0042*a*(0.5+0.5*Math.sin(ph)), b2=b*0.55;
    const up=(p,k)=>[p[0],p[1]+k]; return Object.assign({},R,{chest:up(R.chest,b),sh:up(R.sh,b),neck:up(R.neck,b*1.05),head:up(R.head,b*1.1),elbL:up(R.elbL,b2),elbR:up(R.elbR,b2),ha:R.ha+0.012*a*Math.sin(ph-0.9), hup:(()=>{ const d=0.012*a*Math.sin(ph-0.9), c=Math.cos(d), sn=Math.sin(d); return [R.hup[0]*c+R.hup[1]*sn, -R.hup[0]*sn+R.hup[1]*c]; })()}); }
  lifeFace(F,f,blink){ const L=this.life; const tight=F.happyArc>0.5||(F.tears||0)>0.5||F.eyeH<0.8||F.lidAngry>1.05;
    let b=blink||0; if(L.blink&&!tight&&b<0.05) b=Math.max(b,autoBlink(f,L.seed)); F.blink=b;
    // lip-sync: the envelope is smoothed over 5 frames (1-2-3-2-1) and the talking mouth fades in/out at line edges,
    // so the mouth never flickers between shapes (the old 3-step quantiser read as twitchy)
    // v2: light 1-3-1 smoothing (the envelope is already zero-phase smoothed; the old 5-tap blur kept the mouth half-open between syllables)
    if(L.talk){ let sw=0, sv=0, wt=0; const K5=L.talkSmooth===5; for(let k=K5?-2:-1;k<=(K5?2:1);k++){ const wk=K5?3-Math.abs(k):(k?1:3), v=L.talk(f+k); wt+=wk; if(v!=null&&v>=0){ sw+=wk; sv+=wk*v; } }
      const on=sw/wt, t=sw?sv/sw:0;
      if(on>0.001){ const open=0.9*sstep(0.04,0.85,t), talkOpen=Math.max(F.mouthOpen*0.4,open), shut=F.mouthOpen*0.35;
        const mo=lerp(shut,talkOpen,sstep(0.05,0.3,t));
        const shp=L.talk.shape?(0.25*(L.talk.shape(f-1)||0)+0.5*(L.talk.shape(f)||0)+0.25*(L.talk.shape(f+1)||0)):0;   // -1 round … +1 wide
        F.mouthOpen=lerp(F.mouthOpen,mo*(1+0.12*Math.max(0,-shp)-0.18*Math.max(0,shp)),on); F.mouthW*=(1-0.12*on*sstep(0.1,0.5,t))*(1+on*(0.22*Math.max(0,shp)-0.3*Math.max(0,-shp))); F.teeth=Math.max(F.teeth,0.4*on*sstep(0.5,0.8,t)); } }
    const fx=L.faceFx?L.faceFx(f)||[]:[]; for(const e of fx){ if(e.name==='blush') F.blush+=1.3*e.k; if(e.name==='red_face') F.blush+=0.8*e.k; if(e.name==='sweat') F.sweat=Math.max(F.sweat,0); }
    this._ffx=fx; return F; }
  // face FX in the head frame (y up, head radius 0.2): red tint + heat lines, sweat drop, steam puffs, shock sparks, hearts, ? and !
  drawFaceFx(list,layer='over'){ const g=this.g, f=this.f||0; if(!list||!list.length) return;
    const ink=(pts,w,col=INK)=>{ g.strokeStyle=col; g.lineWidth=w; g.lineCap='round'; g.lineJoin='round'; g.beginPath(); pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])); g.stroke(); };
    for(const e of list){ const k=Math.max(0,Math.min(1,e.k??1)), t=e.t??0; if(k<0.02) continue; if(layer==='under'&&e.name!=='red_face') continue; g.save();
      if(e.name==='red_face'){ if(layer==='under'){ g.save(); this.headPath(HR); g.clip(); const gr=g.createLinearGradient(0,-HR,0,HR*(-1+2.2*Math.min(1,t/12+0.2)));
          gr.addColorStop(0,'rgba(214,40,32,'+(0.62*k)+')'); gr.addColorStop(1,'rgba(214,40,32,'+(0.30*k)+')'); g.fillStyle=gr; g.fillRect(-0.4,-0.4,0.8,0.8); g.restore(); g.restore(); continue; }
        g.globalAlpha=k; for(let i=0;i<3;i++){ const x=-0.09+i*0.09, y0=HR*1.12+0.01*Math.sin(f*0.5+i), w=0.012; const pts=[]; for(let j=0;j<=6;j++) pts.push([x+Math.sin(j*1.4+f*0.6+i)*w,y0+j*0.016]); ink(pts,0.007,'#c8322a'); } }
      else if(e.name==='sweat'){ g.globalAlpha=k; const u=((t%30)/30), x=0.155, y=0.11-0.12*u;
        g.fillStyle='#bfe3f2'; g.strokeStyle=INK; g.lineWidth=0.006; g.beginPath(); g.moveTo(x,y+0.045); g.quadraticCurveTo(x+0.028,y+0.005,x,y-0.012); g.quadraticCurveTo(x-0.028,y+0.005,x,y+0.045); g.fill(); g.stroke();
        g.fillStyle='#fffaf0'; g.beginPath(); g.arc(x-0.006,y+0.008,0.005,0,7); g.fill();
        for(let i=0;i<2;i++){ const a=(f*0.25+i*2)%6; g.fillStyle='#bfe3f2'; g.beginPath(); g.arc(-0.2-0.015*a,0.14+0.01*i-0.006*a*a,0.008,0,7); g.fill(); g.stroke(); } }
      else if(e.name==='steam'){ for(let i=0;i<4;i++){ const side=i%2?1:-1, u=((t+i*9)%36)/36, r=0.03+0.045*u; const x=side*(0.2+0.06*u), y=0.18+0.22*u;
          g.globalAlpha=k*(1-u)*0.95; g.fillStyle='#f4efe6'; g.strokeStyle=INK; g.lineWidth=0.007; const lob=[[0,0,0.62],[-0.55,-0.15,0.45],[0.55,-0.12,0.48],[-0.25,0.42,0.42],[0.3,0.4,0.4]];
          g.beginPath(); for(const [dx,dy,rr] of lob){ g.moveTo(x+dx*r+rr*r,y+dy*r); g.arc(x+dx*r,y+dy*r,rr*r,0,7); } g.stroke(); g.beginPath(); for(const [dx,dy,rr] of lob){ g.moveTo(x+dx*r+rr*r,y+dy*r); g.arc(x+dx*r,y+dy*r,rr*r,0,7); } g.fill(); } }
      else if(e.name==='sparks'){ g.globalAlpha=k; const on=Math.floor(f/2)%2; for(let i=0;i<7;i++){ const a=0.25+i*(Math.PI-0.5)/6, r0=HR*1.25+0.01*on, r1=r0+0.09+0.03*h(i+Math.floor(f/2));
          const m=[(r0+r1)/2*Math.cos(a)+0.02*Math.sin(a),(r0+r1)/2*Math.sin(a)-0.02*Math.cos(a)]; ink([[r0*Math.cos(a),r0*Math.sin(a)],m,[r1*Math.cos(a),r1*Math.sin(a)]],0.011,INK); ink([[r0*Math.cos(a),r0*Math.sin(a)],m,[r1*Math.cos(a),r1*Math.sin(a)]],0.005,'#ffd84a'); } }
      else if(e.name==='hearts'){ for(let i=0;i<3;i++){ const u=((t+i*12)%36)/36, x=-0.12+i*0.12+0.03*Math.sin(f*0.2+i), y=HR*1.2+0.25*u, s=0.035*(0.7+0.5*Math.min(1,u*4));
          g.globalAlpha=k*Math.min(1,(1-u)*2.5); g.fillStyle='#e2445b'; g.strokeStyle=INK; g.lineWidth=0.006; g.beginPath(); g.moveTo(x,y-s);
          g.bezierCurveTo(x-s*1.6,y+s*0.1,x-s*0.7,y+s*1.2,x,y+s*0.45); g.bezierCurveTo(x+s*0.7,y+s*1.2,x+s*1.6,y+s*0.1,x,y-s); g.fill(); g.stroke(); } }
      else if(e.name==='question'||e.name==='exclamation'){ const pop=Math.min(1,t/5), sc=pop<1?0.4+0.9*pop:1+0.05*Math.sin(f*0.3), x=0.17, y=HR*1.35+0.015*Math.sin(f*0.25);
        g.globalAlpha=k; g.translate(x,y); g.scale(sc,sc); g.rotate(-0.12);
        if(e.name==='question'){ const q=[[-0.045,0.05],[-0.035,0.09],[0.0,0.105],[0.04,0.09],[0.045,0.05],[0.02,0.02],[0.0,0.0],[0.0,-0.03]];
          ink(q,0.034,INK); ink(q,0.018,'#ffd84a'); g.fillStyle=INK; g.beginPath(); g.arc(0,-0.07,0.021,0,7); g.fill(); g.fillStyle='#ffd84a'; g.beginPath(); g.arc(0,-0.07,0.011,0,7); g.fill(); }
        else { ink([[0,0.11],[0.003,0.04],[0,-0.03]],0.04,INK); ink([[0,0.11],[0.003,0.04],[0,-0.03]],0.022,'#e8452f'); g.fillStyle=INK; g.beginPath(); g.arc(0,-0.075,0.023,0,7); g.fill(); g.fillStyle='#e8452f'; g.beginPath(); g.arc(0,-0.075,0.012,0,7); g.fill(); } }
      g.restore(); } }
  P(x,y){ return [(x-this.cx)*PPM+CW/2, CH-(y-Y0)*PPM]; }
  // line boil. Classic: a new random offset every 2 frames, ±3 px (reads as flicker/shake in close-ups). Clean (default, set by the stage
  // look): ±0.66 px that glides smoothly between states every 10 frames, so the lines stay alive but never jump.
  boil(id,i){ const B=globalThis.STICKMAN_CARD_BOIL||{amp:1,period:2,step:true}, A=6.0*B.amp;
    const bx=k=>h(id*91.7+i*13.1+k*7.3)-0.5, by=k=>h(id*17.9+i*5.7+k*3.1+9)-0.5;
    if(B.step){ const k=Math.floor(this.f/(B.period||2)); return [bx(k)*A,by(k)*A]; }
    const t=this.f/(B.period||10), k=Math.floor(t), u=t-k, w=u*u*(3-2*u);
    return [(bx(k)+(bx(k+1)-bx(k))*w)*A,(by(k)+(by(k+1)-by(k))*w)*A]; }
  // variable-width brush stroke through world points
  stroke(pts,ws,color,id,{dx=0,dy=0,wmul=1,extra=0,alpha=1,op='source-over'}={}){
    const g=this.g, P=pts.map((p,i)=>{const q=this.P(p[0]+dx,p[1]+dy);const b=this.boil(id,i);return [q[0]+b[0],q[1]+b[1]];});
    const S=[],W=[]; const n=P.length, N=10;
    for(let i=0;i<n-1;i++){ const p0=P[Math.max(0,i-1)],p1=P[i],p2=P[i+1],p3=P[Math.min(n-1,i+2)];
      for(let k=0;k<N;k++){ const t=k/N,t2=t*t,t3=t2*t;
        S.push([0.5*((2*p1[0])+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),
                0.5*((2*p1[1])+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)]);
        W.push((lerp(ws[i],ws[i+1],t)*wmul+extra)*PPM/2); } }
    S.push(P[n-1]); W.push((ws[n-1]*wmul+extra)*PPM/2);
    const L=[],R=[];
    for(let i=0;i<S.length;i++){ const a=S[Math.max(0,i-1)],b=S[Math.min(S.length-1,i+1)]; let tx=b[0]-a[0],ty=b[1]-a[1]; const l=Math.hypot(tx,ty)||1; tx/=l;ty/=l;
      L.push([S[i][0]-ty*W[i],S[i][1]+tx*W[i]]); R.push([S[i][0]+ty*W[i],S[i][1]-tx*W[i]]); }
    g.save(); g.globalCompositeOperation=op; g.globalAlpha=alpha; g.fillStyle=color; g.beginPath(); g.moveTo(L[0][0],L[0][1]);
    for(const p of L) g.lineTo(p[0],p[1]);
    const e=S[S.length-1], we=W[W.length-1]; const ang1=Math.atan2(L[L.length-1][1]-e[1],L[L.length-1][0]-e[0]);
    g.arc(e[0],e[1],Math.max(we,0.1),ang1,ang1+Math.PI,true);
    for(let i=R.length-1;i>=0;i--) g.lineTo(R[i][0],R[i][1]);
    const s0=S[0], w0=W[0]; const ang0=Math.atan2(R[0][1]-s0[1],R[0][0]-s0[0]);
    g.arc(s0[0],s0[1],Math.max(w0,0.1),ang0,ang0+Math.PI,true);
    g.closePath(); g.fill(); g.restore();
  }
  blob(p,r,color,id,{op='source-over',alpha=1,dx=0,dy=0,sx=1,sy=1,rot=0}={}){
    const g=this.g, q=this.P(p[0]+dx,p[1]+dy); g.save(); g.globalCompositeOperation=op; g.globalAlpha=alpha; g.fillStyle=color; g.beginPath();
    for(let i=0;i<=24;i++){ const a=i/24*Math.PI*2; const b=this.boil(id,i%24); const rr=r*PPM*(1+0.05*Math.sin(a*2+id))+b[0]*0.5;
      const x=Math.cos(a)*rr*sx, y=Math.sin(a)*rr*sy; const cr=Math.cos(rot), sr=Math.sin(rot);
      const X=q[0]+x*cr-y*sr, Y=q[1]+x*sr+y*cr; i?g.lineTo(X,Y):g.moveTo(X,Y);} g.closePath(); g.fill(); g.restore();
  }
  limb(a,b,c,wA,wB,wC,id,far,kind){
    const mid1=[(a[0]+b[0])/2,(a[1]+b[1])/2], mid2=[(b[0]+c[0])/2,(b[1]+c[1])/2];
    const pts=[a,mid1,b,mid2,c], ws=[wA,wA*0.72,wB,wB*0.68,wC];
    if(far){ this.stroke(pts,ws,FAR,id,{wmul:0.86}); return; }
    this.stroke(pts,ws,'#000',id,{extra:0.024,op:'destination-out'});
    this.stroke(pts,ws,RIM,id+50,{dx:0.007,dy:0.006,wmul:0.8});
    this.stroke(pts,ws,INK,id);
  }
  foot(ank,ang,id,far){
    const ca=Math.cos(ang), sa=Math.sin(ang); const pt=(x,y)=>[ank[0]+x*ca-y*sa, ank[1]-0.03+x*sa+y*ca+0.012];
    const pts=[pt(-0.035,0.0),pt(0.02,0.002),pt(0.075,0.004)], ws=[0.034,0.036,0.03];
    if(!far){ this.stroke(pts,ws,'#000',id,{extra:0.02,op:'destination-out'}); this.stroke(pts,ws,RIM,id+50,{dx:0.006,dy:0.006}); }
    this.stroke(pts,ws,far?FAR:INK,id);
    if(!far) this.stroke([pt(-0.04,-0.012),pt(0.075,-0.01)],[0.006,0.004],'#efe2c8',id+7,{alpha:0.9});
  }
  hand(p,elb,id,far){
    const hs=this.spec.body.handSize; const d=[p[0]-elb[0],p[1]-elb[1]], l=Math.hypot(d[0],d[1])||1, rot=-Math.atan2(d[1],d[0]);
    const c=[p[0]+d[0]/l*0.018,p[1]+d[1]/l*0.018];
    if(!far){ this.blob(c,0.048*hs,'#000',id,{op:'destination-out',sx:1.15,sy:0.95,rot}); this.blob(c,0.036*hs,RIM,id+50,{dx:0.006,dy:0.005,sx:1.15,sy:0.95,rot}); }
    const FH=far&&this.holding?mix(FAR,'#a08cb8',0.42):FAR; if(far&&this.holding) this.blob(c,0.044*hs,'#000',id,{op:'destination-out',sx:1.15,sy:0.95,rot});
    this.blob(c,0.036*hs,far?FH:INK,id,{sx:1.15,sy:0.95,rot});
    const th=[c[0]+(-d[1]/l)*0.029*hs*(far?1:1)+d[0]/l*0.005, c[1]+(d[0]/l)*0.029*hs];
    this.blob(th,0.016*hs,far?FH:INK,id+3);
  }
  // head in local frame (x forward, y up, metres)
  headXf(R){ const g=this.g, q=this.P(R.head[0],R.head[1]); const hup=R.hup, right=[hup[1],-hup[0]];
    const sy=R.sq*this.hk, sx=this.hk/Math.sqrt(R.sq); g.setTransform(right[0]*PPM*sx,-right[1]*PPM*sx,hup[0]*PPM*sy,-hup[1]*PPM*sy,q[0],q[1]); }
  headPath(r,ox=0,oy=0){ const g=this.g; const k=r/HR; g.beginPath();
    for(let i=0;i<=72;i++){ const a=i/72*Math.PI*2; const ca=Math.cos(a), sa=Math.sin(a); const b=this.boil(300,i%36);
      // hand-drawn "egg-bean": wider cheeks toward the front, tapered rounded chin, flatter back of skull
      let [x,y,cm]=this.headXY(ca,sa,r);
      const chin=Math.exp(-Math.pow((a-5.45)/0.42,2)); y-=0.05*k*chin*cm; x+=0.02*k*chin*cm;
      const jaw=Math.exp(-Math.pow((a-5.9)/0.3,2)); x+=0.018*k*jaw*cm;
      x+=ox+b[0]*0.0009; y+=oy+b[1]*0.0009; i?g.lineTo(x,y):g.moveTo(x,y);} g.closePath(); }
  drawEar(){ const g=this.g, fm=this.facingMode();
    const one=(ex,ey,sx=1,tilt=-0.2)=>{
      g.fillStyle=INK; g.beginPath(); g.ellipse(ex-0.004*sx,ey-0.004,0.044*Math.abs(sx),0.055,tilt,0,7); g.fill();
      g.fillStyle='#ecd9bb'; g.beginPath(); g.ellipse(ex,ey,0.037*Math.abs(sx),0.048,tilt,0,7); g.fill();
      g.strokeStyle=INK; g.lineWidth=0.006; g.beginPath(); g.ellipse(ex+0.004*sx,ey,0.018*Math.abs(sx),0.026,tilt,0.6,4.6); g.stroke(); };
    if(fm==='front'){ one(-0.195,-0.012,0.82,-0.12); one(0.195,-0.012,-0.82,0.12); }
    else if(fm==='three_quarter'){ one(-0.165,-0.012,0.92,-0.18); one(0.185,-0.014,-0.55,0.14); }
    else one(-0.125,-0.012,1,-0.2); }
  drawHead(R,F){
    const g=this.g; g.save(); this.headXf(R);
    this.drawHairBack();
    if(this.facingMode()!=='side') this.drawEar();
    // rim crescent, ink body (thicker bottom-left), paper fill with dusk gradient
    g.fillStyle=RIM; this.headPath(HR*1.03,0.012,0.009); g.fill();
    g.fillStyle=INK; this.headPath(HR*1.045,-0.007,-0.008); g.fill();
    const gr=g.createRadialGradient(0.07,0.09,0.01,0.02,0.02,HR*1.25); gr.addColorStop(0,SKL); gr.addColorStop(0.5,PAPER); gr.addColorStop(1,SKD);
    g.fillStyle=gr; this.headPath(HR); g.fill();
    // hatching on the shadow side
    g.save(); this.headPath(HR); g.clip(); g.beginPath(); g.rect(-1,-1,2,2); g.ellipse(0.045,0.05,HR*0.93,HR*0.9,0,0,7,true); g.clip('evenodd'); g.beginPath(); g.rect(-1,-1,0.94,2); g.clip(); g.strokeStyle='rgba(40,28,40,0.55)'; g.lineWidth=0.0065; g.lineCap='round';
    for(let i=0;i<11;i++){ const x=-0.24+i*0.028, b=this.boil(400,i); g.beginPath(); g.moveTo(x+b[0]*0.001,-0.24); g.lineTo(x+0.14+b[1]*0.001,0.02); g.stroke(); }
    g.restore();
    g.strokeStyle=INK; g.lineWidth=0.005; this.headPath(HR); g.stroke();
    this.drawFace(F);
    if(this._ffx&&this._ffx.length) this.drawFaceFx(this._ffx,'under');
    this.drawHairFront();
    this.drawHeadwear();
    if(this._ffx&&this._ffx.length) this.drawFaceFx(this._ffx,'over');
    g.restore(); g.setTransform(1,0,0,1,0,0);
  }
  drawFace(F){
    const g=this.g, fm=this.facingMode(), fx=fm==='front'?0:(fm==='three_quarter'?0.022:0.058);
    g.lineCap='round'; g.lineJoin='round';
    // blush
    const bl=fm==='front'?[[0.095,0.95],[-0.095,0.95]]:[[fx+0.088,1],[fx-0.07,0.8]]; for(const [x,s] of bl){ const gr=g.createRadialGradient(x,-0.045,0,x,-0.045,0.034*s); gr.addColorStop(0,'rgba(240,110,110,'+(0.25+0.4*F.blush)*this.spec.face.blush+')'); gr.addColorStop(1,'rgba(240,110,110,0)'); g.fillStyle=gr; g.beginPath(); g.arc(x,-0.045,0.034*s,0,7); g.fill(); }
    const eyes=fm==='front'?[[0.064,0.02,1],[-0.064,0.02,1]]:fm==='three_quarter'?[[fx+0.06,0.02,1],[fx-0.058,0.02,0.94]]:[[fx+0.05,0.018,1],[fx-0.045,0.022,0.86]]; this.eyes=eyes;
    for(const [ex,ey,s] of eyes){
      // happy arc: the open eye squeezes shut while the ^ arc inks in (was a hard switch at happyArc 0.5)
      const ha=sstep(0.2,0.75,F.happyArc), w=0.027*F.eyeW*s, hh=0.04*F.eyeH*s*(1-F.blink*0.92)*(1-ha);
      if(ha>0.01){ g.save(); g.globalAlpha*=ha; g.strokeStyle=INK; g.lineWidth=0.012*s; g.beginPath(); g.moveTo(ex-w*1.1,ey-0.006); g.quadraticCurveTo(ex,ey+0.042*s,ex+w*1.1,ey-0.006); g.stroke(); g.restore(); if(ha>0.97) continue; }
      if(hh<0.006){ if(ha<=0.01){ g.strokeStyle=INK; g.lineWidth=0.009*s; g.beginPath(); g.moveTo(ex-w,ey-0.004); g.quadraticCurveTo(ex,ey-0.012,ex+w,ey-0.004); g.stroke(); } continue; }
      const gz=this._gaze; const gdx=gz?gz[0]:0, gdy=gz?gz[1]:0;
      // wide "surprised" eye (white + small pupil) crossfades with the normal eye (was a hard switch at pupil 0.5)
      const pu=sstep(0.2,0.8,F.pupil);
      // morph, no grey double image: the white grows in behind while the dark eye shrinks into the pupil
      if(pu>0.01){ g.save(); g.globalAlpha*=Math.min(1,pu*1.6); g.fillStyle='#fffaf0'; g.beginPath(); g.ellipse(ex,ey,w*1.15,hh,0,0,7); g.fill(); g.strokeStyle=INK; g.lineWidth=0.006; g.stroke(); g.restore(); }
      if(pu<0.99){ const kk=1-0.58*pu; this.eyeBody(ex+(fm==='front'?0:0.004)*pu,ey-0.002*pu,w*kk,hh*kk,s); }
      else { g.fillStyle=INK; g.beginPath(); g.ellipse(ex+(fm==='front'?0:0.004)+gdx*w*0.48,ey-0.002+gdy*hh*0.42,w*0.42,hh*0.4,0,0,7); g.fill(); }
      // lids: angry (top slanted down to inside), sad (top slanted down to outside)
      const side = ex>fx?1:-1;
      for(const [amt,dir] of [[F.lidAngry,1],[F.lidSad,-1]]){ if(amt<0.05) continue;
        const yIn=ey+hh*(1-1.2*amt), yOut=ey+hh*(1-1.2*amt)+dir*0.022*amt;
        const xin=ex-side*w*1.4, xout=ex+side*w*1.4;
        g.fillStyle=PAPER; g.beginPath(); g.moveTo(xin, dir>0?yIn:yOut+0.0); g.lineTo(xout, dir>0?yOut:yIn); g.lineTo(xout,ey+0.08); g.lineTo(xin,ey+0.08); g.closePath();
        g.save(); g.beginPath(); g.ellipse(ex,ey,w*1.25,hh*1.15,0,0,7); g.clip(); g.fillStyle=LID;
        g.beginPath(); g.moveTo(xin,(dir>0?yIn:yOut)); g.lineTo(xout,(dir>0?yOut:yIn)); g.lineTo(xout,ey+0.08); g.lineTo(xin,ey+0.08); g.closePath(); g.fill();
        g.strokeStyle=INK; g.lineWidth=0.008; g.beginPath(); g.moveTo(xin,(dir>0?yIn:yOut)); g.lineTo(xout,(dir>0?yOut:yIn)); g.stroke(); g.restore(); }
    }
    // brows
    const bst=this.spec.face.brows; if(bst!=='none') for(const [ex,ey,s] of eyes){ const bk=bst==='bushy'?1.7:bst==='thin'?0.5:1; const side=ex>fx?1:-1; const by=ey+0.062+F.browY;
      const inner=[ex-side*0.022*s, by+F.browSad*0.024-F.browAngry*0.03], outer=[ex+side*0.026*s, by-F.browSad*0.008+F.browAngry*0.012];
      g.fillStyle=INK; g.beginPath(); g.moveTo(inner[0],inner[1]); g.quadraticCurveTo((inner[0]+outer[0])/2,(inner[1]+outer[1])/2+0.012*bk,outer[0],outer[1]);
      g.quadraticCurveTo((inner[0]+outer[0])/2,(inner[1]+outer[1])/2+0.003,inner[0],inner[1]-0.008*bk); g.closePath(); g.fillStyle=this.spec.face.browColor||INK; g.fill(); }
    // mouth
    const mx=fm==='front'?0:fx+0.006, my=-0.078, mw=0.036*F.mouthW, cu=F.mouthCurve*0.018, op=F.mouthOpen*0.05; this._mouth=[mx,my,mw,op,cu];
    if(op<0.006){ g.strokeStyle=INK; g.lineWidth=0.009; g.beginPath(); g.moveTo(mx-mw,my+cu); g.quadraticCurveTo(mx,my-cu*1.4,mx+mw,my+cu); g.stroke(); }
    else { const mp=()=>{ g.beginPath(); g.moveTo(mx-mw,my+cu); g.quadraticCurveTo(mx,my+cu*0.2-op*0.15,mx+mw,my+cu); g.quadraticCurveTo(mx+mw*0.2,my-op*1.6-cu*0.6,mx-mw,my+cu); g.closePath(); };
      mp(); g.fillStyle='#4a1717'; g.fill(); g.save(); mp(); g.clip();
      g.fillStyle='#d9646c'; g.beginPath(); g.ellipse(mx,my-op*1.3,mw*0.6,op*0.6,0,0,7); g.fill();
      if(F.teeth>0.02){ g.fillStyle='#fffaf0'; g.fillRect(mx-mw,my+cu*0.2-op*0.15-0.004,mw*2,0.016*F.teeth); }
      g.restore(); mp(); g.strokeStyle=INK; g.lineWidth=0.008; g.stroke(); }
    // sweat drop
    if(F.sweat>0.03){ g.save(); g.globalAlpha=Math.min(1,F.sweat*1.4); g.fillStyle='#bfe3f2'; g.strokeStyle=INK; g.lineWidth=0.005;
      g.beginPath(); g.moveTo(-0.095,0.11); g.quadraticCurveTo(-0.075,0.075,-0.083,0.06); g.arc(-0.095,0.065,0.013,0,Math.PI,false); g.quadraticCurveTo(-0.11,0.08,-0.095,0.11); g.fill(); g.stroke(); g.restore(); }
    // tears (F.tears 0..1): streams from both eyes + a falling drop (animated by frame)
    if((F.tears||0)>0.03&&this.eyes){ g.save(); g.globalAlpha=Math.min(1,F.tears); const ph=((this.f||0)%18)/18;
      for(const [ex,ey,es] of this.eyes){ g.strokeStyle='#8fc9ec'; g.lineWidth=0.012*es; g.lineCap='round'; g.beginPath(); g.moveTo(ex,ey-0.03); g.quadraticCurveTo(ex+0.006,ey-0.07,ex-0.002,ey-0.1-0.02*F.tears); g.stroke();
        const dy=ey-0.1-0.07*ph; g.fillStyle='#bfe3f2'; g.strokeStyle=INK; g.lineWidth=0.004; g.beginPath(); g.moveTo(ex,dy+0.022); g.quadraticCurveTo(ex+0.013,dy,ex,dy-0.008); g.quadraticCurveTo(ex-0.013,dy,ex,dy+0.022); g.fill(); g.stroke(); }
      g.restore(); }
    this.drawFaceExtras(F);
  }
  drawHair(){ const g=this.g; g.fillStyle=INK;
    const tufts=[[-0.19,0.095,-0.262,0.06,-0.2,0.04],[-0.205,0.05,-0.258,0.0,-0.203,0.0],[-0.198,0.01,-0.236,-0.045,-0.185,-0.035]];
    tufts.forEach(([x0,y0,x1,y1,x2,y2],i)=>{ const b=this.boil(450,i); g.beginPath(); g.moveTo(x0,y0); g.quadraticCurveTo((x0+x1)/2,y0+0.006,x1+b[0]*0.0008,y1+b[1]*0.0008); g.quadraticCurveTo((x1+x2)/2+0.012,(y1+y2)/2+0.008,x2,y2); g.closePath(); g.fill(); }); }
  drawCap(){
    const g=this.g, r=HR*1.05, y0=HR*0.5;
    const a0=Math.asin(y0/r);
    g.beginPath(); g.moveTo(Math.cos(a0)*r, y0); g.ellipse(0,0,r,r*0.97,0,a0,Math.PI-a0,false); g.quadraticCurveTo(0,y0-0.025,Math.cos(a0)*r,y0); g.closePath();
    const gr=g.createLinearGradient(0.1,0.22,-0.12,0.08); gr.addColorStop(0,'#ffc95a'); gr.addColorStop(0.55,CAP); gr.addColorStop(1,CAPD);
    g.fillStyle=gr; g.fill(); g.strokeStyle=INK; g.lineWidth=0.008; g.stroke();
    // seams + button
    g.lineWidth=0.004; g.beginPath(); g.moveTo(0.0,r*0.97); g.quadraticCurveTo(0.05,0.15,0.06,y0-0.012); g.moveTo(0.0,r*0.97); g.quadraticCurveTo(-0.07,0.15,-0.09,y0-0.006); g.stroke();
    g.fillStyle=CAP; g.beginPath(); g.ellipse(0,r*0.98,0.016,0.011,0,0,7); g.fill(); g.lineWidth=0.005; g.stroke();
    // brim (adapts to facing: centered curved brim in front, shorter in three_quarter)
    const fm=this.facingMode();
    if(fm==='front'){
      g.beginPath(); g.moveTo(-r*0.92,y0-0.002); g.quadraticCurveTo(0,y0-0.068,r*0.92,y0-0.002); g.quadraticCurveTo(0,y0-0.024,-r*0.92,y0-0.002); g.closePath();
      g.fillStyle=CAPD; g.fill(); g.lineWidth=0.008; g.stroke();
    } else {
      const bk=fm==='three_quarter'?0.78:1.0;
      g.beginPath(); g.moveTo(Math.cos(a0)*r*0.86,y0-0.002); g.quadraticCurveTo(r*(0.9+0.35*bk),y0+0.004,r*(0.92+0.6*bk),y0-0.03); g.quadraticCurveTo(r*(0.9+0.6*bk),y0-0.048,r*(0.88+0.42*bk),y0-0.044); g.quadraticCurveTo(r*(0.85+0.2*bk),y0-0.038,Math.cos(a0)*r*0.8,y0-0.028); g.closePath();
      g.fillStyle=CAPD; g.fill(); g.lineWidth=0.008; g.stroke();
    }
    // rim highlight on cap top-right
    g.strokeStyle=RIM; g.lineWidth=0.007; g.beginPath(); g.ellipse(0,0,r*0.93,r*0.9,0,0.7,1.25); g.stroke();
  }
  face(w){ return blendFace(w); }
  fxBurst(p,t,id,n=9,r0=0.09,r1=0.22){ if(t<0||t>1) return; const a=1-t;
    for(let i=0;i<n;i++){ const ang=i/n*Math.PI*2+h(id+i)*0.5; const rA=lerp(r0,r1,Math.min(1,t*1.6))*(0.8+0.4*h(id*3+i)), rB=rA+0.09*a*(0.7+0.6*h(i+id));
      this.stroke([[p[0]+Math.cos(ang)*rA,p[1]+Math.sin(ang)*rA],[p[0]+Math.cos(ang)*rB,p[1]+Math.sin(ang)*rB]],[0.004,0.016*a+0.004],INK,id+i*7); } }
  fxStar(p,s,id,col='#ffd25e'){ const g=this.g, q=this.P(p[0],p[1]); g.save(); g.translate(q[0],q[1]); g.rotate(h(id)*1.5); g.beginPath();
    for(let i=0;i<8;i++){ const r=(i%2?0.35:1)*s*PPM; const a=i/8*Math.PI*2; i?g.lineTo(Math.cos(a)*r,Math.sin(a)*r):g.moveTo(r,0);} g.closePath(); g.fillStyle=col; g.fill(); g.lineWidth=3; g.strokeStyle=INK; g.stroke(); g.restore(); }
  speedLines(R,dir,amt,id){ if(amt<0.05) return; for(let i=0;i<6;i++){ const y=R.hip[1]+(-0.05+i*0.09)+ (h(i+id)-0.5)*0.05; const x0=R.hip[0]-0.25-h(i*3+id)*0.3; const L=(0.35+h(i+9)*0.4)*amt;
      this.stroke([[x0,y],[x0-L,y]],[0.012*amt,0.002],INK,900+i,{alpha:0.75}); } }
  puff(p,r,id,a=1){ this.blob(p,r*1.1,INK,id,{alpha:a}); this.blob(p,r,'#efe1c9',id+1,{alpha:a}); }
  smear(cur,prev,w,id,far){ const d=Math.hypot(cur[0]-prev[0],cur[1]-prev[1]); if(d<0.07) return;
    this.stroke([prev,[(prev[0]+cur[0])/2,(prev[1]+cur[1])/2],cur],[0.002,w*0.55,w],far?FAR:INK,id,{alpha:0.85}); }


  // ================= CLOTHING (flat inked 2D, follows the rig) =================
  // closed hand-inked shape through world points (smoothed with midpoint quadratics, line-boiled)
  shapePath(pts,id){ const g=this.g; const P=pts.map((p,i)=>{const q=this.P(p[0],p[1]); const b=this.boil(id,i); return [q[0]+b[0]*0.7,q[1]+b[1]*0.7];});
    const n=P.length; g.beginPath(); if(pts.sharp){ g.moveTo(P[0][0],P[0][1]); for(let i=1;i<n;i++) g.lineTo(P[i][0],P[i][1]); g.closePath(); return; } const m0=[(P[n-1][0]+P[0][0])/2,(P[n-1][1]+P[0][1])/2]; g.moveTo(m0[0],m0[1]);
    for(let i=0;i<n;i++){ const a=P[i], b=P[(i+1)%n]; g.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2); } g.closePath(); }
  shapeHalo(pts,id,w=0.022){ const g=this.g; g.save(); g.globalCompositeOperation='destination-out'; this.shapePath(pts,id); g.fillStyle='#000'; g.fill(); g.lineJoin='round'; g.lineWidth=w*PPM; g.strokeStyle='#000'; g.stroke(); g.restore(); }
  shapeFill(pts,fill,id,{line=INK,lw=0.0075,rim=true,shade=null}={}){ const g=this.g;
    if(rim){ g.save(); g.translate(0.008*PPM,-0.006*PPM); this.shapePath(pts,id); g.fillStyle=RIM; g.fill(); g.restore(); }
    this.shapePath(pts,id); g.fillStyle=fill; g.fill();
    if(shade){ g.save(); this.shapePath(pts,id); g.clip(); shade(g); g.restore(); }
    this.shapePath(pts,id); g.lineJoin='round'; g.lineWidth=lw*PPM; g.strokeStyle=line; g.stroke(); }
  // hatch inside a clip (world-space dir), for cloth shadow sides
  hatchIn(g,c,r,id,col='rgba(20,14,30,0.42)',n=6){ const q=this.P(c[0],c[1]); g.strokeStyle=col; g.lineWidth=0.006*PPM; g.lineCap='round';
    for(let i=0;i<n;i++){ const b=this.boil(id,i); const x=q[0]+(-n/2+i)*0.022*PPM+b[0]; g.beginPath(); g.moveTo(x-r*PPM*0.5,q[1]+r*PPM); g.lineTo(x+r*PPM*0.5,q[1]-r*PPM); g.stroke(); } }
  flutter(R,Rp,Rpp,amp=1){ // secondary motion: drag opposite to velocity + a little wave
    if(!Rp) return [0,0]; const v=[R.hip[0]-Rp.hip[0],R.hip[1]-Rp.hip[1]]; const a=Rpp?[v[0]-(Rp.hip[0]-Rpp.hip[0]),v[1]-(Rp.hip[1]-Rpp.hip[1])]:[0,0];
    const sp=Math.hypot(v[0],v[1]); const k=Math.min(1,sp/0.06);
    return [clamp(-v[0]*0.55-a[0]*2.0,-0.05,0.05)*amp, clamp(-v[1]*0.55-a[1]*2.0+0.01*k*Math.sin(this.f*1.7),-0.04,0.05)*amp]; }
  teeL(R){ const up=R.up, rt=[up[1],-up[0]], sq=R.sq, H=R.hip; const tw=this.tw, ty=this.ty; return (x,y)=>[H[0]+rt[0]*x*tw+up[0]*y*ty*sq, H[1]+rt[1]*x*tw+up[1]*y*ty*sq]; }
  teePts(R,fl){ const L0=this.teeL(R), dr=this.topDrop, fa=this.topFlare; const L=(x,y)=>L0(x*(y<0.12?1+fa*(0.12-y)/0.2:1), y<0?y-dr:y); const w=(x,y,k)=>{const p=L(x,y); return [p[0]+fl[0]*k, p[1]+fl[1]*k];};
    return [L(-0.032,0.314),L(-0.084,0.292),L(-0.104,0.215),L(-0.1,0.1),w(-0.11,-0.05,0.9),w(-0.055,-0.074,1.1),w(0.02,-0.08,1.2),w(0.082,-0.068,1),w(0.118,-0.046,0.8),L(0.12,0.09),L(0.106,0.215),L(0.08,0.292),L(0.038,0.312),L(0.004,0.292)]; }
  tee(R,fl,halo){ const pts=this.teePts(R,fl); if(halo){ this.shapeHalo(pts,800,0.016); return; }
    const L=this.teeL(R), g=this.g;
    this.shapeFill(pts,TEE,800,{shade:(g)=>{
      // body shading: cool shadow on the back side, warm bounce on the front
      const a=this.P(...L(-0.1,0.1)), b=this.P(...L(0.1,0.1)); const gr=g.createLinearGradient(a[0],a[1],b[0],b[1]);
      gr.addColorStop(0,TEED); gr.addColorStop(0.42,TEE); gr.addColorStop(0.85,TEEL); gr.addColorStop(1,TEEX); g.fillStyle=gr; g.fillRect(0,0,CW,CH);
      const pat=this.spec.clothes.top.pattern||{}; if(pat.stripes) this.stripesIn(g,L,pat.stripes); if(pat.dots) this.dotsIn(g,L,pat.dots); if(pat.panel) this.panelIn(g,L);
      this.hatchIn(g,L(-0.06,0.12),0.07,810,'rgba(14,16,40,0.45)',4);
      // vyshyvanka stripe near the hem: red band + black/cream diamond ornament
      if(pat.band){ const fl2=[fl[0]*0.9,fl[1]*0.9]; const band=(y0,y1,col)=>{ g.beginPath(); const p=[L(-0.13,y0),L(0.13,y0),L(0.13,y1),L(-0.13,y1)].map((p,i)=>this.P(p[0]+(i<2?fl2[0]:fl2[0])*(1-y0*4),p[1]+fl2[1]*(1-y0*4))); g.moveTo(...p[0]); for(const q of p) g.lineTo(...q); g.closePath(); g.fillStyle=col; g.fill(); };
      band(-0.04,0.03,ORN); band(-0.04,-0.032,INK); band(0.022,0.03,INK);
      for(let i=0;i<7;i++){ const x=-0.096+i*0.034; const c=L(x,-0.005); const q=this.P(c[0]+fl2[0]*1.05,c[1]+fl2[1]*1.05); const s=0.015*PPM;
        g.fillStyle=i%2?INK:CREAM; g.beginPath(); g.moveTo(q[0],q[1]-s); g.lineTo(q[0]+s,q[1]); g.lineTo(q[0],q[1]+s); g.lineTo(q[0]-s,q[1]); g.closePath(); g.fill(); } }
      // chest emblem: tiny mustard sun-flower stitch (Ukrainian folk motif)
      if(pat.emblem) this.emblem(g,L,R,pat.emblem);
      if(false){ const e=this.P(...L(0.045,0.19)); g.save(); g.translate(e[0],e[1]); g.rotate(-Math.atan2(R.up[0],R.up[1])); g.strokeStyle=CAP; g.lineWidth=0.006*PPM; g.lineCap='round';
      for(let i=0;i<8;i++){ const a=i/8*Math.PI*2; g.beginPath(); g.moveTo(Math.cos(a)*0.008*PPM,Math.sin(a)*0.008*PPM); g.lineTo(Math.cos(a)*0.02*PPM,Math.sin(a)*0.02*PPM); g.stroke(); }
      g.fillStyle=ORN; g.beginPath(); g.arc(0,0,0.007*PPM,0,7); g.fill(); g.restore(); }
    }});
    // ink folds
    const fol=(a,b,c,id,w=0.006)=>this.stroke([a,b,c],[0.0015,w,0.0015],INK,id,{alpha:0.85});
    fol(L(0.09,0.205),L(0.06,0.16),L(0.035,0.135),820); fol(L(-0.085,0.205),L(-0.06,0.17),L(-0.045,0.15),821,0.005);
    fol(L(-0.02,-0.05),L(-0.012,-0.02),L(-0.01,-0.0),822,0.005);
    // collar
    this.stroke([L(-0.032,0.31),L(0.0,0.288),L(0.036,0.308)],[0.006,0.013,0.006],TEED,823); this.stroke([L(-0.032,0.31),L(0.0,0.288),L(0.036,0.308)],[0.003,0.006,0.003],INK,824);
  }
  boneFrame(a,b){ const d=[b[0]-a[0],b[1]-a[1]], l=Math.hypot(d[0],d[1])||1; const u=[d[0]/l,d[1]/l], n=[-u[1],u[0]]; return (s,t)=>[a[0]+u[0]*s+n[0]*t, a[1]+u[1]*s+n[1]*t]; }
  sleevePts(R,side,fl){ const sh=R.sh, el=side==='L'?R.elbL:R.elbR; const F=this.boneFrame(sh,el);
    const o=(s,t,k)=>{const p=F(s,t); return [p[0]+fl[0]*k,p[1]+fl[1]*k];};
    return [F(-0.05,0.0),F(-0.03,0.05),o(0.1,0.058,0.7),o(0.125,0.05,1),o(0.13,0.0,1.1),o(0.122,-0.05,1),o(0.1,-0.056,0.7),F(-0.03,-0.05)]; }
  sleeve(R,side,fl,far,mode){ const pts=this.sleevePts(R,side,fl); if(mode==='halo'){ this.shapeHalo(pts,830+(far?20:0),0.02); return; }
    const el=side==='L'?R.elbL:R.elbR; const F=this.boneFrame(R.sh,el);
    this.shapeFill(pts,far?TEEF:TEE,830+(far?20:0),{line:far?FAR:INK,rim:!far,shade:(g)=>{ if(far) return;
      const a=this.P(...F(0,0.06)), b=this.P(...F(0,-0.06)); const gr=g.createLinearGradient(a[0],a[1],b[0],b[1]); gr.addColorStop(0,TEEL); gr.addColorStop(0.6,TEE); gr.addColorStop(1,TEED); g.fillStyle=gr; g.fillRect(0,0,CW,CH); }});
    // cuff ornament line + crease
    if((this.spec.clothes.top.pattern||{}).cuffs) this.stroke([F(0.1,0.056),F(0.106,0),F(0.1,-0.054)].map((p,i)=>[p[0]+fl[0]*0.8,p[1]+fl[1]*0.8]),[0.007,0.009,0.007],far?FORN:ORN,840+(far?20:0));
    if(!far) this.stroke([F(0.02,0.03),F(0.06,0.012),F(0.085,0.016)],[0.0015,0.005,0.0015],INK,845,{alpha:0.8});
  }
  shortsPts(R,side,fl){ const k=side==='L'?R.kneeL:R.kneeR; const F=this.boneFrame(R.hip,k); const o=(s,t,m)=>{const p=F(s,t); return [p[0]+fl[0]*m,p[1]+fl[1]*m];};
    const P=[F(-0.05,0.064),F(0.06,0.07),o(0.158,0.079,0.35),o(0.162,0.0,0.45),o(0.158,-0.079,0.35),F(0.06,-0.07),F(-0.05,-0.064)]; P.sharp=true; return P; }
  shorts(R,side,fl,far,mode){ const pts=this.shortsPts(R,side,fl); const id=860+(far?20:0); if(mode==='halo'){ this.shapeHalo(pts,id,0.02); return; }
    const k=side==='L'?R.kneeL:R.kneeR; const F=this.boneFrame(R.hip,k);
    this.shapeFill(pts,far?SHF:SH,id,{line:far?FAR:INK,rim:!far,shade:(g)=>{ if(far) return; this.hatchIn(g,F(0.05,-0.03),0.05,id+5,'rgba(30,18,30,0.4)',4); }});
    // rolled cuff band
    const cuff=[F(0.145,0.072),F(0.172,0.072),F(0.19,0.0),F(0.172,-0.072),F(0.145,-0.072),F(0.155,0.0)].map((p,i)=>[p[0]+fl[0]*0.7,p[1]+fl[1]*0.7]);
    this.stroke([F(0.132,0.076),F(0.136,0.0),F(0.132,-0.076)].map(p=>[p[0]+fl[0]*0.35,p[1]+fl[1]*0.35]),[0.0035,0.0045,0.0035],far?FAR:INK,id+3,{alpha:0.75}); void cuff;
    if(!far){ this.stroke([F(0.0,0.03),F(0.05,0.02),F(0.09,0.03)],[0.0015,0.005,0.0015],INK,id+7,{alpha:0.8}); }
  }
  hipBlock(R){ const L=this.teeL(R); const pts=[L(-0.092,0.05),L(0.104,0.05),L(0.1,-0.05),L(0.02,-0.085),L(-0.03,-0.085),L(-0.09,-0.05)]; pts.sharp=true; this.shapeFill(pts,SH,875,{rim:false}); }
  sneaker(ank,ang,id,far,mode){
    const ca=Math.cos(ang), sa=Math.sin(ang); const pt=(x,y)=>[ank[0]+x*ca-y*sa, ank[1]-0.018+x*sa+y*ca];
    const sole=[pt(-0.062,-0.013),pt(0.02,-0.015),pt(0.104,-0.012),pt(0.114,0.004),pt(0.1,0.012),pt(-0.064,0.012),pt(-0.07,0.0)];
    const upper=[pt(-0.058,0.008),pt(-0.062,0.045),pt(-0.042,0.072),pt(-0.012,0.078),pt(0.012,0.066),pt(0.05,0.044),pt(0.092,0.03),pt(0.11,0.012)];
    if(mode==='halo'){ this.shapeHalo(sole.concat([]),id,0.02); this.shapeHalo(upper,id+1,0.02); return; }
    this.shapeFill(upper,far?SNF:SN,id+1,{line:far?FAR:INK,rim:!far,shade:(g)=>{ if(far) return; this.hatchIn(g,pt(-0.03,0.03),0.03,id+9,'rgba(60,40,70,0.35)',3); }});
    this.shapeFill(sole,far?SNFS:SNS,id,{line:far?FAR:INK,lw:0.0065,rim:false});
    // accent swoosh, toe cap line, laces
    this.stroke([pt(-0.045,0.028),pt(0.0,0.022),pt(0.05,0.034)],[0.004,0.012,0.003],far?FACC:SNA,id+2);
    this.stroke([pt(0.06,0.012),pt(0.075,0.028),pt(0.1,0.022)],[0.003,0.004,0.003],far?FAR:INK,id+3,{alpha:0.8});
    for(let i=0;i<3;i++){ const p=pt(0.0+i*0.018,0.062-i*0.009); this.stroke([[p[0]-0.008,p[1]-0.006],[p[0]+0.008,p[1]+0.006]],[0.006,0.006],far?FLACE:LACE,id+4+i); }
    this.stroke([pt(-0.064,0.0),pt(0.1,0.0)],[0.004,0.004],far?FSOLE:ORN,id+8,{alpha:0.9});
  }

  // ================= CLOTHING (flat inked 2D, follows the rig) =================
  // closed hand-inked shape through world points (smoothed with midpoint quadratics, line-boiled)
  // ================= SPEC-DRIVEN PARTS =================
  headXY(ca,sa,r){ const sh=this.spec.head.shape;
    if(sh==='circle') return [ca*r, sa*r, 0.3];
    if(sh==='egg') return [ca*r*(sa>0?0.9:1.02), sa*r*(sa>0?1.1:0.98), 0.5];
    if(sh==='square'){ const e=0.88; return [Math.sign(ca)*Math.pow(Math.abs(ca),e)*r*1.0, Math.sign(sa)*Math.pow(Math.abs(sa),e)*r*(sa>0?0.9:0.97), 0.7]; }
    const fm=this.facingMode();
    if(fm==='front') return [ca*r*1.02, sa*r*(sa>0?0.95:1.01), 0.0];
    if(fm==='three_quarter') return [ca*r*1.02, sa*r*(sa>0?0.93:1.0), 0.35];
    if(sh==='tallOval') return [ca*r*0.84, sa*r*1.16, 0.6];
    if(sh==='wide') return [ca*r*1.12, sa*r*0.88, 0.4];
    return [ca*r*(ca>0?1.07:0.97), sa*r*(sa>0?0.93:1.0), 1]; } // bean (hero)
  lpath(pts){ const g=this.g, n=pts.length; g.beginPath(); g.moveTo((pts[n-1][0]+pts[0][0])/2,(pts[n-1][1]+pts[0][1])/2); for(let i=0;i<n;i++){ const a=pts[i], b=pts[(i+1)%n]; g.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2);} g.closePath(); }
  lfill(pts,fill,lw=0.007,line=INK){ const g=this.g; this.lpath(pts); g.fillStyle=fill; g.fill(); g.lineJoin='round'; g.lineWidth=lw; g.strokeStyle=line; g.stroke(); }
  lstroke(pts,w,col){ const g=this.g; g.lineCap='round'; g.lineJoin='round'; const path=()=>{ g.beginPath(); g.moveTo(pts[0][0],pts[0][1]); if(pts.length===3) g.quadraticCurveTo(pts[1][0],pts[1][1],pts[2][0],pts[2][1]); else for(const p of pts.slice(1)) g.lineTo(p[0],p[1]); };
    path(); g.lineWidth=w+0.013; g.strokeStyle=INK; g.stroke(); path(); g.lineWidth=w; g.strokeStyle=col; g.stroke(); }
  eyeBody(ex,ey,w,hh,s){ const g=this.g, st=this.spec.face.eyes, gz=this._gaze;
    const gx=gz?gz[0]:0, gy=gz?gz[1]:0, hasG=gz&&(Math.abs(gx)>0.06||Math.abs(gy)>0.06);
    if(hasG){ ex+=gx*0.013*s; ey+=gy*0.011*s; }
    if(st==='dot'){ g.fillStyle=INK; g.beginPath(); g.ellipse(ex,ey,w*0.66,Math.min(hh,w*0.85),0,0,7); g.fill(); g.fillStyle='#fffaf0'; g.beginPath(); g.arc(ex+w*(hasG?0.28*gx:0.22),ey+Math.min(hh,w)*(hasG?0.28*gy+0.12:0.3),w*0.17,0,7); g.fill(); return; }
    if(st==='button'){ g.fillStyle=INK; g.beginPath(); g.ellipse(ex,ey,w*1.08,hh*0.9,0,0,7); g.fill(); g.fillStyle='#fffaf0'; g.beginPath(); g.arc(ex+w*(hasG?0.36*gx:0.35),ey+hh*(hasG?0.32*gy+0.12:0.3),w*0.42,0,7); g.fill(); g.beginPath(); g.arc(ex-w*0.42,ey-hh*0.38,w*0.18,0,7); g.fill(); return; }
    if(hasG){
      // subtle white sclera behind shifted dark iris so gaze reads clearly at all distances
      g.fillStyle='#fffaf0'; g.beginPath(); g.ellipse(ex-gx*0.004*s,ey-gy*0.003*s,w*1.12,hh*1.04,0,0,7); g.fill();
      g.strokeStyle=INK; g.lineWidth=0.0055*s; g.stroke();
      g.save(); g.beginPath(); g.ellipse(ex-gx*0.004*s,ey-gy*0.003*s,w*1.1,hh*1.02,0,0,7); g.clip();
      const ix=ex+gx*w*0.38, iy=ey+gy*hh*0.34;
      g.fillStyle=INK; g.beginPath(); g.ellipse(ix,iy,w*0.76,hh*0.78,0,0,7); g.fill();
      g.fillStyle='#fffaf0'; g.beginPath(); g.ellipse(ix+w*0.24,iy+hh*0.26,w*0.24,hh*0.18,0,0,7); g.fill();
      g.restore();
    } else {
      g.fillStyle=INK; g.beginPath(); g.ellipse(ex,ey,w,hh,0,0,7); g.fill();
      g.fillStyle='#fffaf0'; g.beginPath(); g.ellipse(ex+w*0.35,ey+hh*0.38,w*0.34,hh*0.24,0,0,7); g.fill(); g.beginPath(); g.arc(ex-w*0.35,ey-hh*0.4,w*0.14,0,7); g.fill();
    }
    if(st==='sleepy'){ g.fillStyle=PAPER; g.fillRect(ex-w*1.5,ey+hh*0.08,w*3,hh*1.4); g.strokeStyle=INK; g.lineWidth=0.01*s; g.lineCap='round'; g.beginPath(); g.moveTo(ex-w*1.2,ey+hh*0.16); g.quadraticCurveTo(ex,ey+hh*0.34,ex+w*1.2,ey+hh*0.16); g.stroke(); } }
  drawFaceExtras(F){ const g=this.g, fx=this.view==='front34'?0.018:0.058, ex=this.spec.face.extras||[];
    if(ex.includes('freckles')){ g.fillStyle='rgba(150,80,50,0.8)'; for(const [cx,s] of [[fx+0.092,1],[fx-0.066,0.8]]) for(let i=0;i<5;i++){ const a=i*1.3; g.beginPath(); g.arc(cx+Math.cos(a)*0.021*s,-0.036+Math.sin(a)*0.013,0.0055,0,7); g.fill(); } }
    if(ex.includes('wrinkles')){ g.strokeStyle='rgba(40,28,40,0.72)'; g.lineWidth=0.0045; g.lineCap='round';
      for(const [x,y,sg] of [[fx+0.088,0.02,1],[fx-0.078,0.024,-1]]) for(let i=-1;i<=1;i++){ g.beginPath(); g.moveTo(x,y+i*0.011); g.lineTo(x+sg*0.024,y+i*0.02); g.stroke(); }
      g.beginPath(); g.moveTo(fx+0.062,-0.035); g.quadraticCurveTo(fx+0.08,-0.068,fx+0.066,-0.1); g.stroke(); g.beginPath(); g.moveTo(fx-0.046,-0.035); g.quadraticCurveTo(fx-0.064,-0.068,fx-0.054,-0.1); g.stroke();
      g.beginPath(); g.moveTo(fx-0.03,0.125); g.lineTo(fx+0.05,0.13); g.moveTo(fx-0.02,0.145); g.lineTo(fx+0.04,0.148); g.stroke(); }
    if(ex.includes('beard-stubble')){ g.save(); this.headPath(HR); g.clip(); g.fillStyle='rgba(60,50,80,0.2)'; g.beginPath(); g.ellipse(fx+0.02,-0.14,0.16,0.08,0,0,7); g.fill(); g.restore(); }
    // full beard / goatee: hair-coloured, inked, with a hole around the mouth so speech and smiles stay readable
    if(ex.includes('beard')||ex.includes('goatee')){ const c=this.spec.head.hair.beard||this.spec.head.hair.moustache||this.spec.head.hair.color, [mx,my,mw,op]=this._mouth||[fx+0.006,-0.078,0.036,0];
      const full=ex.includes('beard'); g.save(); g.beginPath();
      if(full){ g.moveTo(fx-0.14,-0.03); g.quadraticCurveTo(fx-0.15,-0.17,fx-0.05,-0.235); g.quadraticCurveTo(fx+0.03,-0.27,fx+0.11,-0.215); g.quadraticCurveTo(fx+0.17,-0.15,fx+0.165,-0.05);
        g.quadraticCurveTo(fx+0.12,-0.075,fx+0.07,-0.068); g.quadraticCurveTo(fx+0.0,-0.075,fx-0.06,-0.065); g.quadraticCurveTo(fx-0.11,-0.05,fx-0.14,-0.03); }
      else { g.moveTo(mx-0.04,-0.11); g.quadraticCurveTo(mx-0.045,-0.185,mx,-0.2); g.quadraticCurveTo(mx+0.045,-0.185,mx+0.04,-0.11); g.quadraticCurveTo(mx,-0.12,mx-0.04,-0.11); }
      g.closePath(); g.ellipse(mx,my-op*0.75,mw+0.016,op*0.85+0.02,0,0,7,true); g.fillStyle=c; g.fill('evenodd'); g.lineWidth=0.007; g.strokeStyle=INK; g.stroke();
      g.clip('evenodd'); g.strokeStyle=mix(c,'#000000',0.4); g.lineWidth=0.0045; g.lineCap='round';
      for(let i=0;i<(full?7:3);i++){ const x=(full?fx-0.1:mx-0.02)+i*(full?0.035:0.02), b=this.boil(450,i); g.beginPath(); g.moveTo(x,-0.12+b[0]*0.002); g.quadraticCurveTo(x+0.008,-0.17,x+0.002,-0.21+b[1]*0.002); g.stroke(); }
      g.restore(); }
    const mo=ex.includes('moustache')?1:ex.includes('moustache-small')?0.5:0;
    if(mo){ const c=this.spec.head.hair.moustache||this.spec.head.hair.color; const y=-0.056;
      const wing=sg=>{ const s=sg>0?1:0.8, X=v=>fx+0.006+sg*v*s; this.lfill([[fx+0.006,y+0.012],[X(0.05*mo+0.01),y+0.014],[X(0.09*mo+0.01),y-0.02*mo],[X(0.1*mo),y-0.1*mo],[X(0.075*mo),y-0.055*mo],[X(0.035),y-0.016]],c,0.006); };
      wing(-1); wing(1); }
    const gl=has(this.spec,'glasses'); if(gl){ g.strokeStyle=gl.color||INK; g.lineWidth=gl.tint?0.011:0.009; g.fillStyle=gl.tint||'rgba(225,240,255,0.22)';
      for(const [ex2,ey,s] of this.eyes){ g.beginPath(); if(gl.style==='square') g.rect(ex2-0.038*s,ey-0.031,0.076*s,0.062); else g.ellipse(ex2,ey,0.04*s,0.038,0,0,7); g.fill(); g.stroke(); }
      { const [a,b]=this.eyes; g.beginPath(); g.moveTo(a[0]-0.038,0.026); g.quadraticCurveTo((a[0]+b[0])/2,0.036,b[0]+0.035*b[2],0.028); g.stroke(); if(this.view!=='front34'){ g.beginPath(); g.moveTo(fx-0.08,0.03); g.lineTo(-0.115,0.035); g.stroke(); } }
      g.strokeStyle='rgba(255,255,255,0.85)'; g.lineWidth=0.006; g.beginPath(); g.moveTo(fx+0.058,0.038); g.lineTo(fx+0.074,0.022); g.stroke(); } }
  hairCapRegion(A,C,B){ const g=this.g, H=this.spec.head.hair; g.save(); g.beginPath(); g.moveTo(A[0],A[1]); g.quadraticCurveTo(C[0],C[1],B[0],B[1]); g.lineTo(-0.6,B[1]); g.lineTo(-0.6,0.7); g.lineTo(0.6,0.7); g.lineTo(0.6,A[1]); g.closePath(); g.clip();
    this.headPath(HR*1.035,0,0.004); g.fillStyle=H.color; g.fill(); g.lineWidth=0.008; g.strokeStyle=INK; g.stroke();
    g.strokeStyle=mix(H.color,'#000000',0.4); g.lineWidth=0.0045; g.lineCap='round'; for(let i=0;i<5;i++){ const a=0.9+i*0.42; g.beginPath(); g.moveTo(Math.cos(a)*HR*0.6,Math.sin(a)*HR*0.6+0.02); g.quadraticCurveTo(Math.cos(a+0.2)*HR*0.86,Math.sin(a+0.2)*HR*0.86,Math.cos(a+0.1)*HR*1.0,Math.sin(a+0.1)*HR*1.0); g.stroke(); }
    g.strokeStyle=RIM; g.lineWidth=0.007; g.beginPath(); g.ellipse(0,0.004,HR*1.0,HR*0.98,0,0.45,1.3); g.stroke(); g.restore();
    g.beginPath(); g.moveTo(A[0],A[1]); g.quadraticCurveTo(C[0],C[1],B[0],B[1]); g.lineWidth=0.007; g.strokeStyle=INK; g.stroke(); }
  drawHairBack(){ const g=this.g, H=this.spec.head.hair, st=has(this.spec,'headscarf')||(has(this.spec,'hat')||has(this.spec,'panama'))&&H.style==='short'?'none':H.style; const sw=this._hSway||[0,0]; g.save(); g.translate(sw[0],sw[1]); g.rotate(sw[0]*1.8);
    const wr=has(this.spec,'wreath'); if(wr){ const cols=wr.ribbons||['#d23a2e','#f3c04a','#2f62c4','#3f8a4a']; cols.forEach((c,i)=>{ const sw=Math.sin((this.f||0)*0.15+i)*0.015; const x0=-0.16+i*0.012, y0=0.09-i*0.012; this.lstroke([[x0,y0],[x0-0.08+sw,y0-0.2],[x0-0.1+sw*2,y0-0.4-i*0.035]],0.022,c); }); }
    if(st==='pigtails'){ const rib=H.ribbon||'#d23a2e'; for(const [x,y,a,s] of [[-0.17,-0.02,1.2,1.05],[-0.19,0.06,0.75,0.82]]){ g.save(); g.translate(x,y); g.rotate(a); this.lfill([[0,0.045],[-0.06,0.05],[-0.13,0.03],[-0.17,-0.01],[-0.13,-0.045],[-0.05,-0.045],[0,-0.04]].map(p=>[p[0]*s,p[1]*s]),H.color,0.008);
        g.strokeStyle=mix(H.color,'#000000',0.4); g.lineWidth=0.004; g.beginPath(); g.moveTo(-0.03*s,0); g.quadraticCurveTo(-0.09*s,0.012,-0.14*s,-0.005); g.stroke();
        g.fillStyle=rib; g.strokeStyle=INK; g.lineWidth=0.005; for(const sg of [-1,1]){ g.beginPath(); g.ellipse(-0.01,sg*0.026,0.024,0.015,sg*0.7,0,7); g.fill(); g.stroke(); } g.restore(); } }
    if(st==='bun'){ g.beginPath(); g.arc(-0.15,0.15,0.068,0,7); g.fillStyle=H.color; g.fill(); g.lineWidth=0.008; g.strokeStyle=INK; g.stroke(); }
    if(st==='twobuns'){ const tie=H.ribbon||'#e0463a'; for(const [x,y,r] of [[-0.13,0.2,0.07],[0.07,0.235,0.066]]){ g.beginPath(); g.arc(x,y,r,0,7); g.fillStyle=H.color; g.fill(); g.lineWidth=0.008; g.strokeStyle=INK; g.stroke();
        g.strokeStyle=mix(H.color,'#000000',0.4); g.lineWidth=0.004; g.beginPath(); g.arc(x,y,r*0.55,0.6,2.8); g.stroke(); g.strokeStyle=RIM; g.lineWidth=0.006; g.beginPath(); g.arc(x,y,r*0.86,-0.2,0.9); g.stroke(); }
      g.fillStyle=tie; g.strokeStyle=INK; g.lineWidth=0.005; for(const [x,y] of [[-0.1,0.15],[0.05,0.185]]){ g.beginPath(); g.ellipse(x,y,0.03,0.016,0.3,0,7); g.fill(); g.stroke(); } }
    if(st==='curls'){ const n=11; for(let i=0;i<n;i++){ const a=0.35+i/(n-1)*3.55, rr=HR*1.08, r=0.058+0.012*((i*5)%3); const x=Math.cos(a)*rr-0.01, y=Math.sin(a)*rr+0.01; if(y<-0.16) continue; g.beginPath(); g.arc(x,y,r,0,7); g.fillStyle=H.color; g.fill(); g.lineWidth=0.008; g.strokeStyle=INK; g.stroke();
        g.strokeStyle=mix(H.color,'#000000',0.45); g.lineWidth=0.004; g.beginPath(); g.arc(x,y,r*0.5,1.0,3.6); g.stroke(); } }
    if(st==='bob'){ this.lfill([[-0.04,0.19],[-0.2,0.13],[-0.24,-0.02],[-0.225,-0.16],[-0.12,-0.2],[-0.06,-0.1]],H.color,0.008); }
    const strands=(pts,n,dx)=>{ g.strokeStyle=mix(H.color,'#000000',0.4); g.lineWidth=0.0045; g.lineCap='round'; for(let i=0;i<n;i++){ g.beginPath(); pts.forEach((p,j)=>{ const q=[p[0]+i*dx,p[1]]; j?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]); }); g.stroke(); } };
    const tieAt=(x,y,a)=>{ g.fillStyle=H.ribbon||'#d23a2e'; g.strokeStyle=INK; g.lineWidth=0.005; g.beginPath(); g.ellipse(x,y,0.026,0.016,a,0,7); g.fill(); g.stroke(); };
    if(st==='ponytail'){ const sw2=Math.sin((this.f||0)*0.12)*0.012; this.lfill([[-0.15,0.17],[-0.25,0.15],[-0.31+sw2,0.03],[-0.32+sw2*1.6,-0.09],[-0.28+sw2*2,-0.17],[-0.255+sw2,-0.06],[-0.215,0.05],[-0.16,0.11]],H.color,0.008);
      strands([[-0.2,0.13],[-0.27,0.03],[-0.285,-0.1]],2,0.02); tieAt(-0.18,0.14,0.9); }
    if(st==='braid'){ for(let i=0;i<7;i++){ const u=i/6, x=-0.19-0.06*u+Math.sin((this.f||0)*0.1+u*2)*0.006*u, y=0.06-0.34*u, r=0.036-0.01*u; g.beginPath(); g.ellipse(x,y,r*1.05,r*0.82,(i%2?0.5:-0.5),0,7); g.fillStyle=H.color; g.fill(); g.lineWidth=0.007; g.strokeStyle=INK; g.stroke();
        g.strokeStyle=mix(H.color,'#000000',0.4); g.lineWidth=0.004; g.beginPath(); g.moveTo(x-r*0.6,y+(i%2?-1:1)*r*0.2); g.lineTo(x+r*0.6,y-(i%2?-1:1)*r*0.2); g.stroke(); }
      tieAt(-0.25,-0.3,0.3); this.lfill([[-0.26,-0.31],[-0.29,-0.38],[-0.25,-0.395],[-0.235,-0.33]],H.color,0.006); }
    if(st==='long'){ this.lfill([[0.0,0.21],[-0.17,0.17],[-0.25,0.02],[-0.26,-0.18],[-0.235,-0.34],[-0.1,-0.35],[-0.05,-0.2],[-0.04,-0.05]],H.color,0.008); strands([[-0.12,0.12],[-0.2,-0.05],[-0.2,-0.3]],3,0.03); }
    const hs=has(this.spec,'headscarf'); if(hs){ this.lfill([[-0.15,-0.05],[-0.32,-0.2],[-0.28,-0.28],[-0.1,-0.18]],hs.color||'#c0392b',0.008); }  g.restore(); }
  drawHairFront(){ const H=this.spec.head.hair, st=has(this.spec,'headscarf')?'none':H.style, g=this.g;
    if(st==='tufts') return this.drawHair();
    if(st==='short'){ this.hairCapRegion([0.15,0.205],[0.03,0.175],[-0.1,-0.03]); g.save(); this.headPath(HR*1.03,0,0.004); g.clip(); g.strokeStyle=mix(H.color,'#ffffff',0.28); g.lineWidth=0.005; for(let i=0;i<4;i++){ g.beginPath(); g.moveTo(0.11-i*0.05,0.235-i*0.01); g.quadraticCurveTo(0.0-i*0.06,0.2-i*0.03,-0.12-i*0.03,0.08-i*0.04); g.stroke(); } g.restore(); g.strokeStyle=mix(H.color,'#000000',0.5); g.lineWidth=0.006; g.beginPath(); g.moveTo(0.06,0.21); g.quadraticCurveTo(0.03,0.18,0.07,0.16); g.stroke(); }
    if(st==='bob'||st==='pigtails'){ this.hairCapRegion([0.205,0.075],[0.06,0.2],[-0.2,-0.05]); g.strokeStyle=INK; g.lineWidth=0.005; for(let i=0;i<3;i++){ const x=0.09+i*0.04; g.beginPath(); g.moveTo(x,0.175-i*0.02); g.lineTo(x+0.012,0.115-i*0.022); g.stroke(); } }
    if(st==='bun') this.hairCapRegion([0.165,0.13],[0.0,0.1],[-0.18,-0.06]);
    if(st==='twobuns') this.hairCapRegion([0.18,0.11],[0.02,0.12],[-0.19,-0.04]);
    if(st==='ponytail'||st==='braid') this.hairCapRegion([0.175,0.13],[0.02,0.135],[-0.19,-0.05]);
    if(st==='long'){ this.hairCapRegion([0.205,0.07],[0.07,0.19],[-0.2,-0.06]); g.strokeStyle=INK; g.lineWidth=0.005; for(let i=0;i<2;i++){ const x=0.1+i*0.045; g.beginPath(); g.moveTo(x,0.17-i*0.02); g.lineTo(x+0.014,0.11-i*0.022); g.stroke(); } }
    if(st==='spiky'){ this.hairCapRegion([0.16,0.165],[0.03,0.16],[-0.16,-0.0]); for(let i=0;i<6;i++){ const a=0.55+i*0.42, b0=a-0.17, b1=a+0.17, rr=HR*1.0, rt=HR*(1.3+0.06*((i*7)%3)), ta=a+0.12;
        g.beginPath(); g.moveTo(Math.cos(b0)*rr,Math.sin(b0)*rr); g.lineTo(Math.cos(ta)*rt,Math.sin(ta)*rt); g.lineTo(Math.cos(b1)*rr,Math.sin(b1)*rr); g.closePath(); g.fillStyle=H.color; g.fill(); g.lineWidth=0.007; g.strokeStyle=INK; g.lineJoin='round'; g.stroke(); }
      g.strokeStyle=RIM; g.lineWidth=0.005; g.beginPath(); g.arc(0,0,HR*1.05,0.5,1.2); g.stroke(); }
    if(st==='balding'){ g.save(); this.headPath(HR*1.035,0,0.004); g.clip(); g.beginPath(); g.ellipse(-0.205,0.03,0.11,0.1,0.25,0,7); g.fillStyle=H.color; g.fill(); g.lineWidth=0.008; g.strokeStyle=INK; g.stroke();
      g.strokeStyle=mix(H.color,'#000000',0.4); g.lineWidth=0.004; for(let i=0;i<3;i++){ g.beginPath(); g.moveTo(-0.15,0.09-i*0.035); g.lineTo(-0.11,0.075-i*0.035); g.stroke(); } g.restore();
      g.strokeStyle='rgba(255,255,255,0.55)'; g.lineWidth=0.008; g.lineCap='round'; g.beginPath(); g.arc(0.02,0.02,HR*0.82,1.05,1.55); g.stroke(); }
    if(st==='curls'){ this.hairCapRegion([0.17,0.15],[0.04,0.2],[-0.19,-0.04]); for(const [x,y,r] of [[0.16,0.16,0.036],[0.1,0.195,0.042],[0.03,0.215,0.045],[-0.05,0.22,0.045]]){ g.beginPath(); g.arc(x,y,r,0,7); g.fillStyle=H.color; g.fill(); g.lineWidth=0.007; g.strokeStyle=INK; g.stroke(); g.strokeStyle=RIM; g.lineWidth=0.005; g.beginPath(); g.arc(x,y,r*0.75,-0.4,0.8); g.stroke(); } }
    if(st==='oseledets'){ g.save(); this.headPath(HR); g.clip(); g.fillStyle='rgba(70,60,90,0.16)'; g.beginPath(); g.ellipse(-0.01,0.13,0.21,0.1,0,0,7); g.fill(); g.restore();
      this.lstroke([[0.03,0.205],[-0.13,0.25],[-0.205,0.08]],0.036,H.color); this.lstroke([[-0.205,0.08],[-0.235,-0.03],[-0.18,-0.07]],0.024,H.color);
      g.strokeStyle=RIM; g.lineWidth=0.006; g.beginPath(); g.moveTo(0.0,0.225); g.quadraticCurveTo(-0.1,0.25,-0.16,0.2); g.stroke(); } }
  drawHeadwear(){ const S=this.spec, g=this.g;
    if(has(S,'cap')) this.drawCap();
    const bn=has(S,'beanie'); if(bn){ const c=bn.color||'#c0392b', d=mix(c,'#000000',0.3);
      this.lfill([[-0.21,0.09],[-0.2,0.21],[-0.1,0.295],[0.03,0.31],[0.15,0.26],[0.21,0.09]],c,0.008);
      g.strokeStyle=d; g.lineWidth=0.005; for(let i=0;i<6;i++){ const x=-0.15+i*0.06; g.beginPath(); g.moveTo(x,0.12); g.quadraticCurveTo(x*0.9,0.21,x*0.55,0.28); g.stroke(); }
      this.lfill([[-0.215,0.06],[0.215,0.06],[0.212,0.13],[-0.212,0.13]],mix(c,'#000000',0.12),0.008);
      g.strokeStyle=d; g.lineWidth=0.004; for(let i=0;i<12;i++){ const x=-0.2+i*0.036; g.beginPath(); g.moveTo(x,0.066); g.lineTo(x,0.124); g.stroke(); }
      if(bn.pom!==false){ g.beginPath(); g.arc(0.0,0.325,0.045,0,7); g.fillStyle=bn.pomColor||'#f6efe2'; g.fill(); g.lineWidth=0.007; g.strokeStyle=INK; g.stroke(); g.strokeStyle=RIM; g.lineWidth=0.005; g.beginPath(); g.arc(0,0.325,0.034,-0.3,0.9); g.stroke(); }
      g.strokeStyle=RIM; g.lineWidth=0.007; g.beginPath(); g.moveTo(0.06,0.3); g.quadraticCurveTo(0.16,0.27,0.195,0.15); g.stroke(); }
    const bt=has(S,'beret'); if(bt){ const c=bt.color||'#2b2f4a'; g.save(); g.rotate(bt.tilt??-0.14);
      g.beginPath(); g.ellipse(-0.01,0.2,0.245,0.085,0,0,7); g.fillStyle=c; g.fill(); g.lineWidth=0.008; g.strokeStyle=INK; g.stroke();
      g.beginPath(); g.ellipse(-0.01,0.17,0.2,0.035,0,0,Math.PI); g.strokeStyle=mix(c,'#000000',0.4); g.lineWidth=0.005; g.stroke();
      g.beginPath(); g.moveTo(-0.01,0.282); g.lineTo(0.0,0.31); g.lineWidth=0.012; g.strokeStyle=INK; g.lineCap='round'; g.stroke();
      g.strokeStyle=RIM; g.lineWidth=0.006; g.beginPath(); g.ellipse(-0.01,0.2,0.22,0.07,0,-0.2,0.9); g.stroke(); g.restore(); }
    const hat=has(S,'hat'); if(hat){ const c=hat.color||'#4a3a32', b=hat.band||'#d23a2e';
      this.lfill([[-0.2,0.1],[-0.18,0.26],[-0.06,0.33],[0.1,0.31],[0.18,0.24],[0.2,0.1]],c,0.008);
      g.fillStyle=b; g.beginPath(); g.moveTo(-0.2,0.1); g.lineTo(0.2,0.1); g.lineTo(0.196,0.15); g.lineTo(-0.197,0.15); g.closePath(); g.fill();
      g.beginPath(); g.ellipse(0.01,0.1,0.33,0.045,-0.04,0,7); g.fillStyle=mix(c,'#000000',0.22); g.fill(); g.lineWidth=0.008; g.strokeStyle=INK; g.stroke();
      g.strokeStyle=RIM; g.lineWidth=0.007; g.beginPath(); g.moveTo(0.06,0.32); g.quadraticCurveTo(0.16,0.3,0.19,0.2); g.stroke(); }
    const pn=has(S,'panama'); if(pn){ const c=pn.color||'#e8dcae', b=pn.band||null;
      this.lfill([[-0.2,0.1],[-0.19,0.22],[-0.1,0.3],[0.04,0.315],[0.15,0.27],[0.2,0.1]],c,0.008);
      if(b){ g.fillStyle=b; g.beginPath(); g.moveTo(-0.2,0.105); g.lineTo(0.2,0.105); g.lineTo(0.199,0.145); g.lineTo(-0.199,0.145); g.closePath(); g.fill(); }
      g.strokeStyle=mix(c,'#000000',0.35); g.lineWidth=0.004; g.setLineDash([0.012,0.01]); for(const k of [0.17,0.21,0.25]){ g.beginPath(); g.moveTo(-0.19,k); g.quadraticCurveTo(0,k+0.06,0.19,k-0.01); g.stroke(); } g.setLineDash([]);
      this.lfill([[-0.205,0.11],[-0.29,0.02],[-0.24,0.0],[-0.12,0.035],[0.02,0.045],[0.17,0.035],[0.3,0.005],[0.33,0.03],[0.205,0.11]],mix(c,'#6e5a3a',0.18),0.008);
      g.strokeStyle=mix(c,'#000000',0.35); g.lineWidth=0.004; g.setLineDash([0.012,0.01]); g.beginPath(); g.moveTo(-0.25,0.03); g.quadraticCurveTo(0.02,0.075,0.3,0.03); g.stroke(); g.setLineDash([]);
      g.strokeStyle=RIM; g.lineWidth=0.007; g.beginPath(); g.moveTo(0.05,0.305); g.quadraticCurveTo(0.15,0.28,0.18,0.2); g.stroke(); }
    const sh2=has(S,'sunhat'); if(sh2){ const c=sh2.color||'#f0d9a0', b=sh2.band||'#d63a7a';
      g.save(); g.translate(0.0,0.0); g.rotate(sh2.tilt??0.08);
      this.lfill([[-0.17,0.12],[-0.15,0.24],[-0.05,0.29],[0.08,0.285],[0.16,0.23],[0.17,0.12]],c,0.008);
      g.fillStyle=b; g.beginPath(); g.moveTo(-0.17,0.12); g.lineTo(0.17,0.12); g.lineTo(0.168,0.17); g.lineTo(-0.169,0.17); g.closePath(); g.fill();
      this.lfill([[-0.17,0.12],[-0.36,0.06],[-0.46,0.0],[-0.4,-0.015],[-0.2,0.04],[0.0,0.06],[0.22,0.05],[0.44,0.03],[0.5,0.06],[0.4,0.11],[0.17,0.12]],mix(c,'#8a6a3a',0.12),0.008);
      g.strokeStyle=mix(c,'#000000',0.3); g.lineWidth=0.004; for(const k of [0.25,0.5,0.75]){ g.beginPath(); g.moveTo(-0.44+0.0*k,0.0); g.moveTo(-0.17-0.25*k,0.1-0.08*k); g.quadraticCurveTo(0.0,0.1-0.03*k,0.17+0.28*k,0.11-0.05*k); g.stroke(); }
      const fl=sh2.flower||'#f3c04a'; for(let i=0;i<5;i++){ const a=i*1.256; g.beginPath(); g.ellipse(-0.12+Math.cos(a)*0.03,0.15+Math.sin(a)*0.03,0.024,0.016,a,0,7); g.fillStyle=fl; g.fill(); g.lineWidth=0.004; g.strokeStyle=INK; g.stroke(); }
      g.beginPath(); g.arc(-0.12,0.15,0.014,0,7); g.fillStyle=b; g.fill(); g.stroke();
      g.strokeStyle=RIM; g.lineWidth=0.007; g.beginPath(); g.moveTo(0.06,0.28); g.quadraticCurveTo(0.14,0.26,0.16,0.19); g.stroke(); g.restore(); }
    const hs=has(S,'headscarf'); if(hs){ const c=hs.color||'#c0392b';
      g.save(); g.beginPath(); g.ellipse(0.0,0.012,HR*1.13,HR*1.11,0,0,7); g.ellipse(0.078,-0.016,0.158,0.152,0,0,7,true); g.fillStyle=c; g.fill('evenodd'); g.clip('evenodd');
      const dc=hs.dots||'#f6e7c8'; for(let i=0;i<30;i++){ const a=i*2.4, rr=0.05+((i*37)%17)/17*0.19; g.fillStyle=i%3?dc:'#f3c04a'; g.beginPath(); g.arc(Math.cos(a)*rr,Math.sin(a)*rr,0.012,0,7); g.fill(); }
      g.fillStyle='rgba(30,20,40,0.24)'; g.beginPath(); g.ellipse(-0.1,-0.07,0.2,0.16,0.5,0,7); g.fill(); g.restore();
      g.lineWidth=0.008; g.strokeStyle=INK; g.beginPath(); g.ellipse(0.0,0.012,HR*1.13,HR*1.11,0,0,7); g.stroke(); g.lineWidth=0.006; g.beginPath(); g.ellipse(0.078,-0.016,0.158,0.152,0,0,7); g.stroke();
      this.lfill([[0.06,-0.16],[0.12,-0.15],[0.11,-0.21],[0.06,-0.22]],c,0.006); this.lfill([[0.08,-0.21],[0.14,-0.31],[0.1,-0.32],[0.06,-0.22]],c,0.006);
      g.strokeStyle=RIM; g.lineWidth=0.008; g.beginPath(); g.ellipse(0,0.012,HR*1.08,HR*1.06,0,0.45,1.3); g.stroke(); }
    const cu=has(S,'curlers'); if(cu){ const cols=cu.colors||['#f49ac1','#7fc8f8','#f3c04a','#f49ac1','#7fc8f8'];   // hair curlers peeking out under the scarf / over the forehead
      const n=cols.length; for(let i=0;i<n;i++){ const a=(cu.a0??0.85)+i*((cu.a1??2.35)-(cu.a0??0.85))/(n-1), r=cu.r??0.172; const x=0.078+Math.cos(a)*r, y=-0.016+Math.sin(a)*r;
        g.save(); g.translate(x,y); g.rotate(a+Math.PI/2); g.beginPath(); g.roundRect(-0.044,-0.023,0.088,0.046,0.02); g.fillStyle=cols[i]; g.fill(); g.lineWidth=0.005; g.strokeStyle=INK; g.stroke();
        g.strokeStyle='rgba(0,0,0,0.35)'; g.lineWidth=0.003; for(const k of [-0.014,0,0.014]){ g.beginPath(); g.moveTo(k,-0.015); g.lineTo(k,0.015); g.stroke(); }
        g.fillStyle='rgba(255,255,255,0.55)'; g.fillRect(-0.028,0.004,0.05,0.006); g.restore(); } }
    const wr=has(S,'wreath'); if(wr){ const cols=wr.flowers||['#e0463a','#f3c04a','#e0463a','#5b7fd6','#f6efe2','#e0463a','#f3c04a','#e0463a'];
      for(let i=0;i<10;i++){ const a=0.2+i*0.3; const x=Math.cos(a)*HR*1.02, y=Math.sin(a)*HR*1.0+0.01; g.fillStyle='#3f7a3a'; g.strokeStyle=INK; g.lineWidth=0.004; g.beginPath(); g.ellipse(x+0.02,y-0.012,0.032,0.014,a,0,7); g.fill(); g.stroke(); }
      for(let i=0;i<8;i++){ const a=0.32+i*0.34; const x=Math.cos(a)*HR*1.03, y=Math.sin(a)*HR*1.01+0.015; const r=0.036+(i%2)*0.01;
        g.fillStyle=cols[i%cols.length]; g.strokeStyle=INK; g.lineWidth=0.005; for(let k=0;k<5;k++){ const b=k/5*Math.PI*2+i; g.beginPath(); g.ellipse(x+Math.cos(b)*r*0.5,y+Math.sin(b)*r*0.5,r*0.48,r*0.3,b,0,7); g.fill(); g.stroke(); }
        g.fillStyle='#f3c04a'; g.beginPath(); g.arc(x,y,r*0.24,0,7); g.fill(); g.stroke(); } } }
  // ---- tops ----
  emblem(g,L,R,kind){ const e=this.P(...L(0.045,0.19)); g.save(); g.translate(e[0],e[1]); g.rotate(-Math.atan2(R.up[0],R.up[1]));
    if(kind==='sun'){ g.strokeStyle=CAP; g.lineWidth=0.006*PPM; g.lineCap='round'; for(let i=0;i<8;i++){ const a=i/8*Math.PI*2; g.beginPath(); g.moveTo(Math.cos(a)*0.008*PPM,Math.sin(a)*0.008*PPM); g.lineTo(Math.cos(a)*0.02*PPM,Math.sin(a)*0.02*PPM); g.stroke(); } g.fillStyle=ORN; g.beginPath(); g.arc(0,0,0.007*PPM,0,7); g.fill(); }
    else if(kind==='star'){ g.beginPath(); for(let i=0;i<10;i++){ const r=(i%2?0.01:0.024)*PPM, a=i/10*Math.PI*2-Math.PI/2; i?g.lineTo(Math.cos(a)*r,Math.sin(a)*r):g.moveTo(Math.cos(a)*r,Math.sin(a)*r); } g.closePath(); g.fillStyle=CAP; g.fill(); g.lineWidth=0.004*PPM; g.strokeStyle=INK; g.stroke(); }
    else if(kind==='heart'){ const s=0.02*PPM; g.beginPath(); g.moveTo(0,s*0.9); g.bezierCurveTo(-s*1.4,-s*0.1,-s*0.5,-s*1.1,0,-s*0.35); g.bezierCurveTo(s*0.5,-s*1.1,s*1.4,-s*0.1,0,s*0.9); g.fillStyle=ORN; g.fill(); g.lineWidth=0.004*PPM; g.strokeStyle=INK; g.stroke(); }
    g.restore(); }
  stripesIn(g,L,col){ g.strokeStyle=typeof col==='string'?col:ORN; g.lineWidth=0.022*PPM; for(let y=-0.08;y<0.32;y+=0.06){ const a=this.P(...L(-0.25,y)), b=this.P(...L(0.25,y)); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); } }
  dotsIn(g,L,col){ g.fillStyle=typeof col==='string'?col:CREAM; for(let r=0;r<7;r++) for(let c=0;c<6;c++){ const p=this.P(...L(-0.11+c*0.045+(r%2)*0.022,-0.06+r*0.055)); g.beginPath(); g.arc(p[0],p[1],0.0085*PPM,0,7); g.fill(); } }
  panelIn(g,L){ const s=0.013*PPM; for(let i=0;i<7;i++){ const c=this.P(...L(0.046,0.272-i*0.027)); g.fillStyle=i%2?INK:ORN; g.beginPath(); g.moveTo(c[0],c[1]-s); g.lineTo(c[0]+s,c[1]); g.lineTo(c[0],c[1]+s); g.lineTo(c[0]-s,c[1]); g.closePath(); g.fill(); }
    for(const x of [0.022,0.07]){ const a=this.P(...L(x,0.29)), b=this.P(...L(x,0.085)); g.strokeStyle=ORN; g.lineWidth=0.005*PPM; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); } }
  topExtras(R,fl){ const T=this.spec.clothes.top, L0=this.teeL(R), dr=this.topDrop; const L=(x,y)=>L0(x,y<0?y-dr:y);
    if(T.type==='hoodie'){ const pk=[L(-0.03,0.07),L(0.09,0.07),L(0.105,-0.035),L(-0.05,-0.035)]; pk.sharp=true; this.shapeFill(pk,TEED,890,{rim:false,lw:0.006});
      this.stroke([L(0.02,0.29),L(0.03,0.22),L(0.026,0.16)],[0.005,0.005,0.007],T.shirt,891); this.stroke([L(0.055,0.29),L(0.066,0.22),L(0.064,0.17)],[0.005,0.005,0.007],T.shirt,892); }
    if(T.type==='jacket'){ const v=[L(-0.03,0.318),L(0.052,0.318),L(0.036,0.11)]; v.sharp=true; this.shapeFill(v,T.shirt,893,{rim:false,lw:0.005});
      if(T.tie){ const t=[L(0.006,0.3),L(0.03,0.3),L(0.032,0.17),L(0.019,0.135),L(0.005,0.17)]; t.sharp=true; this.shapeFill(t,T.tie,894,{rim:false,lw:0.005}); }
      this.stroke([L(-0.045,0.31),L(-0.012,0.22),L(0.036,0.11)],[0.004,0.008,0.004],INK,895); this.stroke([L(0.065,0.31),L(0.062,0.22),L(0.036,0.11)],[0.004,0.008,0.004],INK,896);
      for(let i=0;i<2;i++) this.blob(L(0.045,0.07-i*0.075),0.01,INK,897+i); this.stroke([L(0.036,0.11),L(0.04,-0.03)],[0.004,0.004],INK,899,{alpha:0.8}); }
    if(T.type==='vyshyvanka'){ this.stroke([L(-0.034,0.31),L(0.0,0.288),L(0.038,0.308)],[0.012,0.017,0.012],ORN,898); this.stroke([L(-0.034,0.31),L(0.0,0.288),L(0.038,0.308)],[0.003,0.005,0.003],INK,1898); } }
  longSleeve(R,side,fl,far,mode){ const T=this.spec.clothes.top; const el=side==='L'?R.elbL:R.elbR, hd=side==='L'?R.handL:R.handR; const id=930+(far?30:0);
    const F1=this.boneFrame(R.sh,el), F2=this.boneFrame(el,hd); const l2=Math.hypot(hd[0]-el[0],hd[1]-el[1]); const k=Math.sqrt(this.tw);
    const w1=0.054*k, w2=0.046*k, o=(p,m)=>[p[0]+fl[0]*m,p[1]+fl[1]*m];
    const pts=[F1(-0.05,0),F1(-0.03,w1),F1(0.1,w1),F2(0,w2*1.12),o(F2(l2-0.045,w2),0.5),o(F2(l2-0.04,-w2),0.5),F2(0,-w2*1.12),F1(0.1,-w1),F1(-0.03,-w1)];
    if(mode==='halo'){ this.shapeHalo(pts,id,0.02); return; }
    this.shapeFill(pts,far?TEEF:TEE,id,{line:far?FAR:INK,rim:!far,shade:(g)=>{ if(far) return; this.hatchIn(g,F2(l2*0.4,-0.02),0.045,id+5,'rgba(20,14,40,0.36)',3); }});
    const cuff=[F2(l2-0.065,w2),F2(l2-0.062,0),F2(l2-0.065,-w2)].map(p=>o(p,0.5));
    if((T.pattern||{}).cuffs) this.stroke(cuff,[0.012,0.014,0.012],far?FORN:ORN,id+7); else this.stroke(cuff,[0.003,0.0045,0.003],far?FAR:INK,id+7,{alpha:0.8});
    if(!far) this.stroke([F1(0.17,0.02),el,F2(0.05,0.022)],[0.0015,0.005,0.0015],INK,id+8,{alpha:0.7}); }
  topSleeve(R,side,fl,far,mode){ const t=this.spec.clothes.top.type; if(t==='none') return; if(t==='tee'||t==='dress') return this.sleeve(R,side,fl,far,mode); return this.longSleeve(R,side,fl,far,mode); }
  hood(R,fl=[0,0]){ const L=this.teeL(R), sx=fl[0]*1.8, sy=fl[1]*1.2; this.shapeFill([L(-0.03,0.3),L(-0.17+sx*0.6,0.31+sy),L(-0.27+sx,0.42+sy),L(-0.25+sx,0.56+sy),L(-0.1+sx*0.4,0.5+sy*0.5),L(0.02,0.36)],TEED,869,{}); }
  // ---- bottoms ----
  bottomLeg(R,side,fl,far,mode){ const t=this.spec.clothes.bottom.type; if(t==='shorts') return this.shorts(R,side,fl,far,mode); if(t==='trousers'||t==='sharovary') return this.legTube(R,side,fl,far,mode); }
  legTube(R,side,fl,far,mode){ const B=this.spec.clothes.bottom, bag=B.type==='sharovary'; const Kn=side==='L'?R.kneeL:R.kneeR, A=side==='L'?R.ankL:R.ankR, H=R.hip; const id=960+(far?30:0);
    const u1=norm(sub(Kn,H)), u2=norm(sub(A,Kn)), n1=[-u1[1],u1[0]], n2=[-u2[1],u2[0]], nk=norm(add(n1,n2)); const tw=Math.max(1,this.tw*0.85);
    const w0=(bag?0.105:0.07)*tw, w1=(bag?0.115:0.06)*tw, wm=(bag?0.12:0.056)*tw, w2=bag?0.05:0.055; const Ae=sub(A,mul(u2,bag?0.1:0.03)); const M=lerp2(Kn,Ae,0.55); const o=(p,k)=>[p[0]+fl[0]*k,p[1]+fl[1]*k];
    const pts=[add(H,mul(n1,w0)),add(Kn,mul(nk,w1)),o(add(M,mul(n2,wm)),0.3),o(add(Ae,mul(n2,w2)),0.5),o(sub(Ae,mul(n2,w2)),0.5),o(sub(M,mul(n2,wm)),0.3),sub(Kn,mul(nk,w1)),sub(H,mul(n1,w0))]; if(!bag) pts.sharp=true;
    if(mode==='halo'){ this.shapeHalo(pts,id,0.02); return; }
    this.shapeFill(pts,far?SHF:SH,id,{line:far?FAR:INK,rim:!far,shade:(g)=>{ if(far) return; this.hatchIn(g,lerp2(Kn,Ae,0.35),0.06,id+5,'rgba(30,18,30,0.38)',4); }});
    if(!far) this.stroke([lerp2(H,Kn,0.3),lerp2(H,Kn,0.8),lerp2(Kn,Ae,0.3)],[0.0015,0.005,0.0015],INK,id+7,{alpha:0.7});
    if(bag) for(let i=-1;i<=1;i++) this.stroke([add(Ae,mul(n2,i*0.03)),add(sub(Ae,mul(u2,0.06)),mul(n2,i*0.05))],[0.003,0.0015],far?FAR:INK,id+10+i,{alpha:0.85}); }
  skirt(R,fl){ const B=this.spec.clothes.bottom, T=this.spec.clothes.top, dress=T.type==='dress'; const col=dress?TEE:SH; const len=B.length||0.36, fla=B.flare??0.08; const L=this.teeL(R), up=R.up;
    let d=[-up[0]*0.35,-0.65-up[1]*0.35]; d=norm(d); const n=[-d[1],d[0]]; const top=L(0.01,0.06); const c=[top[0]+d[0]*len,top[1]+d[1]*len]; const hw=0.1*this.tw+fla; const o=(p,k)=>[p[0]+fl[0]*k,p[1]+fl[1]*k];
    const hb=[c[0]+n[0]*hw,c[1]+n[1]*hw], hf=[c[0]-n[0]*hw,c[1]-n[1]*hw]; const front=hb[0]>hf[0]?hb:hf, back=hb[0]>hf[0]?hf:hb;
    const pts=[L(-0.1,0.07),L(0.115,0.07),o(front,1.3),o(lerp2(front,back,0.33).map((v,i)=>v-(i?0.012:0)),1.5),o(lerp2(front,back,0.66).map((v,i)=>v-(i?0.008:0)),1.5),o(back,1.3)];
    const band=dress?(T.pattern||{}).band:B.band;
    this.shapeFill(pts,col,905,{shade:(g)=>{ const a=this.P(...L(-0.15,0)), b=this.P(...L(0.15,0)); const gr=g.createLinearGradient(a[0],a[1],b[0],b[1]); gr.addColorStop(0,dress?TEED:mix(SH,'#1a1430',0.4)); gr.addColorStop(0.5,col); gr.addColorStop(1,dress?TEEL:SHL); g.fillStyle=gr; g.fillRect(0,0,CW,CH);
      this.hatchIn(g,lerp2(back,top,0.4),0.08,906,'rgba(20,14,40,0.34)',5);
      if(band){ const A=this.P(...o(add(back,[0,0.04]),1.3)), Bp=this.P(...o(add(front,[0,0.04]),1.3)); g.strokeStyle=ORN; g.lineWidth=0.036*PPM; g.beginPath(); g.moveTo(...A); g.lineTo(...Bp); g.stroke();
        for(let i=0;i<=9;i++){ const q=[A[0]+(Bp[0]-A[0])*i/9,A[1]+(Bp[1]-A[1])*i/9]; const s=0.012*PPM; g.fillStyle=i%2?INK:CREAM; g.beginPath(); g.moveTo(q[0],q[1]-s); g.lineTo(q[0]+s,q[1]); g.lineTo(q[0],q[1]+s); g.lineTo(q[0]-s,q[1]); g.closePath(); g.fill(); } } }});
    this.stroke([L(0.03,0.0),lerp2(front,back,0.35)],[0.002,0.005],INK,907,{alpha:0.7}); this.stroke([L(-0.05,0.0),lerp2(front,back,0.75)],[0.002,0.005],INK,908,{alpha:0.7}); }
  // ---- shoes ----
  shoe(R,side,far,mode){ const t=this.spec.clothes.shoes.type, ank=side==='L'?R.ankL:R.ankR, ang=side==='L'?R.footAngL:R.footAngR, id=side==='L'?41:11;
    if(t==='sneakers') return this.sneaker(ank,ang,id,far,mode); if(t==='barefoot') return this.bareFoot(ank,ang,id,far,mode);
    if(t==='shoes') return this.flat(ank,ang,id,far,mode); if(t==='boots') return this.boot(R,side,ank,ang,id,far,mode); }
  bareFoot(ank,ang,id,far,mode){ const ca=Math.cos(ang), sa=Math.sin(ang); const pt=(x,y)=>[ank[0]+x*ca-y*sa, ank[1]-0.02+x*sa+y*ca];
    const up=[pt(-0.04,-0.004),pt(-0.045,0.03),pt(-0.015,0.045),pt(0.04,0.03),pt(0.085,0.018),pt(0.095,0.0)];
    if(mode==='halo'){ this.shapeHalo(up,id+1,0.02); return; }
    this.shapeFill(up,far?mix(PAPER,FAR,0.55):PAPER,id+1,{line:far?FAR:INK,rim:!far});
    for(let i=0;i<3;i++) this.stroke([pt(0.06+i*0.012,0.0),pt(0.062+i*0.012,0.012)],[0.004,0.003],far?FAR:INK,id+5+i); }
  flat(ank,ang,id,far,mode){ const ca=Math.cos(ang), sa=Math.sin(ang); const pt=(x,y)=>[ank[0]+x*ca-y*sa, ank[1]-0.018+x*sa+y*ca];
    const up=[pt(-0.05,-0.01),pt(-0.056,0.03),pt(-0.032,0.052),pt(0.02,0.042),pt(0.07,0.03),pt(0.1,0.012),pt(0.098,-0.01)];
    if(mode==='halo'){ this.shapeHalo(up,id+1,0.02); return; }
    this.shapeFill(up,far?SNF:SN,id+1,{line:far?FAR:INK,rim:!far}); this.stroke([pt(-0.056,-0.012),pt(0.1,-0.012)],[0.009,0.009],far?FAR:INK,id+2);
    if(!far) this.stroke([pt(0.0,0.036),pt(0.035,0.03)],[0.007,0.003],'rgba(255,250,240,0.7)',id+3); }
  boot(R,side,ank,ang,id,far,mode){ const Kn=side==='L'?R.kneeL:R.kneeR; const u=norm(sub(Kn,ank)), n=[-u[1],u[0]]; const ca=Math.cos(ang), sa=Math.sin(ang); const pt=(x,y)=>[ank[0]+x*ca-y*sa, ank[1]-0.018+x*sa+y*ca];
    const top=add(ank,mul(u,0.16)); const w=0.058*Math.max(1,this.tw*0.8);
    const pts=[add(top,mul(n,w)),add(top,mul(n,-w)),add(ank,mul(n,-0.05)),pt(0.065,0.045),pt(0.118,0.022),pt(0.12,-0.014),pt(-0.062,-0.016),pt(-0.064,0.03),add(ank,mul(n,0.052))]; pts.sharp=true;
    if(mode==='halo'){ this.shapeHalo(pts,id+1,0.02); return; }
    this.shapeFill(pts,far?SNF:SN,id+1,{line:far?FAR:INK,rim:!far,shade:(g)=>{ if(far) return; this.hatchIn(g,add(ank,mul(u,0.07)),0.05,id+9,'rgba(10,6,20,0.4)',3); }});
    this.stroke([pt(-0.064,-0.014),pt(0.12,-0.012)],[0.012,0.012],far?FAR:INK,id+2); this.stroke([add(top,mul(n,w*1.05)),add(top,mul(n,-w*1.05))],[0.014,0.014],far?FAR:mix(SN,'#000000',0.35),id+3);
    if(!far) this.stroke([add(add(ank,mul(u,0.13)),mul(n,-0.03)),add(add(ank,mul(u,0.035)),mul(n,-0.03))],[0.007,0.003],'rgba(255,240,220,0.5)',id+4); }
  // ---- accessories (world space) ----
  cape(R,fl){ const a=has(this.spec,'cape'), c=a.color||'#b8322a', len=a.length||0.6, L=this.teeL(R), H=R.hip;
    const pts=[L(0.05,0.335),L(-0.15,0.33),[H[0]-0.22+fl[0]*4,H[1]-len*0.45],[H[0]-0.34+fl[0]*5,H[1]-len*0.75+fl[1]*2],[H[0]-0.12+fl[0]*3,H[1]-len*0.8],[H[0]+0.02,H[1]-0.1]];
    this.shapeFill(pts,c,880,{shade:(g)=>this.hatchIn(g,[H[0]-0.15,H[1]-0.15],0.14,881,'rgba(20,10,30,0.4)',6)}); }
  capeTie(R){ const a=has(this.spec,'cape'), c=a.color||'#b8322a', L=this.teeL(R); this.stroke([L(-0.1,0.325),L(-0.02,0.315),L(0.05,0.31)],[0.016,0.018,0.016],c,1880); this.blob(L(0.05,0.305),0.016,mix(c,'#f3c04a',0.5),1881); }
  backpack(R){ const a=has(this.spec,'backpack'), c=a.color||'#3f7a3a', L=this.teeL(R); const p=[L(-0.08,0.28),L(-0.21,0.27),L(-0.25,0.1),L(-0.22,-0.01),L(-0.08,0.0)];
    this.shapeFill(p,c,884,{shade:(g)=>this.hatchIn(g,L(-0.17,0.1),0.08,885,'rgba(20,10,30,0.4)',4)}); this.stroke([L(-0.22,0.12),L(-0.16,0.13),L(-0.1,0.12)],[0.004,0.006,0.004],INK,886); }
  backpackStrap(R){ const a=has(this.spec,'backpack'), L=this.teeL(R); this.stroke([L(-0.05,0.31),L(0.03,0.22),L(0.01,0.08),L(-0.06,0.03)],[0.014,0.017,0.017,0.012],a.strap||mix(a.color||'#3f7a3a','#000000',0.25),887); }
  bag(R){ const a=has(this.spec,'bag'), c=a.color||'#8d5e31', L=this.teeL(R); this.stroke([L(0.05,0.3),L(-0.02,0.15),L(-0.11,0.03)],[0.013,0.013,0.013],mix(c,'#000000',0.3),888);
    const p=[L(-0.21,0.07),L(-0.06,0.07),L(-0.05,-0.1),L(-0.22,-0.1)]; p.sharp=true; this.shapeFill(p,c,889,{}); this.stroke([L(-0.21,0.03),L(-0.06,0.03)],[0.005,0.005],INK,1889); }
  scarf(R,fl){ const a=has(this.spec,'scarf'), c=a.color||'#d23a2e', L=this.teeL(R); const t0=L(-0.05,0.3), sw=Math.sin((this.f||0)*0.3)*0.01;
    this.shapeFill([t0,[t0[0]-0.08+fl[0]*4,t0[1]-0.04+fl[1]*2],[t0[0]-0.2+fl[0]*6,t0[1]-0.09+fl[1]*3+sw],[t0[0]-0.19+fl[0]*6,t0[1]-0.15+fl[1]*3+sw],[t0[0]-0.05+fl[0]*3,t0[1]-0.11],L(-0.02,0.26)],c,871,{});
    this.shapeFill([L(0.03,0.3),L(0.085,0.29),L(0.08,0.12),L(0.035,0.125)],c,872,{}); this.shapeFill([L(-0.065,0.34),L(0.075,0.345),L(0.08,0.28),L(-0.07,0.275)],c,870,{}); }
  sash(R,fl){ const a=has(this.spec,'sash'), c=a.color||'#c0262d', L=this.teeL(R); const p=[L(-0.115,0.055),L(0.13,0.055),L(0.132,-0.025),L(-0.118,-0.025)]; p.sharp=true; this.shapeFill(p,c,873,{});
    const k=L(0.115,0.01); for(const [dx,ln,id] of [[0.0,0.13,874],[0.03,0.1,2874]]){ const e=[k[0]+dx+fl[0]*3,k[1]-ln+fl[1]]; const pts=[[k[0]-0.012,k[1]],[k[0]+0.018,k[1]],[e[0]+0.02,e[1]],[e[0]-0.012,e[1]]]; pts.sharp=true; this.shapeFill(pts,c,id,{lw:0.006}); for(let i=0;i<3;i++) this.stroke([[e[0]-0.008+i*0.012,e[1]],[e[0]-0.01+i*0.012,e[1]-0.03]],[0.004,0.002],c,id+10+i); } this.stroke([L(-0.115,0.015),L(0.13,0.015)],[0.004,0.004],mix(c,'#000000',0.35),1874,{alpha:0.8}); }
  cane(R){ const a=has(this.spec,'cane'), c=a.color||'#8d5e31', h=R.handL; const g0=[h[0]+0.06,0.0], top=[h[0]-0.005,h[1]+0.035], mid=[(top[0]+g0[0])/2,(top[1]+g0[1])/2], hook=[top,[top[0]+0.035,top[1]+0.05],[top[0]+0.075,top[1]+0.015]];
    this.stroke([top,mid,g0],[0.028,0.028,0.026],INK,876); this.stroke(hook,[0.028,0.028,0.026],INK,878); this.stroke([top,mid,g0],[0.015,0.015,0.013],c,877); this.stroke(hook,[0.015,0.015,0.013],c,879); }

  applySquash(R, sqY){
    if(Math.abs(sqY-1)<0.004) return R;
    const sqX=1/Math.sqrt(sqY), cx=R.hip[0], py=Math.min(0,R.ankL[1]-0.03,R.ankR[1]-0.03);
    const xf=p=>[cx+(p[0]-cx)*sqX, py+(p[1]-py)*sqY];
    return Object.assign({},R,{hip:xf(R.hip),chest:xf(R.chest),sh:xf(R.sh),neck:xf(R.neck),head:xf(R.head),
      kneeL:xf(R.kneeL),ankL:xf(R.ankL),kneeR:xf(R.kneeR),ankR:xf(R.ankR),
      elbL:xf(R.elbL),handL:xf(R.handL),elbR:xf(R.elbR),handR:xf(R.handR),sq:R.sq*sqY});
  }
  draw(f, R, Rp, Rpp, emoW, blink, fx, cardCX){
    const S=this.spec; applyPalette(S); this.f=f; this.cx=cardCX;
    this._facing=(fx&&fx.facing)||R.facing||this.view||'side';
    // Gaze / lookAt: resolve explicit R.gaze, R.lookAt, or registered actor._lookRules deterministically at frame f
    this._gaze=null;
    let gazeVec=R.gaze||null, gazeW=1, gazeTarget=R.lookAt||null, gazeSoften=true;
    if(!gazeVec&&!gazeTarget&&this._lookRules&&this._lookRules.length){
      for(const lr of this._lookRules){
        const fd=lr.fade??6;
        if(f>=lr.f0-fd&&f<=lr.f1+fd){
          const w=Math.max(0,Math.min(1,(f-(lr.f0-fd))/Math.max(1,fd),((lr.f1+fd)-f)/Math.max(1,fd)))*(lr.strength??1);
          if(w>0.01){ gazeTarget=lr.target; gazeW=w; gazeSoften=lr.softenFacing!==false; }
        }
      }
    }
    if(!gazeVec&&gazeTarget){
      let tp=null;
      if(Array.isArray(gazeTarget)&&gazeTarget.length>=2) tp=[gazeTarget[0],gazeTarget[1],gazeTarget[2]||0];
      else if(gazeTarget.card){
        const cp=gazeTarget.card.position, pr=gazeTarget.man&&gazeTarget.man.prop;
        const eyeY=pr?(pr.LTH+pr.LSH+0.03+pr.LT+0.035+0.92*pr.HR):1.0;
        tp=[cp.x, eyeY, cp.z];
      } else if(gazeTarget.position&&typeof gazeTarget.position.x==='number'){
        tp=[gazeTarget.position.x, gazeTarget.position.y+0.04, gazeTarget.position.z];
      } else if(typeof gazeTarget.x==='number'){
        tp=[gazeTarget.x, gazeTarget.y??0.9, gazeTarget.z??0];
      }
      if(tp){
        const Fdir=R.F||(this._card&&this._card.scale&&this._card.scale.x<0?-1:1);
        const myX=Fdir*R.head[0], myY=R.head[1], myZ=(this._card?this._card.position.z:this._z)||0;
        const dx=(tp[0]-myX)*Fdir, dy=tp[1]-myY, dz=tp[2]-myZ;
        const horiz=Math.max(0.22,Math.hypot(dx,dz));
        const gx=clamp(dx/horiz,-1,1), gy=clamp(dy/Math.max(0.22,Math.hypot(horiz,dy)),-1,1);
        gazeVec=[gx,gy];
        if(gazeSoften&&this._facing==='side'&&(Math.abs(dz)>0.32||dx<-0.15)) this._facing='three_quarter';
      }
    }
    if(gazeVec){
      const gx=clamp(gazeVec[0],-1,1)*gazeW, gy=clamp(gazeVec[1],-1,1)*gazeW;
      this._gaze=[gx,gy];
      const dTilt=clamp(-gy*0.24,-0.20,0.20);
      if(Math.abs(dTilt)>0.002){
        const ha=R.ha+dTilt;
        R=Object.assign({},R,{ha,hup:[Math.sin(ha),Math.cos(ha)]});
      }
    }
    // automatic subtle elastic squash & stretch on jumps/landings + manual R.squash
    let sqTot=R.squash??1;
    if(this.life.squash&&Rp){
      const vy=R.hip[1]-Rp.hip[1], ay=Rpp?(R.hip[1]-2*Rp.hip[1]+Rpp.hip[1]):0;
      const nearG=Math.min(R.ankL[1],R.ankR[1])<0.07;
      let autoSq=1;
      if(nearG&&ay>0.012) autoSq=1-Math.min(0.16,ay*4.5);           // landing squash
      else if(vy>0.022) autoSq=1+Math.min(0.14,(vy-0.015)*2.4);    // takeoff stretch
      else if(vy<-0.025&&!nearG) autoSq=1+Math.min(0.10,(-vy-0.02)*1.6); // falling stretch
      sqTot*=autoSq;
    }
    R=this.breathe(this.applySquash(R,sqTot),f);
    // secondary motion sway for hair, ribbons, braids
    const hvx=Rp?(R.head[0]-Rp.head[0]):0, hvy=Rp?(R.head[1]-Rp.head[1]):0;
    const hspd=Math.min(1,Math.hypot(hvx,hvy)*18);
    this._hSway=[Math.max(-0.045,Math.min(0.045,-hvx*1.4+Math.sin(f*0.26)*0.008*hspd)), Math.max(-0.025,Math.min(0.025,-hvy*0.9+Math.cos(f*0.26)*0.004*hspd))];
    const g=this.g; g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,CW,CH);
    const T=S.clothes.top.type, B=S.clothes.bottom.type, lw=S.body.limbW, tp=S.body.taper;
    this.speedLines(R,1,fx.speed,f);
    // ghosts (smear frames) of previous poses on fast moves
    for(const [Q,al] of [[Rpp,0.12],[Rp,0.22]]){ if(!Q||fx.ghost<0.05) continue;
      this.stroke([Q.sh,Q.elbL,Q.handL],[0.03,0.03,0.02],INK,700,{alpha:al*fx.ghost}); this.stroke([Q.sh,Q.elbR,Q.handR],[0.03,0.03,0.02],FAR,710,{alpha:al*fx.ghost});
      this.stroke([Q.hip,Q.kneeL,Q.ankL],[0.035,0.035,0.02],INK,720,{alpha:al*fx.ghost}); }
    const fl=this.flutter(R,Rp,Rpp,1), flA=this.flutter(R,Rp,Rpp,1.4);
    if(has(S,'cape')) this.cape(R,fl);
    // far limbs (cool dark FAR ink, no rim, drawn first)
    if(Rp){ this.smear(R.handR,Rp.handR,0.05,610,true); }
    const FF=this.view!=='front34'; this.holding=!!R.hold;
    this.limb(R.hip,R.kneeR,R.ankR,0.042*lw,0.036*lw,0.022*lw*tp,10,FF); this.shoe(R,'R',FF);
    this.bottomLeg(R,'R',fl,FF);
    this.limb(R.sh,R.elbR,R.handR,0.034*lw,0.03*lw,0.018*lw*tp,20,FF); this.hand(R.handR,R.elbR,21,FF);
    this.topSleeve(R,'R',flA,FF);
    if(has(S,'backpack')) this.backpack(R);
    if(T!=='none') this.tee(R,fl,true);
    // near leg: clothing halo, ink leg, shoe, clothing
    this.bottomLeg(R,'L',fl,false,'halo');
    this.limb(R.hip,R.kneeL,R.ankL,0.046*lw,0.04*lw,0.024*lw*tp,40,false); this.shoe(R,'L',false);
    if(B==='shorts'||B==='trousers'||B==='sharovary') this.hipBlock(R); this.bottomLeg(R,'L',fl,false);
    if(B==='skirt'||T==='dress') this.skirt(R,fl);
    this.stroke([R.chest,R.neck],[0.03*lw,0.022*lw],INK,31);
    if(T!=='none'){ this.tee(R,fl,false); this.topExtras(R,fl); }
    if(has(S,'sash')) this.sash(R,fl); if(has(S,'backpack')) this.backpackStrap(R); if(has(S,'cape')) this.capeTie(R); if(has(S,'bag')) this.bag(R); if(has(S,'scarf')) this.scarf(R,fl);
    if(T==='hoodie') this.hood(R,fl);
    this.drawHead(R, this.lifeFace(this.face(emoW),f,blink));
    // near arm: sleeve halo, ink arm, (prop), hand, sleeve
    if(Rp){ this.smear(R.handL,Rp.handL,0.06,620,false); }
    this.topSleeve(R,'L',flA,false,'halo');
    this.limb(R.sh,R.elbL,R.handL,0.036*lw,0.032*lw,0.02*lw*tp,50,false); if(has(S,'cane')){ if(!R.hold) this.cane(R); else { const cc=has(S,'cane').color||'#6b4423', x0=R.hip[0]-0.55; this.stroke([[x0,0.018],[x0+0.42,0.016]],[0.016,0.016],INK,1890); this.stroke([[x0,0.022],[x0+0.42,0.02]],[0.01,0.01],cc,1891); this.stroke([[x0,0.02],[x0-0.03,0.05],[x0-0.07,0.045]],[0.012,0.012,0.01],INK,1892); } } this.hand(R.handL,R.elbL,51,false);
    this.topSleeve(R,'L',flA,false);
    // FX
    if(fx.bang>0){ const t=fx.bang; const p=[R.head[0]+0.2,R.head[1]+0.26]; this.g.globalAlpha=Math.min(1,(1-t)*3);
      this.stroke([[p[0]-0.012,p[1]+0.12],[p[0]-0.004,p[1]+0.05],[p[0],p[1]+0.02]],[0.04,0.03,0.012],INK,990); this.blob([p[0]+0.002,p[1]-0.03],0.017,INK,991); this.g.globalAlpha=1; }
    if(fx.slam!==null) this.fxBurst(fx.slamP,fx.slam,1300);
    if(fx.catch!==null) this.fxBurst(fx.catchP,fx.catch,1400,11,0.14,0.3);
    if(fx.sparkle>0){ for(let i=0;i<4;i++){ const a=i*1.7+f*0.08; this.fxStar([fx.sparkleP[0]+Math.cos(a)*(0.26+0.03*i),fx.sparkleP[1]+Math.sin(a)*0.22],0.035*fx.sparkle*(0.7+0.3*Math.sin(f*0.5+i)),1500+i); } }
    for(const d of (fx.dust||[])) this.puff(d.p,d.r,1600+d.i,d.a);
    if(this.life.footDust){
      for(const d of (R.dust||[])) this.puff(d.p,d.r,1700+(d.i||0),d.a);
      // auto dust puff when a foot hits the ground quickly
      if(Rp){ for(const [k,id] of [['ankL',1810],['ankR',1820]]){ const vy=R[k][1]-Rp[k][1]; if(R[k][1]<0.045&&vy<-0.025){ this.puff([R[k][0]-0.04,0.03],0.038,id,0.7); this.puff([R[k][0]+0.03,0.025],0.026,id+3,0.55); } } }
    }
  }
}
