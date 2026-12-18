// scene/curie/main.js — «Марія Кюрі» (narrated, ElevenLabs voice, 62.6 s).
// Takes: A archive today (hook) · B Warsaw street 1880s (ban) · U secret «flying university» · C Paris attic (cold, first on course)
// · D leaky shed lab (Pierre, 4 years of stirring, radium glows, polonium) · E Nobel hall (1903 physics, 1911 chemistry)
// · F war road (X-ray car, radium in the pocket) · G archive (Geiger crackles).
import * as THREE from 'three';
import { rig, sstep, clamp, lerp } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { loadTiming } from '../../engine/timeline.js';
import { mk, walker, makeEmotionTrack, gesture, fx, faceFx } from '../../engine/storykit.js';
import { autoCamera, actorSubject, groupSubject, pointSubject, impactShake, dutch } from '../../engine/camera.js';
import { ballistic } from '../../engine/fx.js';

const S=createStage({setting:'empty', autoHaze:true, seed:1867});
S.buildSetting('empty');
const {scene,toon,ctex,camera}=S;
const T=await loadTiming('scene/curie/vo_timing.json',{seconds:62.6});
const FPS=30, TOTAL=Math.ceil(T.total*FPS);
const PH=id=>T.phrases.find(q=>q.id===id);
const PS=id=>Math.round(PH(id).start*FPS);
const PE=id=>Math.round(PH(id).end*FPS);
const norm=s=>s.toLowerCase().replace(/[«»!?.,:—]/g,'');
const WD=(id,w,n=0)=>{ let c=0; for(const x of PH(id).words){ if(norm(x[0]).startsWith(w)){ if(c===n) return Math.round(x[1]*FPS); c++; } } console.warn('word?',id,w); return PS(id); };
const INK='#211712';

// ---------- beats ----------
const RADIO=WD('hook','радіоакт'), KOST=WD('hook','костюм');
const WAR0=PS('warsaw'), BAN=PS('ban'), UNIV=WD('ban','університет'), ZAS=WD('ban','зась');
const SEC=PS('secret'), TAEM=WD('secret','таємно'), LET=WD('secret','летючому');
const PAR=WD('paris','париж'), MANS=WD('attic','мансарді'), HOL=WD('attic','холодно'), ODYA=WD('attic','одягом'), FIRST=PS('first'), PERSH=WD('first','першою');
const PIER=PS('pierre'), KYU=WD('pierre','кюрі'), SHED=PS('shed'), SAR=WD('shed','сарай');
const STIR=PS('stir'), MISH=WD('stir','мішає'), TON=WD('stir','тонни'), PAL=WD('stir','палицею');
const RES=PS('result'), DRIB=WD('result','дрібка'), SVIT=WD('result','світиться'), TEMR=WD('result','темряві');
const RAD=PS('radium'), POL=PS('polonium'), POLSH=WD('polonium','польщі');
const N1=PS('nobel1'), FIZ=WD('nobel1','фізики'), N2=PS('nobel2'), DRUH=WD('nobel2','друга'), HIM=WD('nobel2','хімії'), ONLY=PS('only'), YED=WD('only','єдина'), DVOH=WD('only','двох');
const WAR=PS('war'), KERM=WD('war','кермо'), RENT=WD('war','рентген'), FRONT=WD('war','фронт'), POCK=PS('pocket'), PROB=WD('pocket','пробірки'), KYSH=WD('pocket','кишені');
const END=PS('end'), TRISH=WD('end','тріщать'), GEIG=WD('end','гейгера');
const CUT={B:WAR0-4, U:SEC-4, C:PS('paris')-4, D:PIER-4, E:N1-4, F:WAR-4, G:END-4};
const TAKES=[['A',0,CUT.B],['B',CUT.B,CUT.U],['U',CUT.U,CUT.C],['C',CUT.C,CUT.D],['D',CUT.D,CUT.E],['E',CUT.E,CUT.F],['F',CUT.F,CUT.G],['G',CUT.G,TOTAL]];
const takeAt=f=>{ for(const t of TAKES) if(f>=t[1]&&f<t[2]) return t[0]; return 'G'; };

// ---------- helpers ----------
const AR=0, WA=-60, UN=-90, AT=-120, SH=-180, NO=-240, RD=-300;
const mat=c=>typeof c==='string'?toon(c):c;
function box(w,h,d,c,x,y,z,o={}){ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c)); m.position.set(x,y,z); if(o.ry) m.rotation.y=o.ry; if(o.parent){ o.parent.add(m); m.castShadow=true; m.receiveShadow=true; S.L0.push(m); } else S.add(m,{cast:o.cast??true,recv:true}); return m; }
function cyl(rt,rb,h,c,x,y,z,o={}){ const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,o.seg||20,1,!!o.open),mat(c)); m.position.set(x,y,z); if(o.parent){ o.parent.add(m); m.castShadow=true; S.L0.push(m); } else S.add(m,{cast:o.cast??true,recv:true}); return m; }
function floor(x,z,w,d,c,map){ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),toon(c,map?{map}:{})); m.rotation.x=-Math.PI/2; m.position.set(x,0,z); S.add(m,{cast:false}); return m; }
function textTex(w,h,draw){ return ctex(w,h,(g,W,H)=>{ g.textAlign='center'; g.textBaseline='middle'; draw(g,W,H); }); }
function plane(w,h,tex,x,y,z,o={}){ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,transparent:!!o.transparent,side:THREE.DoubleSide,fog:o.fog??true})); m.position.set(x,y,z); if(o.ry) m.rotation.y=o.ry; (o.parent||scene).add(m); if(o.layer1) m.layers.set(1); return m; }
const wall=(w,h,x,y,z,ry,c,map)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),toon(c,{side:THREE.DoubleSide,...(map?{map}:{})})); m.position.set(x,y,z); m.rotation.y=ry||0; S.add(m,{cast:false}); return m; };
const ceil=(x,z,w,d,y,c)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),toon(c,{side:THREE.DoubleSide})); m.rotation.x=Math.PI/2; m.position.set(x,y,z); S.add(m,{cast:false}); return m; };
const tileTex=(c1,c2,n=8)=>ctex(512,512,(g,w,h)=>{ const s=w/n; for(let i=0;i<n;i++) for(let j=0;j<n;j++){ g.fillStyle=(i+j)%2?c1:c2; g.fillRect(i*s,j*s,s,s); } g.strokeStyle='rgba(60,40,30,0.3)'; g.lineWidth=3; for(let i=0;i<=n;i++){ g.beginPath(); g.moveTo(i*s,0); g.lineTo(i*s,h); g.stroke(); g.beginPath(); g.moveTo(0,i*s); g.lineTo(w,i*s); g.stroke(); } },[6,6]);
const plankTex=(c,gap=false)=>ctex(512,512,(g,w,h)=>{ g.fillStyle=c; g.fillRect(0,0,w,h); for(let i=0;i<8;i++){ const x=i*64; g.fillStyle='rgba(0,0,0,'+(0.04+0.06*(i%3))+')'; g.fillRect(x,0,64,h); g.strokeStyle='rgba(40,25,15,0.6)'; g.lineWidth=4; g.beginPath(); g.moveTo(x,0); g.lineTo(x,h); g.stroke();
  for(let k=0;k<3;k++){ g.strokeStyle='rgba(40,25,15,0.18)'; g.lineWidth=2; g.beginPath(); const y=(i*97+k*170)%h; g.moveTo(x+10,y); g.quadraticCurveTo(x+32,y+14,x+54,y); g.stroke(); } }
  if(gap){ for(let i=0;i<7;i++){ g.fillStyle='#fff2c8'; const x=(i*151)%w+20, y=(i*89)%h; g.fillRect(x,y,7,40+i*9); } } },[3,1.5]);
