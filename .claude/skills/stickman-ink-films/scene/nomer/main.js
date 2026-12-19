// scene/nomer/main.js — «Вона видалила його номер, але не його фото…» (room at dusk, 1 actor).
// Hybrid style: flat ink card in a volumetric 3D room. A hand-drawn phone-screen overlay (contact → gallery → lock screen →
// chat with typing/erasing) appears on the phone INSERT shots; on-screen title ribbons follow the storyboard.
import * as THREE from 'three';
import { rig, sstep } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { loadTiming } from '../../engine/timeline.js';
import { autoCamera, actorSubject, pointSubject, impactShake } from '../../engine/camera.js';
import { buildStory, CHAIR, TABLE_PHONE } from './story.js';
import { installProps } from '../../engine/props.js';
import { installCollisions } from '../../engine/collide.js';
import { EASE } from '../../engine/motion.js';

const SETTING='room';
const S=createStage({setting:SETTING, autoHaze:true});
const built=S.buildSetting(SETTING);
const WORLD={people:'none', animals:'none', air:'auto', dressing:'auto', timeOfDay:'evening', weather:'clear', seed:1, density:0.8, foreground:'auto', horizon:'city', crowd:0, sunbeams:false};
const world=S.buildWorld(WORLD);
const actors=await S.loadActors(['specs/vona.json']);
const T=await loadTiming(S.Q.get('vo')||'out/nomer_vo_timing.json',{seconds:30, ids:['hook','silence','msg','type','send','ask']});
const story=buildStory(actors.map(a=>({P:a.man.prop, M:a.man.spec.motion, spec:a.man.spec})), T);
const {B,E,TOTAL}=story;
actors.forEach((a,i)=>a.man.setLife({talk:null, faceFx:null}));
const ZS=[CHAIR.z];

// ---------- props: phone in her hand → face-down on the table → back in her hand ----------
installProps(S,actors);
const PUT=E.put1-3, PICK=E.pick;
const held=[actors[0].hold('phone',{hand:'L',from:-10,to:PUT,depth:0.08}), actors[0].hold('phone',{hand:'L',from:PICK,to:TOTAL+10,depth:0.08})];
const tablePhone=S.prop('phone',TABLE_PHONE[0],TABLE_PHONE[1]+0.007,TABLE_PHONE[2]-0.075,{ry:0.25});
tablePhone.rotation.x=Math.PI/2;                // screen down
const glow=new THREE.PointLight('#a9d4ff',0,1.6,1.6); glow.position.set(TABLE_PHONE[0],TABLE_PHONE[1]+0.03,TABLE_PHONE[2]); S.scene.add(glow);
const glowAt=f=>{ if(f<E.buzz-1||f>PICK+6) return 0; const a=EASE.out(Math.min(1,(f-E.buzz)/3)); const pulse=0.75+0.25*Math.cos((f-E.buzz)*0.5); return a*pulse*(f>PICK?1-(f-PICK)/6:1); };

installCollisions(S, actors, i=>story.actors[i].pose, {z:ZS});

