// «Не відповідай», сезон 1: один рушій на всі серії. ?ep=1..5&seg=0..  (кадри мають наскрізну нумерацію серії)
import { rig } from '../../rig/anim.js';
import { createStage, emptyFx } from '../../engine/stage.js';
import { loadTiming } from '../../engine/timeline.js';
import { installProps } from '../../engine/props.js';
import { segRanges } from './plan.js';
import { makeCtx } from './kit.js';
const Q=new URLSearchParams(location.search), ep=+(Q.get('ep')||1), si=+(Q.get('seg')||0);
const T=await loadTiming('out/nv_e'+ep+'_vo_timing.json',{seconds:60,ids:['hook']});
const seg=segRanges(ep,T)[si]; const def=(await import('./ep'+ep+'.js')).default[seg.id];
const S=createStage({setting:def.set,autoHaze:true,...(def.stage||{})});
{ // вибіркова насиченість: холодне сіріє, тепле світло, жовта шапка й червоні смужки лишаються
  const U=S.POST.mat.uniforms; U.satK={value:def.sat??0.45}; U.edF={value:def.edge?{x:def.edge[0],y:def.edge[1]}:{x:10,y:70}};
  S.POST.mat.fragmentShader=S.POST.mat.fragmentShader.replace('uniform sampler2D tColor','uniform float satK; uniform vec2 edF; uniform sampler2D tColor').replace(' gl_FragColor=vec4(col,1.); }',' { float Ls=dot(col,vec3(0.3,0.59,0.11)); float wm=smoothstep(0.05,0.3,col.r-col.b); col=mix(vec3(Ls)*vec3(0.94,1.0,1.05),col,mix(satK,1.0,wm)); } gl_FragColor=vec4(col,1.); }').replace('float far=smoothstep(10.,70.,dc)','float far=smoothstep(edF.x,edF.y,dc)'); S.POST.mat.needsUpdate=true; }
S.buildSetting(def.set);
const names=def.cast, actors=await S.loadActors(names.map(n=>'specs/nv/'+n.split(':')[0]+'.json')); installProps(S,actors);
const C=makeCtx(S,T,seg,actors,names); C.actors=actors;
if(def.pre) def.pre(C);
S.buildWorld({people:'none',animals:'none',crowd:0,foreground:'none',dressing:'none',density:0.6,seed:ep*7+si,...def.world});
if(!def.lampsOn){ const L=[]; S.scene.traverse(m=>{ if(m.isPointLight) L.push(m); if(m.userData&&m.userData.lamp) m.visible=false; }); const G=[]; S.scene.traverse(m=>{ if(m.material&&m.material.blending===2&&m.type!=='Points') G.push(m); }); G.forEach(m=>m.parent&&m.parent.remove(m)); L.forEach(l=>{ l.intensity=0; l.userData.dead=1; l.visible=false; }); }
S.setCameraGuard({min:def.minY??0.55});
def.build(C);
window.META={total:T.frames,seg,f0:seg.f0,f1:seg.f1,keys:C.camPlan.filter(p=>!p.filler).map(p=>Math.min(seg.f1-1,p.arrive+6)),captions:[],C:0,camPlan:C.camPlan,camWarn:C.camWarn,actors:names.length,vo:'nv_e'+ep,setting:def.set};
const st0=n=>C.A[n];
window.renderFrame=async function(f){
  S.applyCamera(f); C.update(f); const qa=[];
  for(let i=0;i<names.length*2;i++) S.decal(i,[0,-9,0],0.01,0.01,0);
  names.forEach((n,i)=>{ const a=st0(n), act=actors[i]; if(!a){ act.card.visible=false; return; } const on=a.vis(f), g=a.ghost?a.ghost(f):1; act.card.visible=on&&g>0.01; if(!act.card.visible) return;
    const s=a.pose(f), R=rig(s.p,act.man.prop), e=a.emo(f), pv=k=>{ const q=a.pose(Math.max(seg.f0,f-k)); return q.F===s.F&&Math.abs(q.p.hip[0]-s.p.hip[0])<0.4?rig(q.p,act.man.prop):null; };
    const st={F:s.F,cx:R.hip[0],z:a.z(f),oy:a.oy?a.oy(f):0}; act.man.draw(f,R,f>seg.f0?pv(1):null,f>seg.f0+1?pv(2):null,e.w,e.blink,emptyFx(),R.hip[0]); S.placeCard(act.card,st,f);
    if(a.ghost){ act.card.layers.set(g>=0.85?0:1); act.card.material.opacity=g; if(a.human){ } else { const b=1.25; act.card.material.color.setRGB(b*0.94,b,b*1.03); } } if(!a.ghost||a.human){ const k=C.warmAt(st.cx*st.F,st.z); if(k>0){ const c=act.card.material.color, u=0.85*k; c.r+=(1.08-c.r)*u; c.g+=(0.87-c.g)*u; c.b+=(0.62-c.b)*u; } if(!a.ghost||g>0.9) S.footShadows(i*2,st,s.p,f); }
    if(a.tint){ const c=act.card.material.color; c.r*=a.tint[0]; c.g*=a.tint[1]; c.b*=a.tint[2]; }
    S.updateProps(f,i,st,R); if(!a.ghost) qa.push({st,R,P:act.man.prop,card:act.card}); });
  S.qa(f,qa); S.POST.render(S.scene,S.L0,f); return true; };
window.READY=true;
