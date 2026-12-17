// engine/fx.js — cartoon effects for hybrid films.
// Card-drawn fx (burst ring, stars, dust) are fields of the fx object passed to InkMan.draw, in LOCAL card coords.
// World fx (falling leaves, floating motes) are 3D meshes.
import * as THREE from 'three';
import { sstep } from '../rig/anim.js';
import { mulberry } from './engine.js';
export { emptyFx } from './stage.js';
// impact burst ring on the card (e.g. a bonk, a kick): p = local card point
export function burst(fx,f,f0,p,dur=9){ if(f>=f0&&f<f0+dur){ fx.catch=(f-f0)/dur; fx.catchP=p; } }
export function slam(fx,f,f0,p,dur=9){ if(f>=f0&&f<f0+dur){ fx.slam=(f-f0)/dur; fx.slamP=p; } }
// twinkling stars around p between f0 and f1
export function stars(fx,f,f0,f1,p,fade=6){ if(f>=f0&&f<f1){ fx.sparkle=Math.max(fx.sparkle,sstep(f0,f0+fade,f)*(1-sstep(f1-fade,f1,f))); fx.sparkleP=p; } }
// speed lines / smear ghost around a fast move
export function ghost(fx,f,f0,f1){ fx.ghost=Math.max(fx.ghost,sstep(f0,f0+3,f)*(1-sstep(f1-3,f1,f))); }
// dust puffs kicked up at ground level near x0 (card-local x)
export function dust(fx,f,f0,x0,n=3,dur=12){ for(let i=0;i<n;i++){ const t=(f-f0-i*2)/dur; if(t<0||t>1) continue; fx.dust.push({p:[x0+(i-1)*0.16*(1+t),0.03+t*0.08],r:0.025+t*0.04,i:i+f0,a:1-t}); } }
// crumbs / small specks flying off a point (bites, crunches)
export function crumbs(fx,f,f0,p,n=4,dur=10){ if(f<f0||f>=f0+dur) return; for(let i=0;i<n;i++){ const t=(f-f0)/dur; fx.dust.push({p:[p[0]+i*0.03,p[1]+t*0.1*(i%2?1:-0.5)],r:0.012+0.008*i,i:900+i,a:1-t}); } }
// falling leaves in the world: call drop(f) every frame
export function makeLeaves(stage,n=18,col='#6aa544'){ const S=stage, leaves=[]; const mat=S.toon(col,{side:THREE.DoubleSide});
  for(let i=0;i<n;i++){ const m=new THREE.Mesh(new THREE.CircleGeometry(0.035,5),mat); m.scale.set(1.4,0.7,1); m.visible=false; S.add(m,{cast:false}); leaves.push(m); }
  // events: [{f0, n, center:[x,y,z], spread}]
  return function drop(f,events){ let k=0; for(const ev of events){ for(let j=0;j<(ev.n??leaves.length)&&k<leaves.length;j++,k++){ const m=leaves[k]; const t=f-ev.f0-(j%5)*3;
      if(t<0||t>70){ m.visible=false; continue; } m.visible=true; const r=mulberry(k*31+7); const sp=ev.spread??0.9, c=ev.center;
      m.position.set(c[0]-sp+r()*2*sp+Math.sin(t*0.12+k)*0.12+t*0.004, Math.max(0.01,c[1]-t*0.03), c[2]-0.4+r()*0.9); m.rotation.set(t*0.1+k,t*0.07,t*0.13); } }
    for(;k<leaves.length;k++) leaves[k].visible=false; };
}
// decaying oscillation after a hit (tree shake, wobble): sum over hits of a*exp(-k t)*sin(w t)
export function shake(f,hits){ let s=0; for(const [f0,a,k,w] of hits) if(f>=f0) s+=a*Math.exp(-(f-f0)*k)*Math.sin((f-f0)*w); return s; }
// ballistic flight from p0 to p1 in T frames (y up), returns position; G in m/frame^2 (9.8/900 at 30 fps)
export const G=9.8/900;
export function ballistic(p0,p1,T,t,g=G){ const vy0=(p1[1]-p0[1]+0.5*g*T*T)/T, u=t/T; return [p0[0]+(p1[0]-p0[0])*u, p0[1]+vy0*t-0.5*g*t*t, p0[2]+(p1[2]-p0[2])*u]; }