// ---------- camera ----------
const AI=S.actorInfo;
const her=actorSubject(AI[0],CHAIR.x,CHAIR.z,{id:0});
const handAt=f=>{ const R=rig(story.actors[0].pose(f).p,actors[0].man.prop); return [R.handL[0]+0.02,R.handL[1]+0.06,CHAIR.z+0.1]; };
const phoneHook=pointSubject(handAt(E.photo),0.26), phoneTable=pointSubject(TABLE_PHONE,0.3), phoneLift=pointSubject(handAt(B.type+30),0.26), phoneEnd=pointSubject(handAt(E.freeze),0.34);
const cam=autoCamera([
  {at:0,            size:'INSERT', subj:phoneHook,  first:'push', move:'push', az:22, label:'hook: deletes the contact'},
  {at:E.photo+6,    size:'CU',     subj:her,        move:'push',  az:30, label:'her face, the sea photo'},
  {at:B.silence,    size:'WS',     subj:her,        move:'crane', az:-30, el:16, cut:'scene', carry:'slide', label:'room at dusk'},
  {at:E.look,       size:'MS',     subj:her,        move:'push',  az:-18, label:'looks at the window'},
  {at:E.buzz,       size:'INSERT', subj:phoneTable, move:'push',  az:24, cut:'insert', label:'3 a.m.: the screen flares'},
  {at:E.turn+10,    size:'MCU',    subj:her,        move:'push',  az:30, label:'she turns to the phone'},
  {at:E.lift,       size:'INSERT', subj:phoneLift,  move:'push',  az:34, label:'the notification'},
  {at:B.type,       size:'CU',     subj:her,        move:'push',  az:-26, cut:'reverse', label:'she hesitates'},
  {at:B.type+34,    size:'INSERT', subj:phoneLift,  move:'push',  az:-18, label:'types and erases'},
  {at:B.send,       size:'ECU',    subj:her,        move:'push',  az:30, cut:'reaction', label:'eyes'},
  {at:E.tap+14,     size:'INSERT', subj:phoneEnd,   move:'push',  az:38, label:'freeze: hand above the screen'},
],{total:TOTAL});
S.setCamera(cam.keys,{plan:cam.plan, people:cam.people});
if(cam.warn.length) console.warn('autoCamera:',cam.warn.join(' | '));

// ---------- overlay: phone screens + title ribbons (one 2D canvas over the post pass) ----------
const OV=document.createElement('canvas'); OV.width=S.W; OV.height=S.H; const g=OV.getContext('2d');
const SC=S.W/1080, INK='#211712', PAPER='#f6ead2';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const hash=(i,s=1)=>{ const x=Math.sin(i*127.1+s*311.7)*43758.5453; return x-Math.floor(x); };
function wobRect(x,y,w,h,r,f,seed){ const t=Math.floor(f/2.5), j=(k)=>(hash(k+seed*13,t)-0.5)*2.2*SC; g.beginPath();
  g.moveTo(x+r+j(1),y+j(2)); g.lineTo(x+w-r+j(3),y+j(4)); g.quadraticCurveTo(x+w,y,x+w+j(5),y+r); g.lineTo(x+w+j(6),y+h-r);
  g.quadraticCurveTo(x+w,y+h,x+w-r,y+h+j(7)); g.lineTo(x+r,y+h+j(8)); g.quadraticCurveTo(x,y+h,x+j(9),y+h-r); g.lineTo(x+j(10),y+r); g.quadraticCurveTo(x,y,x+r+j(1),y+j(2)); g.closePath(); }
function font(px,w=700,fam='"DejaVu Sans", sans-serif'){ g.font=`${w} ${Math.round(px)}px ${fam}`; }
function fitText(txt,maxW,px,w=700,fam){ font(px,w,fam); while(px>10&&g.measureText(txt).width>maxW){ px-=1; font(px,w,fam); } return px; }
function heart(x,y,s,col){ g.save(); g.translate(x,y); g.scale(s,s); g.beginPath(); g.moveTo(0,0.35); g.bezierCurveTo(-1.1,-0.35,-0.5,-1.05,0,-0.45); g.bezierCurveTo(0.5,-1.05,1.1,-0.35,0,0.35); g.fillStyle=col; g.fill(); g.restore(); }

