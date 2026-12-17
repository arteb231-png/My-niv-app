// scene/iowa/story.js — «Святенниця» (ElevenLabs voice): narrated 9:16 short. Shot list + acting, timed from the real voice-over.
// Timings come from out/svyat_vo_timing.json (Gemini TTS, per-phrase + silence gaps), so the cut follows the voice.
import { mk, keys, walker, blend, safe, makeEmotionTrack } from '../../engine/storykit.js';
import { sstep } from '../../rig/anim.js';
export const FPS=30;
export async function loadTiming(){ const r=await fetch(new URL('./vo_timing.json', import.meta.url)); return r.json(); }
const fr=t=>Math.round(t*FPS);
// shots: {id, f0, f1, set, cam:[[u,[tx,ty,tz,az,el,dist,fov],ease]] (u = 0..1 inside the shot), actors:[{who,F,z,pose(f),emo(f),floor}], fog:[near,far]}
export function buildShots(T, A){
  const P={}; for(const p of T.phrases) P[p.id]=p;
  const TOTAL=fr(T.total);
  const at=(id,u=0)=>fr(P[id].start+(P[id].end-P[id].start)*u);
  const cut=[0, fr(P.gossip.start), at('gossip',0.47), fr(P.phone.start), (T.marks&&T.marks.family?fr(T.marks.family):at('phone',0.56)), fr(P.boring.start), fr(P.iowa.start), fr(P.street.start), fr(P.class.start), fr(P.knew.start), TOTAL];
  const S=[];
  const stE=(P_,F,x,o={})=>mk(P_,F,{x,...o});
  const emo=(k,b=[])=>makeEmotionTrack(k,b);
  const N=A.N, W=A.W, Sa=A.S, G=A.G, H=A.H, D=A.D;
  // ---------- 1. HOOK: narrator close-up, "stop" palm at the camera, first frame already moving ----------
  { const f0=cut[0], f1=cut[1], x=0.0, An=N.P.LUA+N.P.LLA;
    const idle=stE(N.P,1,x,{lean:0.02,tilt:-0.04});
    const stop=stE(N.P,1,x,{lean:-0.06,tilt:-0.1,hl:[0.33,0.07],hr:[-0.04,-An*0.9],fl:[0.12,0,0],fr:[-0.12,0,0]});
    const stop2=stE(N.P,1,x,{lean:-0.04,tilt:-0.06,hl:[0.32,0.09],hr:[-0.04,-An*0.9],fl:[0.12,0,0],fr:[-0.12,0,0]});
    const K=keys([[f0,stE(N.P,1,x,{lean:0.1,tilt:0.0,hl:[0.12,-0.2]})],[f0+5,stop,'out'],[f0+20,stop2],[f1-12,stop2],[f1,stE(N.P,1,x,{lean:0.0,tilt:-0.12,hl:[0.2,-0.12]}),'io']]);
    S.push({id:'hook',f0,f1,set:'street',fog:[9,55],
      cam:[[0,[0.12,0.86,0.3,24,-5,1.95,44]],[0.25,[0.12,0.88,0.3,26,-6,1.7,44],'out'],[1,[0.12,0.9,0.3,30,-7,1.6,44]]],
      actors:[{who:'N',F:1,z:0.3,pose:f=>K(f),emo:emo([[f0,'surprised'],[f0+6,'neutral'],[f0+30,'smug']],[f0+40])}]}); }
  // ---------- 2a. the 'saint' whispers gossip to a neighbour in front of the church ----------
  { const f0=cut[1], f1=cut[2], xs=-6.35, xg=-5.7;
    const sw=(o={})=>stE(Sa.P,1,xs,{lean:0.26,tilt:-0.05,hl:[0.17,0.2],hr:[-0.05,-0.36],...o});
    const KS=keys([[f0,stE(Sa.P,1,xs,{lean:0.05})],[f0+10,sw(),'out'],[f0+40,sw({tilt:0.05,lean:0.3})],[f1,sw({tilt:-0.02})]]);
    const gb=(o={})=>stE(G.P,-1,xg,{lean:-0.08,tilt:-0.15,hl:[0.12,0.24],hr:[0.08,0.25],...o});
    const KG=keys([[f0,stE(G.P,-1,xg,{lean:0.2,tilt:-0.02})],[f0+22,stE(G.P,-1,xg,{lean:0.26,tilt:0.08})],[f0+34,gb(),'out'],[f1,gb({tilt:-0.2})]]);
    S.push({id:'gossip',f0,f1,set:'street',fog:[9,55],
      cam:[[0,[-6.0,0.82,0.25,32,-6,3.0,44]],[1,[-6.0,0.86,0.25,38,-9,2.65,44]]],
      actors:[{who:'S',F:1,z:0.25,pose:f=>KS(f),emo:emo([[f0,'smug']],[f0+30])},
              {who:'G',F:-1,z:0.3,pose:f=>KG(f),emo:emo([[f0,'neutral'],[f0+30,'surprised'],[f0+60,'smug']],[f0+14,f0+70])}]}); }
  // ---------- 2b. the wife leaves the school with a box of her things ----------
  { const f0=cut[2], f1=cut[3], x0=-14.55, x1=-13.05;
    const wk=walker(W.P,W.M,f0,f1-8,x0,x1,30,{lean:0.18,bob:0.015,lift:0.05,stride:0.75,swing:0});
    const box=p=>{ const sh=[p.hip[0]+Math.sin(p.lean)*W.P.LT*0.84, p.hip[1]+Math.cos(p.lean)*W.P.LT*0.84]; p.handL=[sh[0]+0.22,sh[1]-0.2]; p.handR=[sh[0]+0.17,sh[1]-0.18]; p.tilt=0.3; return p; };
    S.push({id:'fired',f0,f1,set:'street',fog:[9,55],
      cam:[[0,[-14.1,0.74,0.3,34,-4,3.1,44]],[1,[-13.15,0.76,0.3,26,-7,2.85,44]]],
      actors:[{who:'W',F:1,z:0.3,pose:f=>box(wk(f)),emo:emo([[f0,'sad']],[f0+20,f0+75]),prop:'box'}]}); }
  // ---------- 3a. narrator finds the old flip phone in a box at home, opens it, presses play ----------
  { const f0=cut[3], f1=cut[4], x=-40.25, d=f1-f0;
    const look=stE(N.P,1,x,{lean:0.42,tilt:0.25,hy:-0.04,hl:[0.26,-0.32],hr:[0.2,-0.3]});
    const lift=stE(N.P,1,x,{lean:0.05,tilt:-0.2,hl:[0.22,0.02],hr:[0.12,-0.2]});
    const show=stE(N.P,1,x,{lean:-0.04,tilt:-0.12,hl:[0.27,0.1],hr:[0.2,0.08]});
    const press=stE(N.P,1,x,{lean:-0.02,tilt:-0.16,hl:[0.27,0.1],hr:[0.24,0.12]});
    const K=keys([[f0,look],[f0+d*0.18|0,stE(N.P,1,x,{lean:0.45,tilt:0.3,hy:-0.05,hl:[0.3,-0.36],hr:[0.16,-0.33]})],[f0+d*0.32|0,lift,'out'],[f0+d*0.5|0,show,'io'],[f0+d*0.6|0,press,'out'],[f0+d*0.66|0,show],[f1,show]]);
    S.push({id:'phone',f0,f1,set:'room',fog:[7,30],phoneOpen:f0+d*0.42|0,phonePlay:f0+d*0.6|0,
      cam:[[0,[-40.15,0.72,0.25,30,-2,2.9,44]],[0.45,[-40.1,0.85,0.25,26,-6,2.3,44]],[1,[-40.05,0.95,0.25,22,-9,1.85,44]]],
      actors:[{who:'N',F:1,z:0.25,pose:f=>K(f),emo:emo([[f0,'neutral'],[f0+d*0.35|0,'surprised'],[f0+d*0.62|0,'smug']],[f0+12,f0+d*0.7|0]),prop:'phone'}]}); }
  // ---------- 3b. the "perfect" family poses before their house — which bursts into ink flames ----------
  { const f0=cut[4], f1=cut[5], fire=Math.max(f0+20,fr(P.phone.end)-36);
    const fam=(who,F,x,o)=>{ const Pp=A[who].P; const pose0=stE(Pp,F,x,{lean:-0.04,tilt:-0.1,...o.a}); const pose1=stE(Pp,F,x,{lean:-0.16,tilt:0.05,...o.b});
      return keys([[f0,pose0],[fire,pose0],[fire+6,pose1,'out'],[f1,pose1]]); };
    const Kh=fam('H',1,25.05,{a:{hl:[0.16,0.12],hr:[-0.05,-0.35]},b:{hl:[0.28,0.2],hr:[-0.2,0.15]}});
    const Ks=fam('S',-1,25.95,{a:{hl:[0.1,-0.3],hr:[0.12,-0.2]},b:{hl:[0.26,0.12],hr:[-0.18,0.2]}});
    const Kd=fam('D',1,25.5,{a:{hl:[0.2,0.25],hr:[-0.15,0.22]},b:{hl:[0.12,0.27],hr:[0.06,0.26]}});
    const e0=[[f0,'happy'],[fire+2,'surprised'],[fire+14,'scared']];
    S.push({id:'family',f0,f1,set:'house',fog:[9,60],fire,
      cam:[[0,[25.5,0.95,0.3,26,-3,3.7,44]],[Math.min(0.95,(fire-f0)/(f1-f0)),[25.5,1.0,0.3,28,-4,3.55,44]],[1,[25.5,1.45,0.3,32,-12,4.3,44],'out']],
      actors:[{who:'H',F:1,z:0.2,pose:Kh,emo:emo([[f0,'smug'],...e0.slice(1)],[f0+16])},{who:'S',F:-1,z:0.24,pose:Ks,emo:emo([[f0,'smug'],...e0.slice(1)],[f0+28]),prop:'cross'},
              {who:'D',F:1,z:0.42,pose:Kd,emo:emo(e0,[f0+40])}]}); }
  // ---------- 4. flyover the tiny Iowa town ----------
  S.push({id:'fly',f0:cut[5],f1:cut[6],set:'town',fog:[60,320],cam:[[0,[1,0,1,14,30,30,44],'lin'],[1,[1,0,1,58,26,22,44]]],actors:[]});
  S.push({id:'tiny',f0:cut[6],f1:cut[7],set:'town',fog:[80,420],cam:[[0,[1,0,1,58,26,22,44]],[1,[1,0,1,72,52,78,44],'io']],actors:[]});
  // ---------- 5. main street, church, the only fast food, the 3-screen cinema ----------
  { const f0=cut[7], f1=cut[8], ps=f=>(P.street.start*FPS<0?0:0);
    const u=id=>(P.street.end-P.street.start); const st=P.street.start, du=P.street.end-P.street.start;
    const k=(t)=>Math.min(0.999,Math.max(0,(fr(st+du*t)-f0)/(f1-f0)));
    const Gs=stE(G.P,-1,-5.55,{hipY:0.42+0.035,lean:-0.04,tilt:-0.05,fl:[0.27,0,0],fr:[0.22,0,0],hl:[0.2,-0.12],hr:[0.13,-0.2]});
    const Ht=keys([[f0,stE(H.P,-1,7.75,{tilt:-0.3,lean:-0.02})],[f1,stE(H.P,-1,7.75,{tilt:-0.35,lean:-0.05,hl:[0.25,0.2]})]]);
    S.push({id:'street',f0,f1,set:'street',fog:[14,80],
      cam:[[0,[-9.5,1.5,-0.5,48,-3,7.8,44]],[k(0.16),[-7.6,2.0,-1.2,40,-5,8.2,44]],[k(0.24),[-6.5,3.0,-2.0,30,-8,10.5,44]],[k(0.36),[-6.0,3.0,-2.0,26,-8,10.2,44]],
           [k(0.45),[0.0,1.4,-1.0,30,-6,5.6,44]],[k(0.58),[0.6,1.4,-1.0,32,-6,5.4,44]],[k(0.68),[7.0,1.6,-1.0,28,-6,5.8,44]],[1,[7.6,1.6,-1.0,34,-8,5.4,44]]],
      actors:[{who:'G',F:-1,z:-0.42,pose:f=>Gs,emo:emo([[f0,'smug']],[f0+50,f0+120])},{who:'H',F:-1,z:0.25,pose:Ht,emo:emo([[f0,'happy']],[f0+90])}]}); }
  // ---------- 6. the 60-person graduation photo on the wall at home ----------
  { const f0=cut[8], f1=cut[9], x=-40.12;
    const pt=stE(N.P,-1,x,{lean:-0.05,tilt:-0.25,hl:[0.31,0.16],hr:[-0.06,-0.38]});
    const K=keys([[f0,stE(N.P,-1,x,{tilt:-0.2})],[f0+12,pt,'out'],[f1,stE(N.P,-1,x,{lean:-0.07,tilt:-0.3,hl:[0.32,0.2],hr:[-0.06,-0.38]})]]);
    S.push({id:'class',f0,f1,set:'room',fog:[7,30],
      cam:[[0,[-40.42,1.22,-1.05,20,-3,3.95,44]],[1,[-40.42,1.25,-1.05,25,-5,3.55,44]]],
      actors:[{who:'N',F:-1,z:-0.95,pose:K,emo:emo([[f0,'happy'],[f0+40,'neutral']],[f0+60])}]}); }
  // ---------- 7. finale: narrator's light smile; gossips peek out of the windows ----------
  { const f0=cut[9], f1=cut[10], x=-19.85, fd=fr(P.dirt.start);
    const st=stE(N.P,1,x,{lean:0.0,tilt:-0.06});
    const smile=stE(N.P,1,x,{lean:-0.06,tilt:-0.14,hl:[0.12,-0.3],hr:[-0.05,-0.36]});
    const K=keys([[f0,st],[fd,st],[fd+14,smile,'out'],[f1,smile]]);
    // peekers: x slides from behind the wall into the window opening
    const peek=(who,F,xh,xw,t0)=>{ const Pp=A[who].P; const a=stE(Pp,F,xh,{lean:0.25,tilt:0.1}), b=stE(Pp,F,xw,{lean:0.32,tilt:-0.05,hl:[0.2,0.05]});
      return keys([[f0,a],[t0,a],[t0+12,b,'out'],[f1,b]]); };
    S.push({id:'final',f0,f1,set:'street',fog:[9,55],fd,
      cam:[[0,[-20.7,1.55,-0.4,22,-6,4.55,44]],[Math.min(0.95,(fd-f0)/(f1-f0)),[-20.65,1.5,-0.35,25,-7,4.35,44]],[1,[-20.45,1.35,-0.1,28,-8,3.8,44],'out']],
      actors:[{who:'N',F:1,z:0.3,pose:K,emo:emo([[f0,'neutral'],[fd+4,'smug']],[f0+18,fd+30])},
              {who:'G',F:1,z:-1.55,pose:peek('G',1,-22.35,-21.85,f0+4),emo:emo([[f0,'surprised'],[fd,'smug']],[fd+20])},
              {who:'D',F:-1,z:-1.55,pose:peek('D',-1,-19.45,-19.95,fd-4),floor:1.95,emo:emo([[f0,'surprised']],[fd+40])},
              {who:'H',F:1,z:-1.55,pose:peek('H',1,-21.95,-21.45,fd+8),floor:1.95,emo:emo([[f0,'surprised'],[fd+30,'smug']],[])}]}); }
  const KEYF=[]; for(const s of S){ const n=s.id==='street'?3:(s.f1-s.f0>150?2:1); for(let i=0;i<n;i++) KEYF.push(Math.round(s.f0+(s.f1-s.f0)*(n===1?0.6:(0.2+0.7*i/(n-1))))); }
  return {shots:S,TOTAL,KEYF,cut};
}