const glowTex=(c)=>ctex(128,128,g=>{ const gr=g.createRadialGradient(64,64,2,64,64,62); gr.addColorStop(0,c); gr.addColorStop(0.35,c.replace(/[\d.]+\)$/,'0.45)')); gr.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=gr; g.fillRect(0,0,128,128); });
const sprite=(map,s=1,o={})=>{ const m=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthWrite:false,fog:false})); m.scale.set(s,s,1); m.layers.set(1); m.visible=false; scene.add(m); return m; };
const GLOW_G=glowTex('rgba(140,255,170,0.95)'), GLOW_C=glowTex('rgba(150,255,240,0.95)'), GLOW_O=glowTex('rgba(255,170,70,0.9)'), GLOW_W=glowTex('rgba(255,230,160,0.9)');
const steamT=ctex(128,128,g=>{ const gr=g.createRadialGradient(64,64,4,64,64,62); gr.addColorStop(0,'rgba(255,255,255,0.6)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,128,128); });
const smokeT=ctex(128,128,g=>{ const gr=g.createRadialGradient(64,64,4,64,64,62); gr.addColorStop(0,'rgba(90,84,80,0.7)'); gr.addColorStop(1,'rgba(90,84,80,0)'); g.fillStyle=gr; g.fillRect(0,0,128,128); });
const radSign=textTex(512,512,(g,W,H)=>{ g.fillStyle='#f2c81e'; g.beginPath(); g.moveTo(W/2,30); g.lineTo(W-30,H-50); g.lineTo(30,H-50); g.closePath(); g.fill(); g.strokeStyle=INK; g.lineWidth=18; g.stroke();
  g.fillStyle=INK; const cx=W/2, cy=H*0.6; g.beginPath(); g.arc(cx,cy,26,0,7); g.fill(); for(let i=0;i<3;i++){ const a=-Math.PI/2+i*Math.PI*2/3; g.beginPath(); g.moveTo(cx,cy); g.arc(cx,cy,120,a-0.5,a+0.5); g.closePath(); g.fill(); } g.fillStyle='#f2c81e'; g.beginPath(); g.arc(cx,cy,40,0,7); g.fill(); g.fillStyle=INK; g.beginPath(); g.arc(cx,cy,24,0,7); g.fill(); });

// ===== A/G: ARCHIVE today (x≈0) =====
const RH=3.0; floor(AR,-0.3,9,7,'#ffffff',tileTex('#c3c8c4','#b3b9b6',8));
wall(9,RH,AR,RH/2,-2.4,0,'#aab8bd'); wall(7,RH,AR-4.2,RH/2,0.6,Math.PI/2,'#9fb0b6'); wall(7,RH,AR+4.2,RH/2,0.6,-Math.PI/2,'#9fb0b6'); ceil(AR,0.6,9,7,RH,'#c9d1d2');
for(const x of [-3.4,-2.3,1.9,3.0]){ box(1.0,2.5,0.42,'#6f7a80',AR+x,1.25,-2.15); for(let k=0;k<4;k++){ box(0.96,0.03,0.42,'#59636a',AR+x,0.35+k*0.6,-2.1,{cast:false}); for(let j=0;j<3;j++) box(0.26,0.34,0.32,['#d9c9a4','#cdb98e','#e2d4b2'][(j+k)%3],AR+x-0.3+j*0.3,0.55+k*0.6,-2.08,{cast:false}); } }
plane(0.9,0.9,radSign,AR-0.85,1.95,-2.38,{transparent:true});
const arSign=textTex(1024,300,(g,W,H)=>{ g.fillStyle='#eef2f0'; g.fillRect(0,0,W,H); g.strokeStyle=INK; g.lineWidth=14; g.strokeRect(8,8,W-16,H-16); g.fillStyle=INK; g.font='bold 92px DejaVu Sans'; g.fillText('АРХІВ',W/2,100); g.font='bold 62px DejaVu Sans'; g.fillStyle='#8a2a1e'; g.fillText('зошити М. Кюрі',W/2,210); });
plane(1.6,0.47,arSign,AR+0.55,2.15,-2.38);
const TBX=AR+0.36, TBZ=-0.32, TBH=0.78;
box(1.15,0.05,0.62,'#d7dcdc',TBX,TBH,TBZ); for(const [dx,dz] of [[-0.5,-0.25],[0.5,-0.25],[-0.5,0.25],[0.5,0.25]]) box(0.04,TBH,0.04,'#7d878c',TBX+dx,TBH/2,TBZ+dz);
const leadBox=box(0.44,0.2,0.32,'#4c5257',TBX+0.12,TBH+0.125,TBZ);
plane(0.18,0.1,textTex(200,110,(g,W,H)=>{ g.fillStyle='#e8e8e2'; g.fillRect(0,0,W,H); g.fillStyle=INK; g.font='bold 70px DejaVu Sans'; g.fillText('Pb',W/2,H/2+4); }),TBX+0.12,TBH+0.13,TBZ+0.163);
const lid=new THREE.Group(); lid.position.set(TBX+0.12,TBH+0.235,TBZ-0.16); scene.add(lid); box(0.46,0.035,0.33,'#5b6267',0,0,0.165,{parent:lid});
const notebook=new THREE.Group(); scene.add(notebook); box(0.24,0.04,0.3,'#6b3a26',0,0,0,{parent:notebook}); const nbPage=new THREE.Mesh(new THREE.BoxGeometry(0.22,0.03,0.28),new THREE.MeshBasicMaterial({color:'#c8ffd8'})); nbPage.position.y=0.014; notebook.add(nbPage);
const nbGlow=sprite(GLOW_G,0.7); const nbLight=new THREE.PointLight('#8cffb0',0,3.2,1.6); scene.add(nbLight);
const geiger=new THREE.Group(); scene.add(geiger); box(0.12,0.17,0.08,'#e8c21a',0,0,0,{parent:geiger}); box(0.07,0.05,0.085,'#2e3236',0,0.04,0,{parent:geiger}); cyl(0.016,0.016,0.2,'#3a3e42',0.1,0.06,0,{parent:geiger}).rotation.z=-1.1;
S.crate(AR-2.6,1.4,1.0,0.3); S.crate(AR+2.7,1.6,0.9,-0.2); S.crate(AR+2.95,1.2,0.6,0.5);
const arLight=new THREE.PointLight('#e8f4ff',0,8,1.2); arLight.position.set(AR+0.2,2.7,0.2); scene.add(arLight);
const sparks=[]; for(let i=0;i<10;i++) sparks.push(sprite(GLOW_G,0.12));

// ===== B: WARSAW street 1880s (x≈-60) =====
floor(WA,-4,40,24,'#ffffff',S.tex.pave||null);
S.path([WA-14,0.15],[WA+14,0.15],2.4,'cobble');
box(6.6,3.9,0.5,'#dccbab',WA+0.3,1.95,-1.95); box(6.9,0.3,0.7,'#cbb894',WA+0.3,3.95,-1.9); box(6.8,0.25,0.62,'#cbb894',WA+0.3,0.12,-1.68);
for(const x of [-2.6,-1.2,2.2,3.3]) { box(0.28,3.6,0.28,'#efe3c7',WA+x,1.8,-1.62); }
const winT=ctex(256,320,(g,W,H)=>{ g.fillStyle='#45607a'; g.fillRect(0,0,W,H); g.fillStyle='rgba(255,255,255,0.18)'; g.fillRect(20,20,60,H-40); g.strokeStyle='#efe3c7'; g.lineWidth=18; g.strokeRect(0,0,W,H); g.beginPath(); g.moveTo(W/2,0); g.lineTo(W/2,H); g.moveTo(0,H/2); g.lineTo(W,H/2); g.stroke(); });
for(const x of [-1.9,2.75]) for(const y of [1.25,2.75]) plane(0.62,0.78,winT,WA+x,y,-1.69);
const doorT=ctex(256,512,(g,W,H)=>{ g.fillStyle='#5a3a22'; g.fillRect(0,0,W,H); g.strokeStyle='#3a2414'; g.lineWidth=14; g.strokeRect(20,20,W/2-30,H-40); g.strokeRect(W/2+10,20,W/2-30,H-40); g.fillStyle='#d9b24a'; g.beginPath(); g.arc(W/2-24,H/2,10,0,7); g.arc(W/2+24,H/2,10,0,7); g.fill(); });
plane(1.0,1.9,doorT,WA+0.75,0.95,-1.69);
const uniSign=textTex(1400,240,(g,W,H)=>{ g.fillStyle='#2c3a2e'; g.fillRect(0,0,W,H); g.strokeStyle='#d9b24a'; g.lineWidth=12; g.strokeRect(12,12,W-24,H-24); g.fillStyle='#f0d98a'; g.font='bold 150px DejaVu Sans'; g.fillText('УНІВЕРСИТЕТ',W/2,H/2+8); });
plane(2.8,0.48,uniSign,WA+0.45,2.15,-1.68);
const banT=textTex(640,420,(g,W,H)=>{ g.fillStyle='#f3e7cc'; g.fillRect(0,0,W,H); g.strokeStyle='#b8322a'; g.lineWidth=20; g.strokeRect(10,10,W-20,H-20); g.fillStyle='#b8322a'; g.font='bold 104px DejaVu Sans'; g.fillText('ЖІНКАМ',W/2,140); g.fillStyle=INK; g.font='bold 120px DejaVu Sans'; g.fillText('ЗАСЬ!',W/2,290); });
plane(0.72,0.47,banT,WA+1.62,1.45,-1.67);
const waStele=textTex(1024,520,(g,W,H)=>{ g.fillStyle='#e9dfc9'; g.fillRect(0,0,W,H); g.strokeStyle=INK; g.lineWidth=16; g.strokeRect(10,10,W-20,H-20); g.fillStyle='#7a2a1e'; g.font='bold 150px DejaVu Sans'; g.fillText('ВАРШАВА',W/2,H*0.38); g.fillStyle=INK; g.font='bold 84px DejaVu Sans'; g.fillText('1880-ті',W/2,H*0.74); });
box(2.2,1.15,0.15,'#d8ccb2',WA-3.4,1.25,-0.9,{ry:0.35}); plane(2.04,1.04,waStele,WA-3.4+0.08*Math.sin(0.35),1.25,-0.9+0.08*Math.cos(0.35),{ry:0.35}); box(0.16,0.7,0.16,'#bdb196',WA-4.2,0.35,-1.2); box(0.16,0.7,0.16,'#bdb196',WA-2.6,0.35,-0.6);
S.house(WA-6.0,-3.2,{w:3.0,h:3.2,d:2.6,wall:'#e2c9a0',roof:'#8a4a3a',ry:0.25}); S.house(WA+6.4,-3.4,{w:3.2,h:3.0,d:2.6,wall:'#d9b8a0',roof:'#6b4a3a',ry:-0.25});
S.lampPost(WA-1.75,-1.0,2.6); S.lollipop(WA-8,-4,1.0,'#5f8a3a'); S.lollipop(WA+8.5,-3,1.0,'#6a9a40'); S.hills(6,-30);
S.crate(WA+2.9,1.3,0.9,0.3); S.pot(WA-2.9,1.4,1.0,'#a0583a');
const burstT=(txt,col='#d23a2e')=>textTex(1024,420,(g,W,H)=>{ g.fillStyle='#fff6d6'; g.beginPath(); for(let i=0;i<28;i++){ const a=i/28*Math.PI*2, r=i%2?0.42:0.5; g.lineTo(W/2+Math.cos(a)*W*r,H/2+Math.sin(a)*H*r*0.95); } g.closePath(); g.fill(); g.strokeStyle=INK; g.lineWidth=14; g.stroke();
  g.fillStyle=col; g.font='bold 160px DejaVu Sans'; g.lineWidth=10; g.strokeText(txt,W/2,H/2+6); g.fillText(txt,W/2,H/2+6); });
const burstZas=sprite(burstT('ЗАСЬ!'),1); const burstRad=sprite(burstT('РАДІЙ!','#1f8a6a'),1);

// ===== U: secret «flying university» room (x≈-90) =====
const UH=2.8; floor(UN,-0.2,7,5,'#ffffff',plankTex('#9a7048'));
wall(7,UH,UN,UH/2,-1.8,0,'#7d6248'); wall(12,UH,UN-3.2,UH/2,4.2,Math.PI/2,'#735a42'); wall(12,UH,UN+3.2,UH/2,4.2,-Math.PI/2,'#735a42'); ceil(UN,4.2,7,12,UH,'#5e4834'); floor(UN,5,7,8,'#ffffff',plankTex('#9a7048'));
const boardT=textTex(1024,640,(g,W,H)=>{ g.fillStyle='#2f3b34'; g.fillRect(0,0,W,H); g.fillStyle='#f2efe6'; g.font='bold 64px DejaVu Sans'; g.fillText('ЛЕТЮЧИЙ',W/2,90); g.fillText('УНІВЕРСИТЕТ',W/2,170);
  g.font='bold 58px DejaVu Sans'; g.fillStyle='#d8e8d8'; g.fillText('H₂O    a²+b²=c²',W/2,330); g.fillText('F = m·a',W/2,440); g.fillText('√2 ≈ 1,41',W/2,550); });
box(1.66,1.06,0.05,'#5a3a22',UN+0.95,1.5,-1.77); plane(1.56,0.98,boardT,UN+0.95,1.5,-1.74);
const nightWin=ctex(256,320,(g,W,H)=>{ g.fillStyle='#1d2a48'; g.fillRect(0,0,W,H); g.fillStyle='#fff3c0'; g.beginPath(); g.arc(70,70,26,0,7); g.fill(); for(let i=0;i<30;i++){ g.fillStyle='rgba(255,255,255,0.8)'; g.fillRect((i*67)%W,(i*41)%H,3,3); } g.strokeStyle='#4a3420'; g.lineWidth=16; g.strokeRect(0,0,W,H); g.beginPath(); g.moveTo(W/2,0); g.lineTo(W/2,H); g.stroke(); g.fillStyle='#8a2a2a'; g.fillRect(0,0,50,H); g.fillRect(W-50,0,50,H); });
plane(0.8,1.0,nightWin,UN-1.15,1.55,-1.77);
box(0.9,0.05,0.55,'#6b4428',UN+0.32,0.72,-0.62); for(const [dx,dz] of [[-0.4,-0.22],[0.4,-0.22],[-0.4,0.22],[0.4,0.22]]) box(0.04,0.72,0.04,'#4a2e1a',UN+0.32+dx,0.36,-0.62+dz);
cyl(0.03,0.035,0.16,'#f3ecd8',UN+0.12,0.83,-0.6); for(let i=0;i<3;i++) box(0.24,0.05,0.18,['#8a2a2a','#2a4a6a','#4a6a2a'][i],UN+0.5,0.775+i*0.05,-0.62,{ry:0.2*i});
const flame=sprite(GLOW_W,0.34); flame.position.set(UN+0.12,0.95,-0.6); const candleL=new THREE.PointLight('#ffc27a',0,6,1.4); candleL.position.set(UN+0.12,1.0,-0.5); scene.add(candleL);
box(0.9,1.8,0.35,'#5a3a22',UN-2.6,0.9,-1.5); for(let k=0;k<4;k++) for(let j=0;j<5;j++) box(0.12,0.3,0.25,['#8a2a2a','#2a4a6a','#c9a46a','#4a6a2a'][(j+k)%4],UN-2.9+j*0.14,0.35+k*0.42,-1.45,{cast:false});
S.crate(UN+2.4,1.1,0.8,0.4); S.crate(UN-2.3,1.3,0.7,-0.3);

// ===== C: PARIS attic (x≈-120) =====
const CH=2.6; floor(AT,-0.2,7,5,'#ffffff',plankTex('#a5805a'));
wall(7,CH,AT,CH/2,-1.6,0,'#c9b596'); wall(5,CH,AT-3.0,CH/2,0.7,Math.PI/2,'#bda884'); wall(5,CH,AT+3.0,CH/2,0.7,-Math.PI/2,'#bda884'); ceil(AT,0.7,7,5,CH,'#a8916e');
for(const x of [-2.2,-0.8,0.6,2.0]) box(0.14,0.16,5,'#6b4a2e',AT+x,CH-0.1,0.6,{cast:false});
const parisWin=ctex(512,512,(g,W,H)=>{ const gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'#1a2346'); gr.addColorStop(1,'#4a5a86'); g.fillStyle=gr; g.fillRect(0,0,W,H);
  g.fillStyle='#2c3350'; for(let i=0;i<9;i++){ const x=i*60, h=90+((i*37)%60); g.fillRect(x,H-h,52,h); g.fillStyle='#ffd88a'; g.fillRect(x+12,H-h+20,10,12); g.fillStyle='#2c3350'; }
  g.strokeStyle='#14182a'; g.fillStyle='#14182a'; g.lineWidth=6; const cx=W*0.62, base=H-40; g.beginPath(); g.moveTo(cx-90,base); g.quadraticCurveTo(cx-30,base-170,cx-8,base-330); g.lineTo(cx,base-380); g.lineTo(cx+8,base-330); g.quadraticCurveTo(cx+30,base-170,cx+90,base); g.lineTo(cx+52,base); g.quadraticCurveTo(cx,base-80,cx-52,base); g.closePath(); g.fill();
  g.fillRect(cx-60,base-140,120,10); g.fillRect(cx-34,base-240,68,8);
  for(let i=0;i<110;i++){ g.fillStyle='rgba(255,255,255,0.85)'; g.beginPath(); g.arc((i*97)%W,(i*53)%H,2+(i%3),0,7); g.fill(); }
  g.strokeStyle='#5a3a22'; g.lineWidth=22; g.strokeRect(0,0,W,H); g.beginPath(); g.moveTo(W/2,0); g.lineTo(W/2,H); g.moveTo(0,H/2); g.lineTo(W,H/2); g.lineWidth=12; g.stroke(); });
const PWX=AT+1.05, PWY=1.5; plane(1.05,1.05,parisWin,PWX,PWY,-1.58,{fog:false});
const BEDX=AT-0.1, BEDZ=-0.6;
box(1.75,0.32,0.82,'#7a5232',BEDX,0.2,BEDZ); box(1.62,0.14,0.76,'#e9e0cf',BEDX,0.43,BEDZ); box(0.08,0.95,0.84,'#6b4428',BEDX-0.92,0.47,BEDZ); box(0.08,0.62,0.84,'#6b4428',BEDX+0.92,0.31,BEDZ);
box(0.3,0.1,0.5,'#f4efe2',BEDX-0.7,0.53,BEDZ);
const CLOTHES=['#b8322a','#2f62c4','#6a8a3a','#d9a03a','#7a4a8a','#c9b08a','#3a3c48','#d97a5a','#4a7a8a'];
const pile=CLOTHES.map((c,i)=>{ const m=box(0.62+0.12*((i*7)%3)/2,0.075,0.32,c,0,0,0,{ry:0}); m.visible=false; return m; });
const PILE_T=CLOTHES.map((_,i)=>Math.round(lerp(HOL-14,ODYA+6,i/(CLOTHES.length-1))));
const breath=[]; for(let i=0;i<4;i++){ const s=sprite(steamT,0.2); breath.push(s); }
const scroll=new THREE.Group(); scene.add(scroll); cyl(0.04,0.04,0.36,'#f6efe2',0,0,0,{parent:scroll}); cyl(0.044,0.044,0.05,'#b8322a',0,0,0,{parent:scroll}); scroll.visible=false;
box(0.6,0.4,0.42,'#7a5232',AT-2.3,0.2,1.1,{ry:0.3}); box(0.5,0.05,0.5,'#9a6a3e',AT+2.3,0.45,1.0); box(0.05,0.45,0.05,'#6b4428',AT+2.1,0.22,0.8);
const attLight=new THREE.PointLight('#bcd0ff',0,7,1.3); attLight.position.set(AT+0.8,2.0,0.4); scene.add(attLight);

// ===== D: SHED lab (x≈-180) =====
const DH=2.9; floor(SH,-0.3,8,6,'#8a7458');
const plank=plankTex('#8a6a46',true);
wall(8,DH,SH,DH/2,-2.2,0,'#ffffff',plank); wall(6,DH,SH-3.4,DH/2,0.6,Math.PI/2,'#e6d6bc',plank); wall(6,DH,SH+3.4,DH/2,0.6,-Math.PI/2,'#e6d6bc',plank);
{ const t=ctex(512,512,(g,W,H)=>{ g.fillStyle='#6b5038'; g.fillRect(0,0,W,H); for(let i=0;i<8;i++){ g.strokeStyle='rgba(30,20,10,0.6)'; g.lineWidth=4; g.beginPath(); g.moveTo(0,i*64); g.lineTo(W,i*64); g.stroke(); } g.fillStyle='#fff2c8'; [[120,140,34],[360,210,26],[250,390,30]].forEach(([x,y,r])=>{ g.beginPath(); g.ellipse(x,y,r,r*0.6,0.4,0,7); g.fill(); }); });
  const m=new THREE.Mesh(new THREE.PlaneGeometry(8,6),toon('#ffffff',{map:t,side:THREE.DoubleSide})); m.rotation.x=Math.PI/2; m.position.set(SH,DH,-0.3); S.add(m,{cast:false}); }
const beamM=new THREE.MeshBasicMaterial({color:'#fff0b8',transparent:true,opacity:0.16,depthWrite:false,side:THREE.DoubleSide,fog:false});
const beams=[[SH-2.1,-1.6],[SH+1.6,-1.2]].map(([x,z])=>{ const m=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.4,DH,12,1,true),beamM); m.position.set(x,DH/2,z); m.rotation.z=0.18; m.layers.set(1); scene.add(m); return m; });
const CAUX=SH-0.15, CAUZ=-0.62, CAUR=0.33;
box(0.84,0.2,0.84,'#8a3a2a',CAUX,0.1,CAUZ); cyl(CAUR,CAUR*0.82,0.5,'#2e2a28',CAUX,0.45,CAUZ,{seg:28,open:true}); { const r=new THREE.Mesh(new THREE.TorusGeometry(CAUR,0.03,6,28),toon('#3a3430')); r.rotation.x=Math.PI/2; r.position.set(CAUX,0.7,CAUZ); S.add(r); }
const brewT=ctex(256,256,(g,W,H)=>{ g.fillStyle='#5a4a3c'; g.fillRect(0,0,W,H); for(let i=0;i<40;i++){ g.strokeStyle='rgba(150,130,100,0.5)'; g.lineWidth=5; g.beginPath(); g.arc(W/2,H/2,10+i*3,i,i+1.4); g.stroke(); } });
const brew=new THREE.Mesh(new THREE.CircleGeometry(CAUR-0.02,28),toon('#ffffff',{map:brewT})); brew.rotation.x=-Math.PI/2; brew.position.set(CAUX,0.64,CAUZ); S.add(brew,{cast:false});
const fireG=sprite(GLOW_O,0.7); fireG.position.set(CAUX,0.22,CAUZ+0.3); const fireL=new THREE.PointLight('#ff9a4a',0,4,1.5); fireL.position.set(CAUX,0.35,CAUZ+0.4); scene.add(fireL);
const cauSteam=[]; for(let i=0;i<6;i++) cauSteam.push(sprite(steamT,0.4));
const rod=new THREE.Mesh(new THREE.CylinderGeometry(0.014,0.014,1,6),toon('#3e3e44')); rod.castShadow=true; S.L0.push(rod); scene.add(rod); rod.visible=false;
const ore=new THREE.Mesh(new THREE.ConeGeometry(0.62,0.5,18),toon('#6a5e52')); ore.position.set(SH-2.35,0.25,-1.6); S.add(ore);
for(const [x,z] of [[-2.9,-1.0],[-2.6,-0.7],[-3.0,-0.5]]) cyl(0.18,0.2,0.42,'#9a7a52',SH+x,0.21,z,{seg:10});
const DTX=SH+1.15, DTZ=-0.95, DTH=0.76; box(1.2,0.05,0.55,'#6b4428',DTX,DTH,DTZ); for(const [dx,dz] of [[-0.55,-0.22],[0.55,-0.22],[-0.55,0.22],[0.55,0.22]]) box(0.04,DTH,0.04,'#4a2e1a',DTX+dx,DTH/2,DTZ+dz);
const glass=new THREE.MeshBasicMaterial({color:'#bfe6f0',transparent:true,opacity:0.55});
for(let i=0;i<5;i++){ const g=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.04,0.16+0.04*(i%2),10),glass); g.position.set(DTX-0.45+i*0.17,DTH+0.1,DTZ-0.08); scene.add(g); }
const flagT=ctex(300,200,(g,W,H)=>{ g.fillStyle='#f6f2ea'; g.fillRect(0,0,W,H/2); g.fillStyle='#d42a3a'; g.fillRect(0,H/2,W,H/2); g.strokeStyle=INK; g.lineWidth=6; g.strokeRect(3,3,W-6,H-6); });
const FLX=DTX+0.42, FLY=DTH+0.42, FLZ=DTZ+0.05; cyl(0.008,0.008,0.5,'#5a3a22',FLX-0.16,DTH+0.25,FLZ,{seg:6}); plane(0.3,0.2,flagT,FLX,FLY,FLZ,{fog:false});
const bucket=cyl(0.15,0.12,0.28,'#7d878c',SH+1.75,0.14,-0.1,{seg:16}); const drops=[]; for(let i=0;i<3;i++){ const d=new THREE.Mesh(new THREE.SphereGeometry(0.025,6,5),new THREE.MeshBasicMaterial({color:'#a8d8f6'})); d.layers.set(1); scene.add(d); drops.push(d); }
const cyl2=cyl(0.25,0.25,0.6,'#7a5a3a',SH+2.6,0.3,1.2,{seg:14}); cyl(0.2,0.22,0.4,'#9a7a52',SH-2.5,0.2,1.3,{seg:10});
const vialR=new THREE.Group(), vialP=new THREE.Group(); [vialR,vialP].forEach((v,i)=>{ const gl=new THREE.Mesh(new THREE.CylinderGeometry(0.036,0.036,0.17,12),glass); v.add(gl); const c=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,0.11,12),new THREE.MeshBasicMaterial({color:i?'#ff9ad8':'#7dffe6'})); c.position.y=-0.025; v.add(c); scene.add(v); v.visible=false; });
const vrGlow=sprite(GLOW_C,0.5), vpGlow=sprite(glowTex('rgba(255,190,240,0.9)'),0.3);
const vialL=new THREE.PointLight('#9ffff0',0,3,1.5); scene.add(vialL);