// procedural photos for the gallery (the last one is the sea)
function photo(k,x,y,w,h){ g.save(); g.beginPath(); g.rect(x,y,w,h); g.clip();
  if(k===0){ const gr=g.createLinearGradient(0,y,0,y+h); gr.addColorStop(0,'#a8c7e8'); gr.addColorStop(1,'#e9dcc4'); g.fillStyle=gr; g.fillRect(x,y,w,h);   // city
    for(let i=0;i<7;i++){ g.fillStyle=['#b58f7a','#9b8aa8','#c9a46a','#8a9bb0'][i%4]; const bw=w*0.16, bh=h*(0.3+hash(i,3)*0.35); g.fillRect(x+i*w*0.145,y+h-bh,bw,bh); } }
  else if(k===1){ g.fillStyle='#e8d3b0'; g.fillRect(x,y,w,h); g.fillStyle='#c98b4a'; g.beginPath(); g.ellipse(x+w*0.5,y+h*0.62,w*0.26,h*0.2,0,0,7); g.fill();   // a cat
    g.beginPath(); g.arc(x+w*0.5,y+h*0.38,w*0.15,0,7); g.fill(); g.beginPath(); g.moveTo(x+w*0.38,y+h*0.3); g.lineTo(x+w*0.4,y+h*0.18); g.lineTo(x+w*0.46,y+h*0.27); g.moveTo(x+w*0.62,y+h*0.3); g.lineTo(x+w*0.6,y+h*0.18); g.lineTo(x+w*0.54,y+h*0.27); g.fill();
    g.fillStyle=INK; g.beginPath(); g.arc(x+w*0.45,y+h*0.37,w*0.012,0,7); g.arc(x+w*0.55,y+h*0.37,w*0.012,0,7); g.fill(); }
  else if(k===2){ g.fillStyle='#6f8f5a'; g.fillRect(x,y,w,h); g.fillStyle='#f3e2b0'; g.beginPath(); g.arc(x+w*0.5,y+h*0.5,w*0.22,0,7); g.fill();       // a coffee cup from above
    g.fillStyle='#6b3e22'; g.beginPath(); g.arc(x+w*0.5,y+h*0.5,w*0.17,0,7); g.fill(); heart(x+w*0.5,y+h*0.5,w*0.07,'#f3e2b0'); }
  else { const gr=g.createLinearGradient(0,y,0,y+h*0.62); gr.addColorStop(0,'#5b4f8f'); gr.addColorStop(0.55,'#e8856a'); gr.addColorStop(1,'#f8c27a'); g.fillStyle=gr; g.fillRect(x,y,w,h);   // sea at sunset
    g.fillStyle='#ffe2a0'; g.beginPath(); g.arc(x+w*0.62,y+h*0.6,w*0.1,0,7); g.fill();
    const sg=g.createLinearGradient(0,y+h*0.6,0,y+h); sg.addColorStop(0,'#4f6fa0'); sg.addColorStop(1,'#26385e'); g.fillStyle=sg; g.fillRect(x,y+h*0.6,w,h*0.4);
    g.strokeStyle='rgba(255,214,150,0.7)'; g.lineWidth=2.5*SC; for(let i=0;i<6;i++){ const yy=y+h*(0.64+i*0.05), ww=w*(0.18-i*0.02); g.beginPath(); g.moveTo(x+w*0.62-ww,yy); g.lineTo(x+w*0.62+ww,yy); g.stroke(); }
    g.fillStyle='#e9c9a0'; g.fillRect(x,y+h*0.86,w,h*0.14);
    // two stick silhouettes holding hands
    g.strokeStyle='#2a1d22'; g.fillStyle='#2a1d22'; g.lineWidth=4*SC; g.lineCap='round';
    for(const [px,hr] of [[0.34,0.05],[0.46,0.045]]){ const bx=x+w*px, by=y+h*0.86; g.beginPath(); g.arc(bx,by-h*0.25,w*hr,0,7); g.fill();
      g.beginPath(); g.moveTo(bx,by-h*0.2); g.lineTo(bx,by-h*0.09); g.moveTo(bx,by-h*0.09); g.lineTo(bx-w*0.03,by); g.moveTo(bx,by-h*0.09); g.lineTo(bx+w*0.03,by); g.stroke(); }
    g.beginPath(); g.moveTo(x+w*0.34,y+h*0.69); g.quadraticCurveTo(x+w*0.4,y+h*0.75,x+w*0.46,y+h*0.69); g.stroke();
    heart(x+w*0.4,y+h*0.47,w*0.035,'#ff9a9a'); }
  g.restore(); }

