// engine/collide.js — actors respect the 3D world: no walking through trees, tables, fences, walls or crates.
//
// The cards are flat, so without this an actor whose story x crosses a solid object simply passes through it (the mesh
// slices the card). installCollisions() reads every solid mesh of the stage once (oriented boxes in the ground plane,
// with their height range) and, for each frame, finds how far the actor's body (hip ± body width, both feet) would
// overlap them. The actor is then moved the shortest sensible way out:
//   • in depth first (steps around the object, in front of it when the object stands behind the actor's mark, behind
//     it otherwise), because that keeps the story's x blocking and the walk cycle intact;
//   • sideways only for long objects such as walls and counters (the actor stops at them).
// The push is eased over ±10 frames (it starts before contact and fades after), so the actor curves around the object
// instead of snapping. Everything is a pure function of the frame number: any frame renders the same on its own.
//
// Sitting: an actor whose thighs point forward is placed ON the seat under its hip (card at the seat's front edge, hip on
// the seat top), so the seat and backrest never slice through the body. Lying and standing on things is kept: when the hip is lowered (sitting) or both feet are off the ground
// (standing on / lying on), objects whose top is at or below that support level are treated as the seat, not as an
// obstacle. Held / placed props, doors, passing cars, foreground parallax, weather and other noSolid parts are ignored.
//
// Usage (the scene template does this):
//   import { installCollisions } from '../../engine/collide.js';
//   installCollisions(S, actors, i=>story.actors[i].pose);       // after the world, sets and props are built
//   ... S.placeCard(card, st, f) then resolves st (st.z / st.ox) and every later cardW / footShadows / props / qa call
//       uses the resolved position.
// Options: {radius:0.16, foot:0.07, window:10, minHeight:0.15, maxPush:2.5, maxDetour:0.9 (deeper objects: stop instead of going around), enabled:true}
// Per object:  mesh.userData.noCollide = true   (or S.collide.ignore(obj))      — actors may pass through it
// Per actor:   S.collide.off(i, f0, f1)                                          — e.g. an actor deliberately inside a house
// Everything:  ?collide=0 in the URL, or S.collide.enabled = false
// Debug:       S.collide.report(i, f) -> {dx, dz, hits:[names]};  window.META.collide = S.collide.summary(TOTAL) lists contacts
import * as THREE from 'three';
import { rig } from '../rig/anim.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

function skipByAncestor(m, stop){ let p=m; while(p){ if(stop.has(p)) return true; const u=p.userData||{}; if(u.noSolid||u.noCollide||u.prop||u.isCard) return true; p=p.parent; } return false; }