// ===== E: NOBEL hall (x≈-240) =====
const EH=4.2; floor(NO,-0.3,10,7,'#ffffff',plankTex('#a8784a'));
const curT=ctex(512,512,(g,W,H)=>{ for(let i=0;i<16;i++){ const gr=g.createLinearGradient(i*32,0,i*32+32,0); gr.addColorStop(0,'#1f2f62'); gr.addColorStop(0.5,'#3a55a0'); gr.addColorStop(1,'#1f2f62'); g.fillStyle=gr; g.fillRect(i*32,0,32,H); } },[3,1]);
wall(10,EH,NO,EH/2,-2.3,0,'#ffffff',curT); wall(7,EH,NO-4.4,EH/2,0.8,Math.PI/2,'#3a2e3a'); wall(7,EH,NO+4.4,EH/2,0.8,-Math.PI/2,'#3a2e3a'); ceil(NO,0.8,10,7,EH,'#2a2430');
const nobT=textTex(1500,300,(g,W,H)=>{ g.fillStyle='#f3e7c4'; g.fillRect(0,0,W,H); g.strokeStyle='#b8902a'; g.lineWidth=18; g.strokeRect(10,10,W-20,H-20); g.fillStyle='#6a4a10'; g.font='bold 118px DejaVu Sans'; g.fillText('НОБЕЛІВСЬКА ПРЕМІЯ',W/2,H/2+6); });
plane(3.4,0.68,nobT,NO,2.75,-2.25);
box(1.5,0.3,1.1,'#7a4a2a',NO,0.15,-1.4,{cast:false});
const plaqueT=(a,b)=>textTex(700,520,(g,W,H)=>{ g.fillStyle='#f3e7c4'; g.fillRect(0,0,W,H); g.strokeStyle='#b8902a'; g.lineWidth=18; g.strokeRect(10,10,W-20,H-20); g.fillStyle='#e8b730'; g.beginPath(); g.arc(W/2,170,95,0,7); g.fill(); g.strokeStyle='#8a6a10'; g.lineWidth=10; g.stroke();
  g.fillStyle='#6a4a10'; g.font='bold 60px DejaVu Sans'; g.fillText('N',W/2,172); g.fillStyle=INK; g.font='bold 82px DejaVu Sans'; g.fillText(a,W/2,350); g.font='bold 70px DejaVu Sans'; g.fillStyle='#8a2a1e'; g.fillText(b,W/2,450); });