// screens: draw inside the screen rect (sx,sy,sw,sh), u = SC*phone scale
function statusBar(sx,sy,sw,u,time,dark){ font(18*u,800); g.fillStyle=dark?'#f2ecff':INK; g.textAlign='left'; g.textBaseline='middle'; g.fillText(time,sx+20*u,sy+26*u);
  g.strokeStyle=dark?'#f2ecff':INK; g.lineWidth=2*u; g.strokeRect(sx+sw-62*u,sy+18*u,32*u,15*u); g.fillStyle=dark?'#9fe3a8':'#4e9c5a'; g.fillRect(sx+sw-59*u,sy+21*u,18*u,9*u); }
function screenContact(f,sx,sy,sw,sh,u){ g.fillStyle='#faf4e6'; g.fillRect(sx,sy,sw,sh); statusBar(sx,sy,sw,u,'23:47');
  const del=f>=E.delTap+5, k=del?EASE.out(clamp((f-E.delTap-5)/10,0,1)):0;
  font(26*u,900); g.fillStyle=INK; g.textAlign='center'; g.fillText('Контакти',sx+sw/2,sy+70*u);
  g.save(); g.globalAlpha*=1-k; g.translate(-k*sw*0.25,0);
  g.fillStyle='#d97b8a'; g.strokeStyle=INK; g.lineWidth=3*u; g.beginPath(); g.arc(sx+sw/2,sy+175*u,62*u,0,7); g.fill(); g.stroke();
  heart(sx+sw/2,sy+182*u,38*u,'#fff4f0');
  font(40*u,900); g.fillStyle=INK; g.fillText('Він',sx+sw/2,sy+282*u); font(22*u,600); g.fillStyle='#6d5a50'; g.fillText('+380 67 ••• •• 14',sx+sw/2,sy+322*u);
  const btn=(y,txt,col,press)=>{ const bw=sw*0.78, bx=sx+(sw-bw)/2; g.fillStyle=press?'#8f2a22':col; wobRect(bx,y,bw,62*u,18*u,f,y|0); g.fill(); g.lineWidth=2.5*u; g.strokeStyle=INK; g.stroke();
    font(24*u,800); g.fillStyle=col==='#efe4cc'?INK:'#fffaf0'; g.fillText(txt,sx+sw/2,y+32*u); };
  btn(sy+380*u,'Подзвонити','#efe4cc'); btn(sy+460*u,'Написати','#efe4cc');
  btn(sy+560*u,'Видалити контакт','#c8453a',f>=E.delTap-2&&f<E.delTap+6);
  if(f>=E.delTap-2&&f<E.delTap+7){ g.fillStyle='rgba(33,23,18,0.18)'; g.beginPath(); g.arc(sx+sw*0.62,sy+592*u,(22+(f-E.delTap+2)*3)*u,0,7); g.fill(); }
  g.restore();
  if(del){ const a=EASE.out(clamp((f-E.delTap-6)/7,0,1)); g.save(); g.globalAlpha*=a; const tw=sw*0.8, tx=sx+(sw-tw)/2, ty=sy+sh*0.42;
    g.fillStyle='#2d2624'; wobRect(tx,ty,tw,74*u,22*u,f,9); g.fill(); font(25*u,800); g.fillStyle='#fffaf0'; g.fillText('Контакт видалено',sx+sw/2,ty+38*u); g.restore(); } }