export function collectObstacles(S, cards=[], o={}){
  const stop=new Set(cards), out=[]; const minH=o.minHeight??0.15;
  S.scene.updateMatrixWorld(true);
  S.scene.traverse(m=>{
    if(!m.isMesh||m.isInstancedMesh||!m.visible||!(m.layers.mask&1)) return;
    if(skipByAncestor(m,stop)) return;
    let p=m.parent, vis=true; while(p){ if(p.visible===false){ vis=false; break; } p=p.parent; } if(!vis) return;
    const mt=Array.isArray(m.material)?m.material[0]:m.material; if(mt&&mt.transparent&&(mt.opacity??1)<0.9) return;
    if(!m.geometry) return; if(!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const lb=m.geometry.boundingBox; if(!lb||!isFinite(lb.min.x)) return;
    const wb=new THREE.Box3().setFromObject(m); const ws=wb.getSize(new THREE.Vector3());
    if(wb.max.y<minH) return;                       // ground, paths, rugs, decals, low kerbs and tufts
    if(ws.x>40||ws.z>40) return;                    // sky, terrain, huge backdrops
    const me=m.matrixWorld.elements, ex=new THREE.Vector3(me[0],me[1],me[2]), ey=new THREE.Vector3(me[4],me[5],me[6]), ez=new THREE.Vector3(me[8],me[9],me[10]);
    const c=lb.getCenter(new THREE.Vector3()).applyMatrix4(m.matrixWorld), hs=lb.getSize(new THREE.Vector3()).multiplyScalar(0.5);
    const upright=ey.length()>1e-6&&Math.abs(ey.y)/ey.length()>0.985;
    let ob;
    if(upright&&ex.length()>1e-6&&ez.length()>1e-6){
      const lx=ex.length(), lz=ez.length(); const u=[ex.x/lx, ex.z/lx], v=[ez.x/lz, ez.z/lz];
      const nu=Math.hypot(u[0],u[1])||1, nv=Math.hypot(v[0],v[1])||1;
      ob={cx:c.x, cz:c.z, u:[u[0]/nu,u[1]/nu], hu:hs.x*lx, v:[v[0]/nv,v[1]/nv], hv:hs.z*lz};
    } else {
      const wc=wb.getCenter(new THREE.Vector3()); ob={cx:wc.x, cz:wc.z, u:[1,0], hu:ws.x/2, v:[0,1], hv:ws.z/2};
    }
    ob.y0=wb.min.y; ob.y1=wb.max.y; ob.name=m.name||(m.parent&&m.parent.name)||m.geometry.type; ob.box=[wb.min.x,wb.min.z,wb.max.x,wb.max.z]; ob.mesh=m;
    out.push(ob);
  });
  return out;
}

// how far in depth the actor would have to step to clear the object completely (independent of the actor's x):
// the object's extent along z, measured from the actor's mark, on the preferred side (min of both sides, the preferred one wins ties)
function detourDepth(ob,z,samples,pref){ const r=Math.max(...samples.map(s=>s.r)); const ez=Math.abs(ob.u[1])*ob.hu+Math.abs(ob.v[1])*ob.hv;
  const front=ob.cz+ez+r-z, back=z-(ob.cz-ez-r); return Math.min(pref>0?front:front*1.6, pref<0?back:back*1.6); }
// push needed to move a disc (x,z,r) out of obstacle ob along each of its 4 sides -> [{d:[dx,dz], len}]
function exits(ob,x,z,r){ const px=x-ob.cx, pz=z-ob.cz; const a=px*ob.u[0]+pz*ob.u[1], b=px*ob.v[0]+pz*ob.v[1];
  if(Math.abs(a)>=ob.hu+r||Math.abs(b)>=ob.hv+r) return null;
  return [ob.hu+r-a, ob.hu+r+a, ob.hv+r-b, ob.hv+r+b]; }

export function installCollisions(S, actors, poseOf, o={}){
  const Q=S.Q||new URLSearchParams(typeof location!=='undefined'?location.search:'');
  const opt={radius:0.16, foot:0.07, window:10, minHeight:0.15, maxPush:2.5, maxDetour:0.9, actors:true, actorRadius:0.12, stillGap:0.36, z:null, seats:true, seatFront:0.04, seatGap:0.03, enabled:Q.get('collide')!=='0', ...o};
  const cards=actors.map(a=>a.card); cards.forEach(c=>{ c.userData.isCard=true; });
  let obstacles=null; const ignored=new Set(), offs=[], cache=new Map();
  const ensure=()=>{ if(!obstacles){ obstacles=collectObstacles(S,cards,opt).filter(ob=>{ let p=ob.mesh; while(p){ if(ignored.has(p)) return false; p=p.parent; } return true; }); } return obstacles; };
  const cardIndex=new Map(cards.map((c,i)=>[c,i]));
  const P=i=>actors[i].man.prop;

  // the actor's body at frame f: sample discs along x (world), vertical range, support level
  function body(i,f,base){ let s; try{ s=poseOf(i)(f); }catch(e){ return null; } if(!s||!s.p) return null;
    const F=s.F||1, p=s.p, R=rig(p,P(i)), pr=P(i);
    const hipX=F*R.hip[0], fl=p.footL||[R.hip[0],0], fr=p.footR||fl;
    const standHip=pr.LTH+pr.LSH+0.03, minFoot=Math.min(fl[1],fr[1]);
    // sitting = both thighs point forward (≥ 23° from straight down) with the feet on the ground — the hip height alone is
    // not enough (short-legged characters sit at almost their standing hip height)
    const thigh=k=>{ const dx=k[0]-R.hip[0], dy=R.hip[1]-k[1]; return Math.atan2(dx,Math.max(1e-6,dy)); };
    const sitting=thigh(R.kneeL)>0.4&&thigh(R.kneeR)>0.4&&minFoot<0.1&&R.hip[1]<standHip*1.05, raised=minFoot>0.06;
    const support=sitting?R.hip[1]+0.12:raised?minFoot+0.06:-1e9;
    const top=R.head[1]+pr.HR*1.1, bodyR=opt.radius*(pr.HR/0.2)*0.6+opt.radius*0.4;
    const xs=[hipX-bodyR*0.5, hipX, hipX+bodyR*0.5], samples=xs.map(x=>({x, r:bodyR, y0:Math.max(minFoot,0)+0.12, y1:top}));
    for(const ft of [fl,fr]) samples.push({x:F*ft[0], r:opt.foot, y0:ft[1], y1:ft[1]+0.14});
    return {samples, support, sitting, hipX, hipY:R.hip[1], z:base.z, ox:base.ox||0}; }

  // Walls (objects too deep to step around): the actor stays on the side it came from and stops at the wall, even when
  // the story keeps walking it further (it would otherwise pop through to the far side once more than halfway in).
  // held(i,f,ob) = +1 / -1 (side of the wall the actor is held on) or 0; computed forward from the film start, memoised.
  const heldMemo=new Map();
  function wallHit(B,ob){ if(ob.y1<=B.support+1e-6) return false; for(const s of B.samples){ if(ob.y1<=s.y0||ob.y0>=s.y1) continue; if(s.x+s.r>ob.box[0]&&s.x-s.r<ob.box[2]) return true; } return false; }
  function held(i,f,base,ob,id){ const key=i+':'+id+':'+base.z.toFixed(3); let m=heldMemo.get(key); const F0=-opt.window-3;
    if(!m){ m={arr:[],prevSide:0}; heldMemo.set(key,m); }
    while(F0+m.arr.length<=f){ const g=F0+m.arr.length, B=body(i,g,base), prevC=m.arr.length?m.arr[m.arr.length-1]:0; let c=0;
      if(B){ const hx=B.samples[1].x, sd=Math.sign(hx-(ob.box[0]+ob.box[2])/2)||1;
        if(wallHit(B,ob)) c=prevC||m.prevSide||0; else { c=(prevC&&prevC!==sd)?prevC:0; m.prevSide=sd; } }
      m.arr.push(c); }
    return m.arr[f-F0]; }
  // other actors as small discs: only the one who is moving yields (the faster one; ties: the later actor), so walking
  // past a standing actor goes around them, while staged contact (handshakes, high fives, pats) between still actors stays
  const hipX=(j,f)=>{ try{ const s=poseOf(j)(f); return (s.F||1)*s.p.hip[0]; }catch(e){ return null; } };
  const speed=(j,f)=>{ const a=hipX(j,f-2), b=hipX(j,f+2); return a==null||b==null?0:Math.abs(b-a)/4; };
  // two STILL actors standing almost inside each other (hips closer than stillGap at the same depth) is never staged:
  // a handshake or pat keeps the hips ~0.4 m+ apart. Then the later actor steps aside (earlier actor keeps its mark).
  function stillDiscs(i,f){ const out=[]; const zi=(opt.z&&opt.z[i])??0;
    for(let j=0;j<i;j++){ if(offs.some(q=>q[0]===j&&f>=q[1]&&f<=q[2])) continue; if(speed(j,f)>=0.004) continue; const zj=(opt.z&&opt.z[j])??0; if(Math.abs(zj-zi)>0.3) continue;
      const x=hipX(j,f); if(x==null) continue; const r=Math.max(0.02,opt.stillGap-opt.radius);
      out.push({cx:x, cz:zj, u:[1,0], hu:r, v:[0,1], hv:0.05, y0:0, y1:3, name:'actor '+j+' (too close)', box:[x-r,zj-0.05,x+r,zj+0.05], actor:j, still:true}); }
    return out; }
  function actorDiscs(i,f){ if(!opt.actors) return []; const out=[]; const si=speed(i,f); if(si<0.004) return opt.stillGap>0?stillDiscs(i,f):out;
    for(let j=0;j<actors.length;j++){ if(j===i) continue; if(offs.some(q=>q[0]===j&&f>=q[1]&&f<=q[2])) continue; const sj=speed(j,f);
      if(sj>si||(sj===si&&j>i)) continue; const x=hipX(j,f); if(x==null) continue; let s; try{ s=poseOf(j)(f); }catch(e){ continue; }
      const R=rig(s.p,P(j)), r=opt.actorRadius, z=(opt.z&&opt.z[j])??0;
      out.push({cx:x, cz:z, u:[1,0], hu:r, v:[0,1], hv:r, y0:0, y1:R.head[1]+P(j).HR, name:'actor '+j, box:[x-r,z-r,x+r,z+r], actor:j}); }
    return out; }
  function rawPush(i,f,base){ const key=i+':'+f+':'+base.z.toFixed(3); if(cache.has(key)) return cache.get(key);
    const res={dx:0,dz:0,dy:0,hits:[]}; const B=body(i,f,base); if(!B||offs.some(q=>q[0]===i&&f>=q[1]&&f<=q[2])){ cache.set(key,res); return res; }
    const obs=ensure().concat(actorDiscs(i,f)); let dx=0, dz=0;
    for(let pass=0;pass<4;pass++){ let best=null;
      for(const ob of obs){
        if(ob.y1<=B.support+1e-6) continue;                                  // what the actor sits / stands on
        const zz=B.z+dz, pref=ob.cz<B.z+0.1?1:-1;                        // pass in front (toward the camera) unless the object stands clearly in front
        if(ob.box[3]<zz-0.4||ob.box[1]>zz+0.4) continue;                    // quick reject in depth
        // one decision per object, not per frame (so the actor never flips between "around" and "stop"): step around it
        // in depth when that detour is short (≤ maxDetour), otherwise it is a wall: the actor stops at it
        const wall=ob.actor==null&&detourDepth(ob,B.z,B.samples,pref)>opt.maxDetour;
        let pick=null;
        if(wall){ const side=held(i,f,base,ob,obs.indexOf(ob)); if(!side) continue; let len=0;
          for(const s2 of B.samples){ if(ob.y1<=s2.y0||ob.y0>=s2.y1) continue; const x=s2.x+dx; len=Math.max(len, side<0?(x+s2.r)-ob.box[0]:ob.box[2]-(x-s2.r)); }
          if(len>0) pick={cost:len,len,v:[side<0?-len-0.01:len+0.01,0]}; }
        else {
          const xmin=Math.min(...B.samples.map(s=>s.x-s.r))+dx, xmax=Math.max(...B.samples.map(s=>s.x+s.r))+dx;
          if(ob.box[2]<xmin-0.05||ob.box[0]>xmax+0.05) continue;
          let need=null;
          for(const s2 of B.samples){ if(ob.y1<=s2.y0||ob.y0>=s2.y1) continue; const e=exits(ob,s2.x+dx,zz,s2.r); if(!e) continue; need=need?need.map((v,k)=>Math.max(v,e[k])):e; }
          if(!need) continue;
          const dirs=[ob.u,[-ob.u[0],-ob.u[1]],ob.v,[-ob.v[0],-ob.v[1]]];
          for(let k=0;k<4;k++){ const d=dirs[k], len=need[k]+0.01; if(len>opt.maxPush||Math.abs(d[1])<=0.7) continue;
            const cost=len*(Math.sign(d[1])===pref?1:1.6); if(!pick||cost<pick.cost) pick={cost,len,v:[d[0]*len,d[1]*len]}; } }
        if(!pick) continue;
        if(!best||pick.cost>best.cost) best={...pick,name:ob.name};               // resolve the deepest contact first
      }
      if(!best) break; dx+=best.v[0]; dz+=best.v[1]; res.hits.push(best.name);
    }
    // SEAT: a sitting actor is put ON the seat under its hip: the card moves to the seat's front edge (so the seat and the
    // backrest are behind the body, never slicing through it) and up / down so the hip rests on the seat top
    if(B.sitting&&opt.seats){ let seat=null;
      for(const ob of ensure()){ if(ob.y1<B.hipY-0.3||ob.y1>B.hipY+0.15) continue; if(B.hipX<ob.box[0]-0.02||B.hipX>ob.box[2]+0.02) continue;
        const ez=Math.abs(ob.u[1])*ob.hu+Math.abs(ob.v[1])*ob.hv; if(Math.abs(ob.cz-B.z)>ez+0.6) continue; if(!seat||ob.y1>seat.y1) seat={...ob,ez}; }
      if(seat){ dz=seat.cz+seat.ez+opt.seatFront-B.z; const dy=seat.y1+opt.seatGap-B.hipY; if(Math.abs(dy)<=0.3) res.dy=dy; res.seat=seat.name; } }
    res.dx=dx; res.dz=dz; cache.set(key,res); return res; }

  // eased over ±window frames: the actor starts stepping aside before the contact and drifts back after it
  function smoothPush(i,f,base){ const K=opt.window; let px=0,nx=0,pz=0,nz=0,py=0,ny=0, hits=[];
    for(let k=-K;k<=K;k++){ const w=0.5+0.5*Math.cos(Math.PI*k/(K+1)); const r=rawPush(i,f+k,base); if(k===0) hits=r.hits;
      px=Math.max(px,r.dx*w); nx=Math.min(nx,r.dx*w); pz=Math.max(pz,r.dz*w); nz=Math.min(nz,r.dz*w); py=Math.max(py,r.dy*w); ny=Math.min(ny,r.dy*w); }
    // the seat height is eased only over the sit-down itself (±4 frames), so a standing actor never floats up early
    const r0=rawPush(i,f,base); let dy=r0.dy; if(!dy){ for(let k=1;k<=4;k++){ const a=rawPush(i,f-k,base).dy, b=rawPush(i,f+k,base).dy; const w=1-k/5; if(a) dy=dy||a*w; if(b) dy=dy||b*w; } }
    return {dx:px+nx, dz:pz+nz, dy, hits}; }

  const api={
    get enabled(){ return opt.enabled; }, set enabled(v){ opt.enabled=!!v; },
    options:opt,
    ignore(obj){ ignored.add(obj); obstacles=null; cache.clear(); return api; },
    off(i,f0=-1e9,f1=1e9){ offs.push([i,f0,f1]); cache.clear(); return api; },
    rebuild(){ obstacles=null; cache.clear(); return api; },
    get obstacles(){ return ensure(); },
    resolve(i,f,st){ if(!opt.enabled||st._resolved) return st; const base={z:st.z, ox:st.ox||0};
      const d=smoothPush(i,f,base); st.ox=(st.ox||0)+d.dx; st.z=st.z+d.dz; st.oy=(st.oy||0)+d.dy; st._resolved=true; st._collide=d; return st; },
    // where actor i really is at frame f (story pose + collision push): {x, z, feet:[xL,xR], speed (m/frame)}; used by
    // world_life.js so animals and grass react to the actors. Pure function of the frame.
    actorPos(i,f){ const z0=(opt.z&&opt.z[i])??0; const B=body(i,f,{z:z0}); if(!B) return null; const d=opt.enabled?smoothPush(i,f,{z:z0}):{dx:0,dz:0};
      return {x:B.hipX+d.dx, z:z0+d.dz, feet:[B.samples[3].x+d.dx,B.samples[4].x+d.dx], footY:[B.samples[3].y0,B.samples[4].y0], speed:speed(i,f)}; },
    get count(){ return actors.length; },
    report(i,f,z=0){ const d=smoothPush(i,f,{z}); return {dx:+d.dx.toFixed(3), dz:+d.dz.toFixed(3), dy:+d.dy.toFixed(3), hits:d.hits}; },
    // contacts over the film, for the log / QA: [{actor, f0, f1, maxPush, objects}]
    summary(total,step=2,zs=[]){ const out=[]; for(let i=0;i<actors.length;i++){ let cur=null;
        for(let f=0;f<=total;f+=step){ const r=rawPush(i,f,{z:zs[i]??0}); const m=Math.hypot(r.dx,r.dz);
          if(m>0.005){ if(!cur){ cur={actor:i,f0:f,f1:f,maxPush:0,objects:new Set()}; out.push(cur); } cur.f1=f; cur.maxPush=Math.max(cur.maxPush,m); r.hits.forEach(h=>cur.objects.add(h)); }
          else cur=null; } }
      return out.map(c=>({...c, maxPush:+c.maxPush.toFixed(2), objects:[...c.objects]})); },
  };
  // set pieces that sit INSIDE each other (a balloon through a banner, a chair through a desk, a box through a wall):
  // pairs of top-level objects whose solid parts interpenetrate more than tol in all three axes (resting one on another,
  // a few cm, is fine). For QA: window.META.overlaps = S.collide.overlaps()
  api.overlaps=(tol=0.05)=>findOverlaps(S,cards,tol);
  S.collide=api;
  S._resolveCard=(card,st,f)=>{ const i=cardIndex.get(card); if(i==null) return st; return api.resolve(i,f,st); };
  return api;
}

// ---- object-in-object check (QA) ----
const isContainer=g=>g&&g.isGroup&&g.children.length>3&&g.position.lengthSq()<1e-6&&Math.abs(g.rotation.y)<1e-6;
function topOf(m,S){ let p=m; while(p.parent&&p.parent!==S.scene&&!isContainer(p.parent)) p=p.parent; return p; }
export function findOverlaps(S,cards=[],tol=0.03){
  const tinyUp=m=>{ let p=m; while(p){ if(p.userData&&(p.userData.tuft||p.userData.flower||p.userData.noOverlap||p.userData.window)) return true; p=p.parent; } return false; };
  const obs=collectObstacles(S,cards,{minHeight:0.05}).filter(o=>{ const sx=o.box[2]-o.box[0], sz=o.box[3]-o.box[1], sy=o.y1-o.y0; return sx<12&&sz<12&&Math.max(sx,sz,sy)>0.22&&!tinyUp(o.mesh); });
  const out=[], seen=new Set();
  for(let a=0;a<obs.length;a++) for(let b=a+1;b<obs.length;b++){ const A=obs[a], B=obs[b]; const ta=topOf(A.mesh,S), tb=topOf(B.mesh,S); if(ta===tb) continue;
    const oy=Math.min(A.y1,B.y1)-Math.max(A.y0,B.y0);
    // oriented footprints (SAT on the 4 box axes): turned houses and fences no longer report their empty AABB corners
    let pen=Infinity; for(const ax of [A.u,A.v,B.u,B.v]){ const ra=A.hu*Math.abs(A.u[0]*ax[0]+A.u[1]*ax[1])+A.hv*Math.abs(A.v[0]*ax[0]+A.v[1]*ax[1]);
      const rb=B.hu*Math.abs(B.u[0]*ax[0]+B.u[1]*ax[1])+B.hv*Math.abs(B.v[0]*ax[0]+B.v[1]*ax[1]); const d=Math.abs((A.cx-B.cx)*ax[0]+(A.cz-B.cz)*ax[1]); pen=Math.min(pen,ra+rb-d); }
    const ox=pen, oz=pen;
    if(Math.max(A.box[3],B.box[3])<-9) continue;                         // far background (fogged, never read)
    const thin=o=>Math.min(o.hu*2,o.hv*2,o.y1-o.y0)<0.1; if(thin(A)&&thin(B)) continue;   // frame bars, panels, boards meeting: joinery
    const big=o=>Math.max(o.box[2]-o.box[0],o.box[3]-o.box[1],o.y1-o.y0)>3, bA=big(A), bB=big(B); if(bA&&bB) continue;   // walls/ceilings/floors meeting
    const t=(bA||bB)?Math.max(tol,0.1):tol;                                // a post into a roof, a shelf into a wall: joints, not pierces
    if(ox<=t||oz<=t||oy<=t) continue;
    // a wall/backdrop plane hit only by a thin slice is a lean, not a pierce, unless the smaller thing goes > 30 % into it
    const small=Math.min(A.hu*A.hv,B.hu*B.hv)*4||1e-6; const frac=Math.min(1,pen*pen/small); if(frac<0.15) continue;
    const key=(ta.name||ta.uuid)+'|'+(tb.name||tb.uuid); if(seen.has(key)) continue; seen.add(key);
    const nm=(o,t)=>(t.name||o.name||'object')+' @'+[t.position.x,t.position.z].map(v=>v.toFixed(2)).join(',');
    out.push({a:nm(A,ta), b:nm(B,tb), depth:+Math.min(ox,oz,oy).toFixed(2), share:+Math.min(1,frac).toFixed(2), at:[+((Math.max(A.box[0],B.box[0])+Math.min(A.box[2],B.box[2]))/2).toFixed(2), +((Math.max(A.y0,B.y0)+Math.min(A.y1,B.y1))/2).toFixed(2), +((Math.max(A.box[1],B.box[1])+Math.min(A.box[3],B.box[3]))/2).toFixed(2)]}); }
  return out.sort((p,q)=>q.depth*q.share-p.depth*p.share);
}