const plaques=[[-1.35,'ФІЗИКА','1903'],[1.35,'ХІМІЯ','1911']].map(([dx,a,b])=>{ const g=new THREE.Group(); g.position.set(NO+dx,0,-1.55); scene.add(g);
  for(const s of [-1,1]){ const l=box(0.04,1.5,0.04,'#5a3a22',s*0.3,0.75,0,{parent:g}); l.rotation.z=-s*0.08; } plane(0.8,0.6,plaqueT(a,b),0,1.35,0.04,{parent:g,ry:dx>0?-0.2:0.2}); return g; });
const chand=sprite(GLOW_W,1.2); chand.position.set(NO,3.6,-0.6); chand.visible=true;
const stageL=new THREE.PointLight('#ffe2b0',0,7,1.2); stageL.position.set(NO,2.8,0.8); scene.add(stageL);
S.pot(NO-2.6,1.2,1.2,'#b8902a'); S.pot(NO+2.7,1.1,1.1,'#b8902a');
const medals=[0,1].map(()=>{ const g=new THREE.Group(); const d=new THREE.Mesh(new THREE.CylinderGeometry(0.055,0.055,0.012,20),toon('#e8b730',{emissive:'#5a3a00'})); d.rotation.x=Math.PI/2; g.add(d);
  const rb=new THREE.Mesh(new THREE.PlaneGeometry(0.03,0.12),toon('#2f62c4',{side:THREE.DoubleSide})); rb.position.y=0.08; g.add(rb); scene.add(g); g.visible=false; return g; });

// ===== F: WAR road 1914 (x≈-300) =====
floor(RD,-6,46,30,'#ffffff',S.tex.grass||null);
S.path([RD-16,0.3],[RD+16,0.3],2.3,'path');
for(const [x,z,h] of [[-4.5,-2.6,2.2],[-1.2,-3.6,1.8],[2.2,-2.9,2.4],[5.2,-3.8,1.9],[8,-2.4,2.0]]){ cyl(0.07,0.11,h,'#4a3a2e',RD+x,h/2,z,{seg:8}); const b=cyl(0.03,0.05,0.7,'#4a3a2e',RD+x+0.2,h*0.7,z,{seg:6}); b.rotation.z=-0.9; }
for(let i=0;i<9;i++){ const s=new THREE.Mesh(new THREE.SphereGeometry(0.22,10,8),toon('#b8a47a')); s.scale.set(1.3,0.55,0.8); s.position.set(RD-2.6+(i%5)*0.42,0.11+Math.floor(i/5)*0.2,-1.55); S.add(s); }
const frontT=textTex(700,220,(g,W,H)=>{ g.fillStyle='#e9dcc0'; g.fillRect(0,0,W,H); g.strokeStyle=INK; g.lineWidth=12; g.strokeRect(6,6,W-12,H-12); g.fillStyle=INK; g.font='bold 120px DejaVu Sans'; g.fillText('ФРОНТ →',W/2,H/2+6); });
cyl(0.04,0.05,1.7,'#5a3a22',RD+4.3,0.85,-1.1,{seg:8}); plane(0.9,0.28,frontT,RD+4.3,1.5,-1.06,{ry:-0.15});
const smoke=[]; for(let i=0;i<10;i++){ const s=sprite(smokeT,3); s.visible=true; smoke.push(s); }
S.hills(7,-28);
for(const [x,z] of [[-2.9,1.6],[3.3,1.7]]){ const s=new THREE.Mesh(new THREE.SphereGeometry(0.3,10,8),toon('#b8a47a')); s.scale.set(1.3,0.55,0.8); s.position.set(RD+x,0.15,z); S.add(s); }
// the X-ray car («petite Curie»)
const car=new THREE.Group(); scene.add(car); const CARZ=0.3;
{ const P=car; box(1.95,0.12,0.86,'#2e2e28',0,0.34,0,{parent:P}); box(1.05,0.9,0.9,'#e8e2d2',-0.45,0.85,0,{parent:P}); box(1.1,0.06,0.95,'#6a6a58',-0.45,1.32,0,{parent:P});
  box(0.42,0.36,0.74,'#4a5a3a',0.74,0.57,0,{parent:P}); box(0.5,0.24,0.86,'#4a5a3a',0.3,0.5,0,{parent:P}); box(0.03,0.36,0.03,'#2e2e28',0.53,0.92,0.33,{parent:P}); box(0.03,0.36,0.03,'#2e2e28',0.53,0.92,-0.33,{parent:P}); box(0.03,0.03,0.69,'#2e2e28',0.53,1.1,0,{parent:P});
  const rc=textTex(512,360,(g,W,H)=>{ g.fillStyle='#e8e2d2'; g.fillRect(0,0,W,H); g.fillStyle='#c8202a'; g.fillRect(W/2-40,30,80,180); g.fillRect(W/2-90,80,180,80); g.fillStyle=INK; g.font='bold 74px DejaVu Sans'; g.fillText('РЕНТГЕН',W/2,290); });
  plane(0.96,0.68,rc,-0.45,0.86,0.452,{parent:P}); plane(0.96,0.68,rc,-0.45,0.86,-0.452,{parent:P});
  const wh=new THREE.Mesh(new THREE.TorusGeometry(0.1,0.015,6,16),toon('#1e1e1e')); wh.position.set(0.5,0.88,0.02); wh.rotation.y=Math.PI/2; wh.rotation.x=0.4; P.add(wh);
  const lamp=new THREE.Mesh(new THREE.SphereGeometry(0.06,10,8),toon('#f3e7a0',{emissive:'#6a5a10'})); lamp.position.set(0.97,0.62,0.28); P.add(lamp); }
const wheels=[]; for(const [x,z] of [[-0.62,0.45],[0.66,0.45],[-0.62,-0.45],[0.66,-0.45]]){ const w=new THREE.Group(); w.position.set(x,0.22,z); car.add(w); const t=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.22,0.1,16),toon('#1e1e1e')); t.rotation.x=Math.PI/2; w.add(t); const sp=box(0.36,0.05,0.11,'#a8a090',0,0,0,{parent:w}); const sp2=box(0.05,0.36,0.11,'#a8a090',0,0,0,{parent:w}); wheels.push(w); }
car.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; if(!S.L0.includes(o)) S.L0.push(o); } });
const CAR0=RD-4.6, CAR1=RD-1.4, CAR2=RD-0.9, CAR3=RD+1.0;
const carX=f=>{ if(f<CUT.F+60) return lerp(CAR0,CAR1,sstep(CUT.F,CUT.F+60,f)*0.15+0.85*clamp((f-CUT.F)/60,0,1)); if(f<FRONT-6) return lerp(CAR1,CAR2,(f-CUT.F-60)/Math.max(1,FRONT-6-CUT.F-60)); return lerp(CAR2,CAR3,sstep(FRONT-6,FRONT+26,f)); };
const dust=[]; for(let i=0;i<8;i++) dust.push(sprite(smokeT,0.5));
const tube=new THREE.Group(); { const gl=new THREE.Mesh(new THREE.CylinderGeometry(0.032,0.032,0.2,12),glass); tube.add(gl); const c=new THREE.Mesh(new THREE.CylinderGeometry(0.027,0.027,0.12,12),new THREE.MeshBasicMaterial({color:'#7dffe6'})); c.position.y=-0.035; tube.add(c); } scene.add(tube); tube.visible=false;
const tubeGlow=sprite(GLOW_C,0.36);

// ---------- actors ----------
const actors=await S.loadActors(['specs/curie.json','specs/pierre.json','specs/hazmat.json','specs/gendarme.json','specs/student.json','specs/soldier.json','specs/teacher.json']);
const AA=actors.map(a=>({P:a.man.prop,M:a.man.spec.motion}));
const armL=i=>AA[i].P.LUA+AA[i].P.LLA;
function mixPose(a,b,t){ const o={}; for(const k of new Set([...Object.keys(a),...Object.keys(b)])){ const va=a[k]??b[k], vb=b[k]??a[k]; if(Array.isArray(vb)) o[k]=vb.map((v,j)=>typeof v==='number'?lerp(va[j]??v,v,t):v); else if(typeof vb==='number') o[k]=lerp(va,vb,t); else o[k]=t<0.5?va:vb; } return o; }
function shiftY(p,dy){ if(!dy) return p; const q={...p}; for(const k of ['hip','footL','footR','handL','handR']) if(q[k]){ q[k]=q[k].slice(); q[k][1]+=dy; } return q; }
function shiftX(p,dx){ if(!dx) return p; const q={...p}; for(const k of ['hip','footL','footR','handL','handR']) if(q[k]){ q[k]=q[k].slice(); q[k][0]+=dx; } return q; }
const seqp=(list,bl=7)=>f=>{ let i=0; while(i+1<list.length&&f>=list[i+1][0]) i++; const cur=list[i][1](f); if(i>0&&f<list[i][0]+bl){ return mixPose(list[i-1][1](f),cur,sstep(list[i][0],list[i][0]+bl,f)); } return cur; };
function track(segs){ return f=>{ for(let i=0;i<segs.length;i++){ const s=segs[i]; if(f>=s.f0&&f<s.f1){ let p=s.pose(f); const pv=segs[i-1];
      if(s.bl&&pv&&pv.f1===s.f0&&pv.F===s.F&&f<s.f0+s.bl) p=mixPose(pv.pose(f),p,sstep(s.f0,s.f0+s.bl,f)); const dy=s.dy?s.dy(f):0, dx=s.dx?s.dx(f):0; return {F:s.F,z:s.z,p:shiftX(shiftY(p,dy),dx),dy,seg:s}; } } return null; }; }