function screenGallery(f,sx,sy,sw,sh,u){ g.fillStyle='#1d1a22'; g.fillRect(sx,sy,sw,sh); statusBar(sx,sy,sw,u,'23:48',true);
  font(24*u,800); g.fillStyle='#f2ecff'; g.textAlign='center'; g.fillText('Галерея',sx+sw/2,sy+68*u);
  const pos=3*EASE.inOut(clamp((f-E.gallery)/Math.max(8,E.photo-E.gallery),0,1));          // swipes 0 → 3, lands on the sea
  const pw=sw*0.9, ph=sh*0.62, py=sy+sh*0.17;
  for(let i=0;i<4;i++){ const px=sx+(sw-pw)/2+(i-pos)*(pw+18*u); if(px>sx+sw||px+pw<sx) continue; photo(i,px,py,pw,ph); g.strokeStyle='#000'; g.lineWidth=2*u; g.strokeRect(px,py,pw,ph); }
  const land=sstep(E.photo-4,E.photo+8,f); if(land>0){ g.save(); g.globalAlpha*=land; font(24*u,700); g.fillStyle='#f2ecff'; g.fillText('Море · серпень',sx+sw/2,py+ph+44*u);
    heart(sx+sw/2,py+ph+100*u,20*u,'#ff8f8f'); g.restore(); }
  for(let i=0;i<4;i++){ g.fillStyle=Math.round(pos)===i?'#f2ecff':'#6a6474'; g.beginPath(); g.arc(sx+sw/2+(i-1.5)*22*u,sy+sh-40*u,5*u,0,7); g.fill(); } }
function screenLock(f,sx,sy,sw,sh,u){ const gr=g.createLinearGradient(0,sy,0,sy+sh); gr.addColorStop(0,'#2b2550'); gr.addColorStop(1,'#141226'); g.fillStyle=gr; g.fillRect(sx,sy,sw,sh);
  statusBar(sx,sy,sw,u,'',true); g.textAlign='center'; g.fillStyle='#f2ecff'; font(120*u,300); g.fillText('03:00',sx+sw/2,sy+sh*0.22); font(24*u,600); g.fillStyle='#c9c2e8'; g.fillText('неділя, 14 грудня',sx+sw/2,sy+sh*0.31);
  if(f>=E.notif-2){ const k=EASE.spring(clamp((f-E.notif+2)/12,0,1)); const nw=sw*0.88, nh=150*u, nx=sx+(sw-nw)/2, ny=sy+sh*0.38+(1-k)*-60*u;
    g.save(); g.globalAlpha*=clamp((f-E.notif+2)/5,0,1); g.fillStyle='#f6f1ff'; wobRect(nx,ny,nw,nh,24*u,f,31); g.fill(); g.strokeStyle=INK; g.lineWidth=2.5*u; g.stroke();
    g.fillStyle='#8a7fb8'; g.beginPath(); g.arc(nx+46*u,ny+48*u,24*u,0,7); g.fill(); font(26*u,900); g.fillStyle='#fff'; g.fillText('?',nx+46*u,ny+50*u);
    g.textAlign='left'; fitText('Невідомий акаунт',nw-190*u,22*u,900); g.fillStyle=INK; g.fillText('Невідомий акаунт',nx+84*u,ny+40*u); font(17*u,600); g.fillStyle='#7a6f86'; g.textAlign='right'; g.fillText('зараз',nx+nw-22*u,ny+40*u);
    g.textAlign='left'; const px=fitText('Ти ще пам’ятаєш той вечір?',nw-60*u,25*u,700); g.fillStyle=INK; g.fillText('Ти ще пам’ятаєш той вечір?',nx+30*u,ny+100*u); g.restore(); } }
const PHRASE='Навіщо ти повернувся?';
function typedText(f){ for(const c of E.cycles){ if(f<c.t0) return ''; if(f<c.t1) return PHRASE.slice(0,Math.round(PHRASE.length*clamp((f-c.t0)/(c.t1-c.t0),0,1)));
  if(f<c.e0) return PHRASE; if(f<c.e1) return PHRASE.slice(0,Math.round(PHRASE.length*(1-clamp((f-c.e0)/(c.e1-c.e0),0,1)))); } return ''; }
function screenChat(f,sx,sy,sw,sh,u){ g.fillStyle='#faf4e6'; g.fillRect(sx,sy,sw,sh); statusBar(sx,sy,sw,u,'03:0'+Math.min(9,1+Math.floor((f-B.type)/60)));
  g.fillStyle='#efe4cc'; g.fillRect(sx,sy+46*u,sw,64*u); g.fillStyle='#8a7fb8'; g.beginPath(); g.arc(sx+44*u,sy+78*u,22*u,0,7); g.fill();
  font(24*u,900); g.fillStyle='#fff'; g.textAlign='center'; g.textBaseline='middle'; g.fillText('?',sx+44*u,sy+80*u); g.textAlign='left'; g.fillStyle=INK; font(23*u,900); g.fillText('Невідомий акаунт',sx+80*u,sy+79*u);
  // incoming bubble
  const msg='Ти ще пам’ятаєш той вечір?'; fitText(msg,sw*0.84-34*u,23*u,700); const bw=g.measureText(msg).width+34*u; g.fillStyle='#fff'; wobRect(sx+16*u,sy+140*u,bw,58*u,16*u,f,41); g.fill(); g.strokeStyle=INK; g.lineWidth=2.5*u; g.stroke();
  g.fillStyle=INK; g.fillText(msg,sx+33*u,sy+170*u); font(15*u,600); g.fillStyle='#8a7d70'; g.fillText('03:00',sx+20*u,sy+214*u);
  // keyboard
  const kh=sh*0.33, ky=sy+sh-kh; g.fillStyle='#e7dcc6'; g.fillRect(sx,ky,sw,kh); const rows=['йцукенгшщзхї','фівапролджє','ячсмитьбю']; const txt=typedText(f);
  const erasing=E.cycles.some(c=>f>=c.e0&&f<c.e1), typing=E.cycles.some(c=>f>=c.t0&&f<c.t1);
  const hot=typing?Math.floor(f/2)%33:-1;
  rows.forEach((r,ri)=>{ const n=r.length, kw=(sw-24*u)/12, ox=ri===2?sx+12*u+kw*0.5:sx+12*u+(12-n)*kw/2; for(let i=0;i<n;i++){ const isHot=(ri*12+i)===hot;
    g.fillStyle=isHot?'#c9b8f0':'#fffaf0'; g.fillRect(ox+i*kw+2*u,ky+14*u+ri*kh*0.24,kw-4*u,kh*0.2); g.fillStyle=INK; font(17*u,700); g.textAlign='center'; g.fillText(r[i],ox+i*kw+kw/2,ky+14*u+ri*kh*0.24+kh*0.1); } });
  const bk=erasing&&Math.floor(f/3)%2===0; g.fillStyle=bk?'#c9b8f0':'#d6c9ae'; g.fillRect(sx+sw-80*u,ky+14*u+2*kh*0.24,62*u,kh*0.2); g.fillStyle=INK; font(20*u,900); g.textAlign='center'; g.fillText('⌫',sx+sw-49*u,ky+14*u+2*kh*0.24+kh*0.1);
  g.fillStyle='#fffaf0'; g.fillRect(sx+sw*0.22,ky+14*u+3*kh*0.24,sw*0.56,kh*0.18);
  // input field
  const iy=ky-82*u; g.fillStyle='#fff'; wobRect(sx+14*u,iy,sw-100*u,62*u,28*u,f,51); g.fill(); g.strokeStyle=INK; g.lineWidth=2.5*u; g.stroke();
  g.textAlign='left'; font(23*u,700); g.fillStyle=txt?INK:'#a99c8d'; const shown=txt||'Повідомлення'; fitText(shown,sw-140*u,23*u,700); g.fillText(shown,sx+34*u,iy+32*u);
  if(Math.floor(f/8)%2===0){ const cx=sx+34*u+(txt?g.measureText(txt).width:0)+3*u; g.fillStyle='#5b46b8'; g.fillRect(cx,iy+16*u,3*u,32*u); }
  g.fillStyle=txt?'#5b46b8':'#cfc4b2'; g.beginPath(); g.arc(sx+sw-46*u,iy+31*u,26*u,0,7); g.fill(); g.fillStyle='#fff'; g.beginPath(); g.moveTo(sx+sw-56*u,iy+20*u); g.lineTo(sx+sw-32*u,iy+31*u); g.lineTo(sx+sw-56*u,iy+42*u); g.closePath(); g.fill(); }