const G=(i,name,F,x,f0,f1,o)=>gesture(name,AA[i].P,AA[i].M,F,x,f0,f1,o);
const M_=(i,F,x,o={})=>()=>mk(AA[i].P,F,{x,...o});
const W_=(i,F,f0,f1,x0,x1,T=20,o={})=>walker(AA[i].P,AA[i].M,f0,f1,F*x0,F*x1,T,o);

// 0 · Marie
const A0=armL(0);
const STX=SH-0.78, STZ=-0.3;
const stirPose=f=>{ const w=f*0.22, c=Math.cos(w), s=Math.sin(w); return mk(AA[0].P,1,{x:STX,lean:0.18+0.05*s,tilt:-0.05,hl:[0.3+0.07*c,-A0*0.28+0.05*s],hr:[0.36+0.07*c,-A0*0.18+0.05*s]}); };
const vialUp=(o={})=>M_(0,1,STX+0.25,{tilt:-0.12,hl:[0.12,-A0*0.8],hr:[0.24,A0*0.35],...o});
const carSeat=o=>M_(0,1,0,{lean:0.05,hl:[0.28,-A0*0.25],hr:[0.3,-A0*0.2],...o});
const trC=track([
  {f0:CUT.B,f1:CUT.U,F:1,z:0.05,pose:seqp([[CUT.B,W_(0,1,CUT.B,WAR0+60,WA-2.0,WA-0.38,22,{lean:0.08})],[WAR0+60,M_(0,1,WA-0.38,{tilt:-0.1})],[ZAS,G(0,'scared',1,WA-0.38,ZAS,ZAS+16)],[ZAS+18,M_(0,1,WA-0.38,{lean:-0.05,tilt:0.18,hl:[0.06,-A0*0.9],hr:[0.02,-A0*0.92]})]])},
  {f0:CUT.U,f1:CUT.C,F:1,z:0.05,pose:seqp([[CUT.U,M_(0,1,UN-0.2,{lean:0.12,tilt:-0.08,hl:[0.25,-A0*0.45],hr:[0.3,-A0*0.4]})],[TAEM,G(0,'think',1,UN-0.2,TAEM,TAEM+30)],[LET+22,G(0,'run',-1,UN-0.2,LET+22,CUT.C,{to:UN-2.8})]])},
  {f0:CUT.C,f1:FIRST-4,F:1,z:BEDZ,dx:f=>f>HOL?0.012*Math.sin(f*2.4):0,pose:seqp([[CUT.C,M_(0,1,BEDX,{hl:[0.2,-A0*0.4],hr:[0.25,-A0*0.35]})],[HOL,M_(0,1,BEDX,{lean:0.08,tilt:0.08,hl:[0.12,-A0*0.15],hr:[0.16,-A0*0.1]})],[ODYA+8,M_(0,1,BEDX,{lean:0.05,tilt:-0.12,hl:[0.1,-A0*0.1],hr:[0.14,-A0*0.05]})]])},
  {f0:FIRST-4,f1:CUT.D,F:1,z:0.05,pose:seqp([[FIRST-4,G(0,'jump',1,BEDX+0.2,FIRST-4,FIRST+16,{to:AT+0.85})],[FIRST+16,M_(0,1,AT+0.85,{hr:[0.22,A0*0.2]})],[PERSH,G(0,'cheer',1,AT+0.85,PERSH,PERSH+30)]])},
  {f0:CUT.D,f1:SHED+20,F:1,z:0.0,pose:seqp([[CUT.D,M_(0,1,SH-0.45,{tilt:-0.05})],[KYU-4,G(0,'wave',1,SH-0.45,KYU-4,KYU+24)]])},
  {f0:SHED+20,f1:STIR-4,F:1,z:STZ,bl:8,pose:W_(0,-1,SHED+20,STIR-4,-(SH-0.45),-STX,20)},
  {f0:STIR-4,f1:DRIB-6,F:1,z:STZ,bl:8,pose:stirPose},
  {f0:DRIB-6,f1:CUT.E,F:1,z:STZ,bl:8,pose:seqp([[DRIB-6,vialUp()],[RAD,vialUp({tilt:0.12,lean:-0.06,hr:[0.3,A0*0.45]})],[RAD+22,vialUp({tilt:0.1})]])},
  {f0:CUT.E,f1:CUT.F,F:1,z:0.0,pose:seqp([[CUT.E,M_(0,1,NO-0.12,{tilt:-0.05})],[FIZ,G(0,'bow',1,NO-0.12,FIZ,FIZ+28)],[N2,M_(0,1,NO-0.12,{hl:[0.1,-A0*0.8],hr:[0.06,-A0*0.82]})],[HIM,G(0,'bow',1,NO-0.12,HIM,HIM+26)],[YED,M_(0,1,NO-0.12,{tilt:-0.1,hl:[0.05,-A0*0.6],hr:[0.08,-A0*0.62]})],[DVOH,G(0,'cheer',1,NO-0.12,DVOH,DVOH+30)]])},
  {f0:CUT.F,f1:POCK,F:1,z:CARZ,dy:()=>0.0,dx:f=>carX(f)+0.28,pose:carSeat()},
  {f0:POCK,f1:CUT.G,F:1,z:0.72,pose:seqp([[POCK,M_(0,1,RD+2.35,{hr:[0.26,A0*0.35],tilt:-0.1})],[KYSH-4,M_(0,1,RD+2.35,{hr:[0.06,-A0*0.82],hl:[0.08,-A0*0.8]})],[KYSH+14,G(0,'shrug',1,RD+2.35,KYSH+14,KYSH+40)]])},
]);
// 1 · Pierre
const A1=armL(1);
const trP=track([
  {f0:CUT.D,f1:SHED+10,F:-1,z:-0.1,pose:seqp([[CUT.D,W_(1,-1,CUT.D,KYU-6,SH+2.3,SH+0.45,20)],[KYU-6,G(1,'bow',-1,SH+0.45,KYU-6,KYU+20)],[KYU+20,M_(1,-1,SH+0.45,{tilt:0.08})]])},
  {f0:SHED+10,f1:STIR+10,F:1,z:-0.4,bl:6,pose:W_(1,1,SHED+10,STIR+10,SH+0.45,SH+0.95,20)},
  {f0:STIR+10,f1:RES,F:-1,z:-0.4,pose:seqp([[STIR+10,M_(1,-1,SH+0.95,{lean:0.1,hl:[0.3,-A1*0.4],hr:[0.25,-A1*0.5]})],[TON,G(1,'think',-1,SH+0.95,TON,TON+30)]])},
  {f0:RES,f1:CUT.E,F:-1,z:-0.4,bl:6,pose:seqp([[RES,W_(1,-1,RES,RES+30,SH+0.95,SH+0.35,20)],[RES+30,M_(1,-1,SH+0.35,{tilt:0.05})],[SVIT,G(1,'scared',-1,SH+0.35,SVIT,SVIT+14)],[POL-4,M_(1,-1,SH+0.35,{hl:[0.1,-A1*0.8],hr:[0.24,A1*0.3],tilt:-0.08})]])},
  {f0:CUT.E,f1:N2-2,F:-1,z:-0.25,pose:seqp([[CUT.E,M_(1,-1,NO+0.82,{tilt:0.05})],[FIZ+6,G(1,'bow',-1,NO+0.82,FIZ+6,FIZ+32)]])},
]);
// 2 · archivist in the protective suit
const A2=armL(2); const HZX=AR-0.12;
const holdNB=o=>M_(2,1,HZX,{tilt:-0.1,hr:[0.34,-A2*0.2],hl:[0.32,-A2*0.25],...o});
const trH=track([
  {f0:0,f1:CUT.B,F:1,z:0.25,pose:seqp([[0,M_(2,1,HZX,{lean:0.2,hl:[0.4,-A2*0.42],hr:[0.38,-A2*0.36]})],[18,M_(2,1,HZX,{lean:0.12,hl:[0.36,-A2*0.3],hr:[0.4,-A2*0.05]})],[34,M_(2,1,HZX,{lean:0.22,hl:[0.38,-A2*0.5],hr:[0.42,-A2*0.4]})],[RADIO,holdNB()],[KOST-8,G(2,'shrug',1,HZX,KOST-8,KOST+24)],[KOST+24,holdNB()]])},
  {f0:CUT.G,f1:TOTAL,F:1,z:0.25,pose:seqp([[CUT.G,holdNB()],[TRISH-2,G(2,'scared',1,HZX,TRISH-2,TRISH+20)],[TRISH+20,holdNB({lean:-0.12,tilt:0.15,hr:[0.42,A2*0.1],hl:[0.4,-A2*0.15]})]])},
]);
// 3 · gendarme
const A3=armL(3);
const trG=track([{f0:CUT.B,f1:CUT.U,F:-1,z:-0.8,pose:seqp([[CUT.B,M_(3,-1,WA+0.2,{tilt:0.05})],[WAR0+10,M_(3,-1,WA+0.2,{hl:[-0.2,A3*0.1],tilt:-0.05})],[WAR0+50,M_(3,-1,WA+0.2)],[UNIV-4,M_(3,-1,WA+0.2,{lean:0.08,hl:[0.42,A3*0.15],hr:[0.05,-A3*0.85]})],[ZAS-4,G(3,'angry_stomp',-1,WA+0.2,ZAS-4,ZAS+22)],[ZAS+22,M_(3,-1,WA+0.2,{hl:[0.42,A3*0.15],hr:[0.05,-A3*0.85]})]])}]);
// 4 · student girl
const A4=armL(4);
const trS=track([
  {f0:CUT.U,f1:CUT.C,F:-1,z:-0.95,pose:seqp([[CUT.U,M_(4,-1,UN-1.05,{lean:0.1,hl:[0.25,A4*0.3],hr:[0.1,-A4*0.8]})],[LET+8,G(4,'scared',-1,UN-1.05,LET+8,LET+24)],[LET+24,G(4,'run',-1,UN-1.05,LET+24,CUT.C,{to:UN-2.9})]])},
  {f0:CUT.E,f1:CUT.F,F:1,z:0.55,pose:seqp([[CUT.E,M_(4,1,NO-1.8)],[FIZ+4,G(4,'cheer',1,NO-1.8,FIZ+4,FIZ+34)],[HIM+4,G(4,'cheer',1,NO-1.8,HIM+4,HIM+34)],[DVOH+4,G(4,'cheer',1,NO-1.8,DVOH+4,DVOH+34)]])},
]);
// 5 · soldier
const A5=armL(5);
const trSo=track([{f0:CUT.F,f1:CUT.G,F:-1,z:-0.35,pose:seqp([[CUT.F,M_(5,-1,RD+3.25)],[FRONT-10,G(5,'wave',-1,RD+3.25,FRONT-10,FRONT+26)],[POCK+4,M_(5,-1,RD+3.25)],[PROB+4,G(5,'scared',-1,RD+3.25,PROB+4,PROB+20)],[KYSH+4,G(5,'facepalm',-1,RD+3.25,KYSH+4,KYSH+30)]])}]);
// 6 · teacher (male student in Warsaw, lecturer underground, guest in Stockholm)
const A6=armL(6);
const trT=track([
  {f0:CUT.B,f1:WAR0+62,F:1,z:-0.95,pose:W_(6,1,CUT.B,WAR0+62,WA-1.3,WA+0.75,20)},
  {f0:CUT.U,f1:CUT.C,F:-1,z:-0.95,pose:seqp([[CUT.U,G(6,'point',-1,UN+0.85,CUT.U,CUT.U+24)],[TAEM+10,M_(6,-1,UN+0.85,{hr:[-0.3,A6*0.6],tilt:0.05})],[LET+14,G(6,'scared',-1,UN+0.85,LET+14,LET+28)],[LET+28,G(6,'run',-1,UN+0.85,LET+28,CUT.C,{to:UN-1.6})]])},
  {f0:CUT.E,f1:CUT.F,F:-1,z:0.6,pose:seqp([[CUT.E,M_(6,-1,NO+1.9)],[FIZ+2,G(6,'cheer',-1,NO+1.9,FIZ+2,FIZ+32)],[HIM+2,G(6,'cheer',-1,NO+1.9,HIM+2,HIM+32)],[DVOH+2,G(6,'cheer',-1,NO+1.9,DVOH+2,DVOH+32)]])},
]);
const TRACK=[trC,trP,trH,trG,trS,trSo,trT];
const EMO=[
  makeEmotionTrack([[0,'neutral'],[CUT.B,'happy'],[UNIV,'surprise'],[ZAS,'shock'],[ZAS+18,'sad'],[CUT.U,'neutral'],[TAEM,'smug'],[LET+16,'fear'],[CUT.C,'sad'],[HOL,'fear'],[FIRST,'joy'],[PERSH,'laugh'],[CUT.D,'happy'],[KYU,'joy'],[SHED+20,'neutral'],[TON,'anger'],[DRIB,'surprise'],[SVIT,'joy'],[RAD,'laugh'],[POL,'happy'],[CUT.E,'happy'],[FIZ,'joy'],[N2,'neutral'],[HIM,'joy'],[YED,'smug'],[DVOH,'laugh'],[CUT.F,'anger'],[FRONT,'smug'],[POCK,'happy'],[KYSH+14,'smug']],[CUT.B+30,CUT.U+20,CUT.C+30,CUT.D+20,STIR+30,CUT.E+20,ONLY+10,CUT.F+30,POCK+20]),
  makeEmotionTrack([[0,'neutral'],[CUT.D,'happy'],[KYU,'joy'],[STIR,'neutral'],[RES,'happy'],[SVIT,'shock'],[RAD,'joy'],[POL,'smug'],[CUT.E,'happy'],[FIZ,'joy']],[CUT.D+30,STIR+40,CUT.E+20]),
  makeEmotionTrack([[0,'neutral'],[RADIO,'surprise'],[KOST,'smug'],[CUT.G,'neutral'],[TRISH-2,'shock'],[TRISH+24,'fear']],[60,CUT.G+20]),
  makeEmotionTrack([[0,'smug'],[UNIV,'anger'],[ZAS-4,'rage'],[ZAS+30,'anger']],[CUT.B+20,CUT.B+90]),
  makeEmotionTrack([[0,'neutral'],[LET+8,'shock'],[CUT.E,'joy'],[FIZ,'laugh'],[HIM,'laugh']],[CUT.U+20,CUT.E+30]),
  makeEmotionTrack([[0,'neutral'],[FRONT-10,'happy'],[PROB,'surprise'],[PROB+6,'shock'],[KYSH+4,'fear']],[CUT.F+30]),
  makeEmotionTrack([[0,'happy'],[CUT.U,'neutral'],[LET+14,'shock'],[CUT.E,'happy'],[FIZ,'joy'],[HIM,'laugh']],[CUT.B+40,CUT.U+40,CUT.E+40]),
];
actors[0].man.setFaceFx(faceFx(fx('sweat',ZAS,ZAS+40),fx('blush',HOL,ODYA+20),fx('sweat',TON,PAL+30),fx('hearts',KYU,KYU+40),fx('sparks',SVIT,SVIT+40),fx('exclamation',RAD,RAD+30),fx('blush',FIZ,FIZ+40),fx('sparks',DVOH,DVOH+40)));
actors[1].man.setFaceFx(faceFx(fx('hearts',KYU,KYU+40),fx('exclamation',SVIT,SVIT+30)));
actors[2].man.setFaceFx(faceFx(fx('sweat',KOST,KOST+40),fx('exclamation',TRISH,TRISH+30),fx('sweat',TRISH+10,TOTAL)));
actors[3].man.setFaceFx(faceFx(fx('red_face',ZAS-4,CUT.U),fx('steam',ZAS,ZAS+40)));
actors[4].man.setFaceFx(faceFx(fx('exclamation',LET+8,LET+36)));
actors[5].man.setFaceFx(faceFx(fx('question',PROB+4,KYSH),fx('sweat',KYSH,CUT.G)));
actors[6].man.setFaceFx(faceFx(fx('exclamation',LET+14,LET+40)));

// ---------- comic overlays ----------
S.counter({from:0,to:4800,f0:RADIO,f1:CUT.B-2,label:'ГЕЙГЕР',style:'score',suffix:' кл/с',pos:'top-right'});
S.flashback(CUT.B,CUT.C,{sepia:0.55,vignette:0.6,grain:0.45,fade:8});
S.counter({from:1,to:1,f0:PERSH,f1:CUT.D-2,label:'НА КУРСІ',style:'badge',prefix:'№',pos:'top-center'});
S.counter({from:1,to:4,f0:MISH-8,f1:RES-4,label:'РОКИ',style:'score',pos:'top-left'});
S.counter({from:0,to:8,f0:TON-4,f1:RES-4,label:'РУДИ',style:'score',suffix:' т',pos:'top-right'});
const tgtVialR=[0,0,0], tgtVialP=[0,0,0], tgtTube=[0,0,0], tgtFlag=[FLX,FLY+0.12,FLZ];
S.callout({target:tgtVialR,text:'РАДІЙ · Ra',f0:RAD-2,f1:POL+6,dir:'auto'});
S.callout({target:tgtVialP,text:'ПОЛОНІЙ · Po',f0:POL+8,f1:POLSH-2,dir:'auto'});
S.callout({target:tgtFlag,text:'на честь Польщі',f0:POLSH,f1:CUT.E-2,dir:'auto'});
S.counter({from:1,to:1,f0:FIZ,f1:HIM-2,label:'НОБЕЛІВ',style:'score',pos:'top-right'});
S.counter({from:2,to:2,f0:HIM,f1:CUT.F-2,label:'НОБЕЛІВ',style:'score',pos:'top-right'});
S.callout({target:actors[0],text:'ЄДИНА В ІСТОРІЇ',f0:YED-2,f1:CUT.F-4,dir:'auto'});
S.callout({target:tgtTube,text:'радій у кишені!',f0:PROB,f1:CUT.G-4,dir:'auto'});
S.counter({from:0,to:9999,f0:CUT.G+4,f1:TOTAL,label:'ГЕЙГЕР',style:'score',suffix:' кл/с',pos:'top-right'});

// ---------- camera ----------
const AI=S.actorInfo;
const sub=(i,x,z,o={})=>actorSubject(AI[i],x,z,{id:i,...o});
const sH=sub(2,HZX,0.25), P_box=pointSubject([TBX+0.12,TBH+0.2,TBZ],0.5), P_nb=pointSubject([HZX+0.3,1.0,0.05],0.55);
const sCw=sub(0,WA-0.38,0.05), sGd=sub(3,WA+0.2,-0.8), sTw=sub(6,WA-0.3,-0.95), P_uni=pointSubject([WA+0.45,1.9,-1.7],3.0), P_ban=pointSubject([WA+1.5,1.4,-1.67],1.2);
const sCu=sub(0,UN-0.2,0.05), sTu=sub(6,UN+0.85,-0.95), sSu=sub(4,UN-1.05,-0.95), P_board=pointSubject([UN+0.95,1.5,-1.74],1.15);
const P_win=pointSubject([PWX,PWY,-1.58],1.1), sCb=sub(0,BEDX,BEDZ), sCf=sub(0,AT+0.85,0.05), P_pile=pointSubject([BEDX,0.75,BEDZ+0.2],0.75);
const sCd=sub(0,SH-0.45,0), sPd=sub(1,SH+0.45,-0.1), sCs=sub(0,STX,STZ), sPs=sub(1,SH+0.95,-0.4), sPr=sub(1,SH+0.35,-0.4), sCv=sub(0,STX+0.25,STZ);
const P_shed=pointSubject([SH+0.1,1.1,-0.6],2.7), P_cau=pointSubject([CAUX,0.7,CAUZ],0.6), P_ore=pointSubject([SH-2.35,0.35,-1.6],0.9), P_flag=pointSubject([FLX,FLY,FLZ],0.55);
const sCn=sub(0,NO-0.12,0), sPn=sub(1,NO+0.82,-0.25), sSn=sub(4,NO-1.8,0.55), sTn=sub(6,NO+1.9,0.6), P_hall=pointSubject([NO,1.6,-1.2],3.6), P_pl1=pointSubject([NO-1.35,1.35,-1.55],0.7), P_pl2=pointSubject([NO+1.35,1.35,-1.55],0.7);
const P_road=pointSubject([RD-2.2,0.9,0.1],2.8), sCar=x=>sub(0,x+0.28,CARZ), sCx=sub(0,RD+2.35,0.72), sSo=sub(5,RD+3.25,-0.35), P_sign=pointSubject([RD+4.3,1.4,-1.06],0.8);
const cam=autoCamera([
  {at:0,size:'MS',subj:groupSubject(sH,P_box),first:'flyin',move:'push',az:24,label:'hook: archivist opens the lead box'},
  {at:RADIO-2,size:'INSERT',subj:P_nb,move:'push',az:18,label:'INSERT the glowing notebook'},
  {at:KOST-10,size:'MS',subj:sH,move:'arc',az:30,label:'MS protective suit'},
  {at:CUT.B,cut:true,size:'WS',subj:groupSubject(P_uni,sGd),move:'crane',az:24,label:'cut: Warsaw, 1880s'},
  {at:WAR0+50,size:'MS',subj:groupSubject(sCw,sGd),move:'push',az:26,label:'MS Marie at the door'},
  {at:UNIV,size:'INSERT',subj:P_ban,move:'push',az:18,label:'INSERT «Жінкам — зась»'},
  {at:ZAS-2,size:'MS',subj:groupSubject(sGd,sCw),move:'push',az:24,label:'MS gendarme: ЗАСЬ!'},
  {at:CUT.U,cut:true,size:'WS',subj:groupSubject(sCu,sTu,sSu),move:'drift',az:24,label:'cut: secret room'},
  {at:TAEM,size:'MCU',subj:sCu,move:'push',az:28,label:'MCU Marie learning'},
  {at:LET-6,size:'INSERT',subj:P_board,move:'push',az:16,label:'INSERT board «летючий університет»'},
  {at:LET+8,size:'WS',subj:groupSubject(sCu,sTu,sSu),move:'pull',az:26,label:'WS alarm, they run'},
  {at:CUT.C,cut:true,size:'INSERT',subj:P_win,move:'push',az:14,label:'cut: Paris window'},
  {at:MANS,size:'MS',subj:sCb,move:'drift',az:26,label:'MS attic, bed'},
  {at:HOL+6,size:'MCU',subj:sCb,move:'push',az:22,label:'MCU shivering'},
  {at:ODYA-14,size:'MS',subj:P_pile,move:'pull',az:28,label:'MS clothes pile'},
  {at:FIRST,size:'MS',subj:groupSubject(sCf,sCb),move:'arc',az:24,label:'MS jumps out'},
  {at:PERSH+4,size:'MCU',subj:sCf,move:'push',az:28,label:'MCU first on course'},
  {at:CUT.D,cut:true,size:'MS',subj:groupSubject(sCd,sPd),move:'drift',az:26,label:'cut: meets Pierre'},
  {at:KYU,size:'MCU',subj:groupSubject(sCd,sPd),move:'push',az:22,label:'MCU hearts'},
  {at:SHED,size:'WS',subj:P_shed,move:'pull',az:30,label:'WS leaky shed'},
  {at:MISH,size:'MS',subj:groupSubject(sCs,P_cau),move:'push',az:24,label:'MS stirring'},
  {at:TON,size:'INSERT',subj:P_ore,move:'push',az:20,label:'INSERT tonnes of ore'},
  {at:PAL,size:'MCU',subj:sCs,move:'push',az:30,label:'MCU tired Marie'},
  {at:RES,size:'MS',subj:groupSubject(sCv,sPr),move:'drift',az:26,label:'MS result'},
  {at:DRIB+6,size:'CU',subj:sCv,move:'push',az:20,label:'CU tiny vial'},
  {at:TEMR,size:'MS',subj:groupSubject(sCv,sPr),move:'push',az:24,label:'MS glows in the dark'},
  {at:RAD,size:'CU',subj:sCv,move:'push',az:28,label:'CU «Радій!»'},
  {at:POL+4,size:'MCU',subj:sPr,move:'push',az:22,label:'MCU Pierre: polonium'},
  {at:POLSH,size:'INSERT',subj:P_flag,move:'push',az:16,label:'INSERT Polish flag'},
  {at:CUT.E,cut:true,size:'WS',subj:P_hall,move:'crane',az:24,label:'cut: Nobel hall'},
  {at:FIZ-4,size:'MS',subj:groupSubject(sCn,sPn),move:'push',az:26,label:'MS physics 1903'},
  {at:N2,size:'MS',subj:groupSubject(sCn,P_pl2),move:'push',az:14,label:'MS chemistry 1911'},
  {at:HIM+6,size:'MCU',subj:sCn,move:'push',az:24,label:'MCU second medal'},
  {at:ONLY,size:'WS',subj:groupSubject(sSn,sCn,sTn),move:'arc',az:30,label:'WS applause'},
  {at:YED,size:'CU',subj:sCn,move:'push',az:22,label:'CU «єдина»'},
  {at:DVOH,size:'MS',subj:sCn,move:'pull',az:26,label:'MS two sciences'},
  {at:CUT.F,cut:true,size:'WS',subj:P_road,move:'flyby',az:26,label:'cut: war road'},
  {at:KERM-4,size:'MCU',subj:sCar(carX(KERM+20)),move:'drift',az:22,label:'MCU at the wheel'},
  {at:RENT+6,size:'MS',subj:pointSubject([carX(RENT+40)-0.3,0.85,CARZ+0.45],1.6),move:'push',az:16,label:'MS the X-ray car'},
  {at:FRONT-12,size:'WS',subj:groupSubject(sCar(CAR3),sSo),move:'pull',az:26,label:'WS to the front'},
  {at:POCK,size:'MS',subj:groupSubject(sCx,sSo),move:'push',az:24,label:'MS test tube'},
  {at:KYSH,size:'MCU',subj:sCx,move:'push',az:28,label:'MCU into the pocket'},
  {at:CUT.G,cut:true,size:'MS',subj:groupSubject(sH,P_box),move:'drift',az:26,label:'cut: archive again'},
  {at:TRISH-4,size:'INSERT',subj:P_nb,move:'push',az:18,label:'INSERT Geiger crackles'},
  {at:GEIG-4,size:'MS',subj:sH,move:'pull',az:28,label:'MS final'},
],{total:TOTAL});
S.setCamera(cam.keys,{plan:cam.plan,people:cam.people});
if(cam.warn.length) console.warn('autoCamera:',cam.warn.join(' | '));
impactShake(S,{at:ZAS,frames:12,amp:0.6}); dutch(S,{from:ZAS-2,to:ZAS+26,deg:6});
impactShake(S,{at:TRISH,frames:14,amp:0.5});