// which screen, when (each window pops in 7 frames, out 5)
const SCREENS=[
  {f0:-10, f1:E.photo+16, draw:(f,...a)=> f<E.gallery-2 ? screenContact(f,...a) : screenGallery(f,...a)},
  {f0:E.lift-4, f1:B.type, draw:screenLock},
  {f0:B.type+30, f1:B.send, draw:screenChat},
];
const phoneAlpha=f=>{ for(const s of SCREENS){ if(f<s.f0||f>=s.f1) continue; return Math.min(EASE.out(clamp((f-s.f0)/7,0,1)),EASE.out(clamp((s.f1-1-f)/5,0,1))); } return 0; };
function drawPhone(f){ for(const s of SCREENS){ if(f<s.f0||f>=s.f1) continue;
  const tin=clamp((f-s.f0)/7,0,1), tout=clamp((s.f1-1-f)/5,0,1); const a=Math.min(EASE.out(tin),EASE.out(tout)); if(a<=0.01) continue;
  const sc=(0.94+0.06*EASE.out(tin))*(0.96+0.04*tout);
  const ph=S.H*0.6, pw=ph*0.5, cx=S.W*0.5, cy=S.H*0.47+(1-EASE.out(tin))*30*SC;
  g.save(); g.globalAlpha=a; g.translate(cx,cy); g.scale(sc,sc); g.translate(-cx,-cy);
  const x=cx-pw/2, y=cy-ph/2;
  g.fillStyle='rgba(20,12,10,0.35)'; wobRect(x+14*SC,y+18*SC,pw,ph,48*SC,f,2); g.fill();
  g.fillStyle='#2d2624'; wobRect(x,y,pw,ph,48*SC,f,3); g.fill(); g.strokeStyle=INK; g.lineWidth=6*SC; g.stroke();
  const pad=18*SC, sx=x+pad, sy=y+pad, sw=pw-pad*2, sh=ph-pad*2;
  g.save(); wobRect(sx,sy,sw,sh,32*SC,f,4); g.clip(); s.draw(f,sx,sy,sw,sh,sh/900); g.restore();
  g.strokeStyle=INK; g.lineWidth=3*SC; wobRect(sx,sy,sw,sh,32*SC,f,4); g.stroke();
  g.fillStyle='#2d2624'; g.beginPath(); g.roundRect(cx-50*SC,sy+8*SC,100*SC,16*SC,8*SC); g.fill();
  g.restore(); } }