// ---------- looks ----------
const LOOK={
  A:{fog:'#cdd6d8',near:7,far:30,hemi:2.2,sun:0.9,sunC:'#e8f2ff',sky:false,ar:1.6},
  B:{fog:'#e6d6bc',near:9,far:60,hemi:1.9,sun:3.1,sunC:'#ffd49a',sky:true},
  U:{fog:'#5a4634',near:9,far:30,hemi:1.4,sun:0.6,sunC:'#ffc27a',sky:false,candle:3.0},
  C:{fog:'#aab4c8',near:6,far:24,hemi:1.5,sun:0.6,sunC:'#bcd0ff',sky:false,att:1.4},
  C2:{fog:'#e3d4ba',near:6,far:24,hemi:2.1,sun:1.6,sunC:'#ffd9a0',sky:false,att:0.6},
  D:{fog:'#cdb894',near:7,far:28,hemi:1.8,sun:1.6,sunC:'#ffd9a0',sky:false,fire:1.6},
  Dd:{fog:'#1f2430',near:4,far:16,hemi:0.35,sun:0.1,sunC:'#8aa0c8',sky:false,fire:0.25,vial:3.2},
  E:{fog:'#3a3040',near:7,far:28,hemi:1.7,sun:1.4,sunC:'#ffe2b0',sky:false,stage:2.4},
  F:{fog:'#d9cdb8',near:10,far:70,hemi:1.7,sun:2.6,sunC:'#ffd2a0',sky:true},
  G:{fog:'#cdd6d8',near:7,far:30,hemi:2.2,sun:0.9,sunC:'#e8f2ff',sky:false,ar:1.6},
};
let curLook=null;
function look(t){ if(curLook===t) return; curLook=t; const L=LOOK[t]; scene.fog.color.set(L.fog); S.setFogBase(L.near,L.far); S.hemi.intensity=L.hemi; S.sun.intensity=L.sun; S.sun.color.set(L.sunC); S.sky.visible=L.sky;
  arLight.intensity=L.ar||0; candleL.intensity=L.candle||0; attLight.intensity=L.att||0; fireL.intensity=L.fire||0; stageL.intensity=L.stage||0; vialL.intensity=L.vial||0; scene.background=new THREE.Color(L.fog); }
const lookKey=(tk,f)=>tk==='C'&&f>=FIRST-4?'C2':tk==='D'&&f>=TEMR-3&&f<POLSH+20?'Dd':tk;

const prev=(i,f)=>{ const s=TRACK[i](f); return s?rig(s.p,actors[i].man.prop):null; };
// Geiger crackle: deterministic pops, denser as the counter climbs
const crackle=(f0,f1,base,gain)=>{ const out=[]; let f=f0; let k=0; while(f<f1){ out.push({f:Math.round(f),name:'pop',gain:gain-(k%3)*3}); const dens=base*(0.35+0.65*(1-(f-f0)/(f1-f0))); f+=Math.max(1.5,dens*(0.6+0.8*((k*0.618)%1))); k++; } return out; };
const SFX=[
  {f:20,name:'door',gain:-10},...crackle(RADIO,CUT.B-6,7,-14),{f:KOST,name:'beep',gain:-14},
  {f:CUT.B-2,name:'whoosh',gain:-10},{f:CUT.B+12,name:'step',gain:-12},{f:CUT.B+34,name:'step',gain:-12},{f:WAR0+60,name:'door',gain:-10},{f:ZAS,name:'thud',gain:-2},{f:ZAS+2,name:'gasp',gain:-6},
  {f:CUT.U-2,name:'whoosh',gain:-10},{f:TAEM+6,name:'paper',gain:-8},{f:LET+8,name:'alarm',gain:-14},{f:LET+24,name:'swoosh',gain:-8},
  {f:CUT.C-2,name:'whoosh',gain:-10},...PILE_T.map((t,i)=>({f:t+8,name:'rustle',gain:-8-(i%2)*3})),{f:HOL+10,name:'cough',gain:-10},{f:FIRST+12,name:'thud',gain:-6},{f:PERSH+4,name:'bell',gain:-6},
  {f:CUT.D-2,name:'whoosh',gain:-10},{f:KYU,name:'ding',gain:-10},{f:SHED+4,name:'splash',gain:-16},{f:MISH,name:'pour',gain:-12},{f:TON+4,name:'thud',gain:-10},{f:PAL,name:'pour',gain:-12},
  {f:DRIB+4,name:'ding',gain:-10},{f:TEMR,name:'whoosh',gain:-12},{f:RAD,name:'bell',gain:-6},{f:POL+8,name:'ding',gain:-10},{f:POLSH,name:'pop',gain:-10},
  {f:CUT.E-2,name:'whoosh',gain:-10},{f:FIZ+4,name:'laugh',gain:-14},{f:FIZ,name:'bell',gain:-8},{f:HIM,name:'bell',gain:-6},{f:HIM+6,name:'laugh',gain:-14},{f:DVOH,name:'ding',gain:-8},
  {f:CUT.F-2,name:'whoosh',gain:-8},{f:CUT.F+40,name:'whoosh',gain:-14},{f:FRONT+20,name:'thud',gain:-12},{f:PROB+2,name:'pop',gain:-8},{f:PROB+8,name:'gasp',gain:-8},{f:KYSH,name:'plop',gain:-6},
  {f:CUT.G-2,name:'whoosh',gain:-10},...crackle(CUT.G+4,TOTAL-4,4,-12),{f:TRISH,name:'comic_boing',gain:-8},{f:TOTAL-20,name:'ding',gain:-8},
];
const KEYF=[20,RADIO+20,KOST+6,CUT.B+30,WAR0+60,UNIV+10,ZAS+8,ZAS+40,CUT.U+20,TAEM+14,LET+2,LET+30,CUT.C+10,MANS+14,HOL+20,ODYA+10,FIRST+14,PERSH+16,CUT.D+30,KYU+10,SHED+30,MISH+20,TON+12,PAL+10,RES+20,DRIB+20,TEMR+20,RAD+10,POL+20,POLSH+10,CUT.E+20,FIZ+14,N2+20,HIM+16,ONLY+20,YED+12,DVOH+20,CUT.F+30,KERM+20,RENT+20,FRONT+20,POCK+12,KYSH+16,CUT.G+20,TRISH+10,TOTAL-10];
const CAPS={}; for(const k of KEYF){ const p=T.phrases.find(q=>k/FPS>=q.start-0.2&&k/FPS<=q.end+0.6); CAPS[k]=takeAt(k)+' · '+(p?p.text:''); }
window.META={sfx:SFX,total:TOTAL,keys:KEYF,captions:CAPS,C:0,beats:Object.fromEntries(TAKES.map(t=>[t[0],t[1]])),setting:'custom',actors:actors.length,vo:'scene/curie/vo_timing.json',camPlan:cam.plan,camWarn:cam.warn};