// title ribbons (storyboard «Текст на екрані»)
const TITLES=[
  {f0:4, f1:B.silence-8, lines:['Вона видалила його номер,','але не його фото…']},
  {f0:B.silence+10, f1:B.msg-10, lines:['Пів року мовчання.']},
  {f0:E.buzz+18, f1:B.type-8, lines:['Невідомий номер…']},
  {f0:B.type+8, f1:B.send-6, lines:['Набирає… стирає…']},
  {f0:E.tap+6, f1:B.ask-8, lines:['Відповідь…']},
  {f0:B.ask+4, f1:TOTAL+10, lines:['А ви б відповіли?'], big:true},
];
function drawTitles(f){ for(const t of TITLES){ if(f<t.f0||f>=t.f1) continue;
  const tin=clamp((f-t.f0)/9,0,1), tout=clamp((t.f1-1-f)/5,0,1), a=Math.min(EASE.out(tin),EASE.out(tout)); if(a<=0.01) continue;
  const fam='"DejaVu Serif", serif'; let px=(t.big?66:52)*SC; const maxW=S.W*0.84;
  for(const l of t.lines) px=Math.min(px,fitText(l,maxW-60*SC,px,700,fam)); font(px,700,fam);
  const lh=px*1.28, bw=Math.max(...t.lines.map(l=>g.measureText(l).width))+70*SC, bh=lh*t.lines.length+40*SC;
  const cx=S.W/2, cy=(t.big?S.H*0.7:S.H*0.115)+bh/2*(t.big?0:1)-(1-EASE.out(tin))*14*SC;
  g.save(); g.globalAlpha=a; g.translate(cx,cy); g.rotate(-0.012);
  g.fillStyle='rgba(20,12,10,0.3)'; wobRect(-bw/2+8*SC,-bh/2+10*SC,bw,bh,14*SC,f,70); g.fill();
  g.fillStyle=PAPER; wobRect(-bw/2,-bh/2,bw,bh,14*SC,f,71); g.fill(); g.strokeStyle=INK; g.lineWidth=4*SC; g.stroke();
  g.fillStyle=INK; g.textAlign='center'; g.textBaseline='middle'; t.lines.forEach((l,i)=>g.fillText(l,0,-bh/2+20*SC+lh*(i+0.5)));
  g.restore(); } }
function drawOverlay(f){ g.clearRect(0,0,S.W,S.H); drawPhone(f); drawTitles(f); return true; }
S.POST.setOverlay(OV,drawOverlay);

// freeze: a still photograph look on the last shot (soft sepia + vignette through the post-pass uniforms)
function applyFreeze(f){ const U=S.POST.mat.uniforms; if(!U.fbSepia) return; const k=EASE.out(clamp((f-E.freeze)/12,0,1)); U.fbSepia.value=0.18*k; U.fbVig.value=0.45*k; U.fbGrain.value=0.25*k; }

const prev=(i,f)=> f>0 ? rig(story.actors[i].pose(f).p, actors[i].man.prop) : null;
window.META={collide:S.collide.summary(TOTAL,3,ZS), overlaps:S.collide.overlaps().slice(0,20), camPlan:cam.plan, camCuts:cam.cuts, camWarn:cam.warn, total:TOTAL, keys:story.KEYF, captions:story.TL.captions, C:0, beats:B, events:E, setting:SETTING, actors:1, vo:T.source||null, placeholderTiming:!!T.placeholder, hookWarn:story.TL.hookWarn, missingShots:story.TL.missing,
  sfx:[]};
window.renderFrame=async function(f,hero){
  S.applyCamera(f,hero);
  applyFreeze(f);
  // the phone on the table: visible while it lies there, buzzes at 3 a.m.
  tablePhone.visible = f>=PUT && f<PICK;
  const buzz = f>=E.buzz && f<E.buzz+40 ? Math.sin((f-E.buzz)*2.2)*0.0025*(1-(f-E.buzz)/40) : 0;
  tablePhone.position.x=TABLE_PHONE[0]+buzz; glow.intensity=2.2*glowAt(f);
  const qa=[];
  actors.forEach((a,i)=>{
    const fa=Math.min(f,E.freeze);                       // the character freezes on the last shot; the camera keeps moving
    const st0=story.actors[i], s=st0.pose(fa), R=rig(s.p,a.man.prop), e=st0.emo(fa);
    const st={F:s.F, cx:R.hip[0], z:ZS[i]};
    a.man.draw(fa,R,prev(i,fa-1),prev(i,fa-2),e.w,e.blink,emptyFx(),R.hip[0]);
    S.placeCard(a.card,st,f);
    S.footShadows(i*2,st,s.p,f);
    S.updateProps(f,i,st,R);
    if(phoneAlpha(f)>0.5) held.forEach(p=>p.visible=false);   // the drawn screen stands for the phone on its inserts
    qa.push({st,R,P:a.man.prop,card:a.card});
  });
  S.qa(f,qa);
  S.POST.render(S.scene,S.L0,f);
  return true;
};
window.READY=true;