// ---------- per frame ----------
window.renderFrame=async function(f,hero){
  const tk=takeAt(f); look(lookKey(tk,f));
  S.applyCamera(f,hero);
  S.sky.position.copy(camera.position);
  const qa=[]; const H={};
  actors.forEach((a,i)=>{
    const s=TRACK[i](f);
    if(!s){ a.card.visible=false; S.footShadows(i*2,{F:1,cx:0,z:0},{footL:[0,9,0],footR:[0,9,0]},f); return; }
    a.card.visible=true;
    const R=rig(s.p,a.man.prop), e=EMO[i](f);
    const st={F:s.F,cx:R.hip[0],z:s.z};
    a.man.draw(f,R,prev(i,f-1),prev(i,f-2),e.w,e.blink,emptyFx(),R.hip[0]);
    S.placeCard(a.card,st,f);
    const hidden=i===0&&((tk==='C'&&f<FIRST-4)||(tk==='F'&&f<POCK));
    S.footShadows(i*2,st,hidden?{footL:[0,9,0],footR:[0,9,0]}:s.p,f);
    H[i]={L:S.cardW(st,f,R.handL),R:S.cardW(st,f,R.handR),head:S.cardW(st,f,R.head),chest:S.cardW(st,f,[R.hip[0]+0.02*s.F,R.hip[1]+0.2]),pocket:S.cardW(st,f,[R.hip[0]+0.06*s.F,R.hip[1]-0.02]),st};
    qa.push({st,R,P:a.man.prop,card:a.card});
  });
  const n=S.cardNormal(f);
  const atHand=(o,h,off=0.12,dy=0)=>o.position.set(h[0]+n[0]*off,h[1]+dy,h[2]+n[2]*off);
  // --- archive: lid, notebook, Geiger ---
  const arch=tk==='A'||tk==='G';
  const open=tk==='G'?1:sstep(18,34,f); lid.rotation.x=-1.9*open;
  notebook.visible=arch; geiger.visible=arch&&!!H[2];
  if(arch&&H[2]){ const inBox=[TBX+0.12,TBH+0.13,TBZ]; const hand=[H[2].R[0]+n[0]*0.14,H[2].R[1]+0.04,H[2].R[2]+n[2]*0.14];
    const k=tk==='G'?1:sstep(36,RADIO,f); notebook.position.set(lerp(inBox[0],hand[0],k),lerp(inBox[1],hand[1],k),lerp(inBox[2],hand[2],k)); notebook.rotation.set(lerp(0,1.25,k),0.4*k,0);
    atHand(geiger,H[2].L,0.15,0.02); geiger.rotation.set(0,0,0.2);
    const gl=tk==='G'?1+0.4*sstep(TRISH-4,TRISH+4,f):sstep(28,RADIO+6,f); const fl=0.85+0.15*Math.sin(f*0.9);
    nbGlow.visible=gl>0.01; nbGlow.position.copy(notebook.position); const sc=(0.45+0.25*gl)*fl; nbGlow.scale.set(sc,sc,1); nbGlow.material.opacity=Math.min(1,gl);
    nbLight.position.copy(notebook.position); nbLight.intensity=1.6*gl*fl; } else { nbGlow.visible=false; nbLight.intensity=0; }
  sparks.forEach((s,k)=>{ s.visible=false; if(!arch) return; const on=tk==='A'?f>RADIO:f>CUT.G; if(!on) return; const t=((f*0.07+k*0.13)%1); const a=k*2.39; s.visible=true; s.position.set(notebook.position.x+Math.cos(a)*0.1*(1+t*2), notebook.position.y+t*0.35, notebook.position.z+Math.sin(a)*0.1); s.material.opacity=Math.sin(Math.PI*t)*(tk==='G'&&f>TRISH?1:0.6); const z=0.08+0.05*(tk==='G'&&f>TRISH?1:0); s.scale.set(z,z,1); });
  // --- Warsaw burst ---
  burstZas.visible=false; burstRad.visible=false;
  const shout=(spr,h,f0,f1,side,dy=0.3)=>{ if(f<f0||f>f1||!h) return; const k=sstep(f0,f0+5,f)*(1-sstep(f1-5,f1,f)); spr.visible=k>0.01; const sc=(0.42+0.05*Math.sin((f-f0)*0.6))*k; spr.scale.set(sc*1.6,sc*0.66,1); spr.position.set(h.head[0]+side*0.45,h.head[1]+dy,h.head[2]+0.1); };
  if(tk==='B') shout(burstZas,H[3],ZAS,ZAS+34,0.5,0.45);
  // --- underground candle ---
  flame.visible=tk==='U'; if(flame.visible){ const fl=0.9+0.12*Math.sin(f*1.7)+0.06*Math.sin(f*3.1); flame.scale.set(0.26*fl,0.36*fl,1); candleL.intensity=(LOOK.U.candle)*fl; }
  // --- attic: clothes pile, breath, scroll ---
  pile.forEach((m,i)=>{ m.visible=false; if(tk!=='C') return; const t0=PILE_T[i]; if(f<t0) return; m.visible=true; const yT=0.53+i*0.068, x=BEDX+0.04*Math.sin(i*2.1), z=BEDZ+0.22;
    if(f<t0+9){ const p=ballistic([x-0.5+0.15*(i%3),yT+0.9,z+0.3],[x,yT,z],9,f-t0); m.position.set(...p); m.rotation.set(0.3*(1-(f-t0)/9),0.2*Math.sin(i*1.3),0); } else { m.position.set(x,yT,z); m.rotation.set(0,0.12*Math.sin(i*1.3),0.02*Math.sin(i)); } });
  breath.forEach((s,k)=>{ s.visible=false; if(tk!=='C'||f<HOL-6||!H[0]) return; const t=((f+k*12)%48)/48; s.visible=true; s.position.set(H[0].head[0]+0.18+t*0.3,H[0].head[1]-0.05+t*0.15,H[0].head[2]+0.15); const z=0.12+t*0.25; s.scale.set(z,z,1); s.material.opacity=0.6*Math.sin(Math.PI*t)*(f<FIRST?1:0.4); });
  scroll.visible=tk==='C'&&f>=FIRST+8&&!!H[0]; if(scroll.visible){ atHand(scroll,H[0].R,0.12,0.02); scroll.rotation.set(0,0,0.9); }
  // --- shed ---
  const shed=tk==='D';
  beams.forEach(b=>b.visible=shed&&f<TEMR-3); beamM.opacity=0.14+0.03*Math.sin(f*0.05);
  fireG.visible=shed; if(shed){ const fl=0.85+0.15*Math.sin(f*1.3)+0.08*Math.sin(f*2.9); fireG.scale.set(0.75*fl,0.5*fl,1); fireG.material.opacity=f>=TEMR-3&&f<POLSH+20?0.5:1; }
  brew.rotation.z=-f*0.05;
  cauSteam.forEach((s,k)=>{ s.visible=shed; const t=((f*0.5+k*20)%120)/120; s.position.set(CAUX-0.15+(k%3)*0.15,0.72+t*1.2,CAUZ+((k*0.37)%1)*0.2); const z=0.3+t*0.6; s.scale.set(z,z,1); s.material.opacity=0.35*Math.sin(Math.PI*t); });
  ore.scale.set(1,1,1); const oreK=1-0.7*sstep(MISH,RES,f); ore.scale.set(0.5+0.5*oreK,oreK,0.5+0.5*oreK); ore.position.y=0.25*oreK;
  drops.forEach((d,k)=>{ d.visible=shed; const t=((f+k*13)%40)/40; d.position.set(SH+1.75,DH-0.05-t*(DH-0.3),-0.1); });
  rod.visible=shed&&f>=STIR-4&&f<DRIB-6&&!!H[0];
  if(rod.visible){ const a=new THREE.Vector3((H[0].L[0]+H[0].R[0])/2+n[0]*0.06,(H[0].L[1]+H[0].R[1])/2,(H[0].L[2]+H[0].R[2])/2+n[2]*0.06); const w=f*0.22; const b=new THREE.Vector3(CAUX+0.12*Math.cos(w),0.5,CAUZ+0.12*Math.sin(w));
    const top=a.clone().add(a.clone().sub(b).normalize().multiplyScalar(0.18)); const mid=top.clone().add(b).multiplyScalar(0.5); rod.position.copy(mid); rod.scale.set(1,top.distanceTo(b),1); rod.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(top).normalize()); }
  vialR.visible=shed&&f>=DRIB-6&&!!H[0]; vrGlow.visible=false; vpGlow.visible=false; vialP.visible=false;
  if(vialR.visible){ atHand(vialR,H[0].R,0.13,0.06); tgtVialR[0]=vialR.position.x; tgtVialR[1]=vialR.position.y+0.05; tgtVialR[2]=vialR.position.z;
    const g=sstep(SVIT-4,TEMR+6,f), fl=0.9+0.1*Math.sin(f*0.8); vrGlow.visible=g>0.01; vrGlow.position.copy(vialR.position); const z=(0.25+0.35*g)*fl; vrGlow.scale.set(z,z,1); vrGlow.material.opacity=g; vialL.position.copy(vialR.position); }
  if(shed&&f>=POL-4&&H[1]){ vialP.visible=true; atHand(vialP,H[1].R,0.13,0.06); tgtVialP[0]=vialP.position.x; tgtVialP[1]=vialP.position.y+0.05; tgtVialP[2]=vialP.position.z; vpGlow.visible=true; vpGlow.position.copy(vialP.position); const z=0.28+0.04*Math.sin(f*0.7); vpGlow.scale.set(z,z,1); }
  // --- Nobel ---
  plaques[0].visible=tk==='E'&&f>=FIZ-2; plaques[1].visible=tk==='E'&&f>=HIM-2;
  plaques.forEach((p,i)=>{ const f0=i?HIM-2:FIZ-2; const k=sstep(f0,f0+8,f); p.scale.set(1,Math.max(0.01,k),1); });
  chand.visible=tk==='E';
  medals.forEach((m,i)=>{ m.visible=tk==='E'&&!!H[0]&&f>=(i?HIM:FIZ+6); if(!m.visible) return; const c=H[0].chest; m.position.set(c[0]+n[0]*0.05+(i?0.07:-0.03),c[1]-(i?0.03:0),c[2]+n[2]*0.05); const k=sstep(i?HIM:FIZ+6,(i?HIM:FIZ+6)+6,f); m.scale.set(k,k,k); m.rotation.y=Math.atan2(n[0],n[2]); });
  // --- war road: car, dust, smoke, tube ---
  car.visible=tk==='F'; if(car.visible){ const x=carX(f); car.position.set(x,0.01*Math.sin(f*1.1),CARZ); car.rotation.z=0.006*Math.sin(f*0.9); wheels.forEach(w=>w.rotation.z=-(x-CAR0)/0.22); }
  dust.forEach((s,k)=>{ s.visible=false; if(tk!=='F') return; const moving=f<FRONT+26; if(!moving&&f>FRONT+60) return; const t=((f+k*7)%56)/56; const x=carX(f-t*30)-0.95-t*0.4; s.visible=true; s.position.set(x,0.1+t*0.4,CARZ+0.35); const z=0.3+t*0.8; s.scale.set(z,z,1); s.material.opacity=0.5*Math.sin(Math.PI*t)*(moving?1:0.3); });
  smoke.forEach((s,k)=>{ s.visible=tk==='F'; const t=((f*0.15+k*10)%100)/100; s.position.set(RD+4+(k%4)*4-6+t*1.2,1.5+t*7,-16-(k%3)*3); const z=2.5+t*4; s.scale.set(z,z,1); s.material.opacity=0.5*Math.sin(Math.PI*t); });
  tube.visible=false; tubeGlow.visible=false;
  if(tk==='F'&&f>=POCK&&H[0]){ const inHand=[H[0].R[0]+n[0]*0.13,H[0].R[1]+0.07,H[0].R[2]+n[2]*0.13], inPock=[H[0].pocket[0]+n[0]*0.06,H[0].pocket[1],H[0].pocket[2]+n[2]*0.06];
    const k=sstep(KYSH-6,KYSH+4,f); const p=[lerp(inHand[0],inPock[0],k),lerp(inHand[1],inPock[1],k),lerp(inHand[2],inPock[2],k)];
    tube.visible=k<0.98; tube.position.set(...p); tgtTube[0]=p[0]; tgtTube[1]=p[1]+0.06; tgtTube[2]=p[2];
    tubeGlow.visible=true; tubeGlow.position.set(...p); const z=(0.26+0.06*Math.sin(f*0.6))*(k>0.98?0.8:1); tubeGlow.scale.set(z,z,1); }
  S.qa(f,qa);
  S.POST.render(S.scene,S.L0,f);
  return true;
};
window.READY=true;
