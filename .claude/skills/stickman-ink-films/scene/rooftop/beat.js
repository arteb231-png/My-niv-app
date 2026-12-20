// scene/rooftop/beat.js — the v4 film beat: walk, trip, domino reaction, crouch, dive, slide, proud finish
import { clamp, lerp, sstep, easeIO, track, footTrack, LT, LUA, LLA, LTH, LSH, HR } from '../../rig/anim.js';
import { makeEmotionTrack } from '../../face/faces.js';
export const hipX=f=>-1.6+0.036*f;
function walkPose(f){
  const hx=hipX(f), hy=0.485+0.035*(1-Math.cos(2*Math.PI*f/10))/2;
  const footAt=off=>{
    const c=f-off, j=Math.floor(c/20), cc=c-20*j, land=off+20*j, x0=hipX(land)+0.216;
    if(cc<12) return [x0,0,0];
    const t=(cc-12)/8, e=easeIO(t);
    return [lerp(x0,hipX(land+20)+0.216,e), 0.085*Math.sin(Math.PI*t), lerp(-0.45,0.12,t)];
  };
  const sL=-Math.cos(2*Math.PI*(f-2.5)/20);
  const lean=0.13+0.03*Math.sin(2*Math.PI*f/10);
  const shx=hx+Math.sin(lean)*0.26, shy=hy+0.26;
  return { hip:[hx,hy], lean, tilt:-0.05+0.035*Math.sin(2*Math.PI*(f-2)/10), sq:1,
    footL:footAt(0), footR:footAt(10),
    handL:[shx+0.2*sL, shy-0.35+0.06*Math.abs(sL)], handR:[shx-0.2*sL, shy-0.35+0.06*Math.abs(sL)] };
}

export function buildTimeline(C, catchPos, P={LT,LUA,LLA,LTH,LSH,HR}){
  // retarget for non-hero proportions: legs scale hip height, torso+arms scale hand offsets from the hip;
  // the retarget fades to 0 around the catch so the hands still meet the real (physics) vase, then returns.
  const kL=(P.LTH+P.LSH)/(LTH+LSH), kA=(P.LT*0.84+P.LUA+P.LLA)/(LT*0.84+LUA+LLA);
  const wR=f=>1-sstep(C-9,C,f)+sstep(C,C+7,f);
  const retarget=(o,f,hold)=>{ const w=wR(f); if(Math.abs(kL-1)+Math.abs(kA-1)<1e-4||w<=0) return o; const hy=o.hip[1], ny=lerp(hy,hy*kL,w);
    const tr=q=>[lerp(q[0],o.hip[0]+(q[0]-o.hip[0])*kA,w), lerp(q[1],ny+(q[1]-hy)*kA,w)];
    o.handL=tr(o.handL); o.handR=tr(o.handR); if(o.hold) o.hold=tr(o.hold); o.hip=[o.hip[0],ny]; return o; };
  const [vx,vy]=catchPos;
  const hipC=[vx-0.74, Math.max(0.2, vy-0.13)];
  const hold=track([[C,[vx,vy]],[C+4,[hipC[0]+0.6,0.31],'out'],[C+16,[hipC[0]+0.86,0.31],'out'],[C+28,[hipC[0]+0.56,0.72]],
    [C+36,[hipC[0]+0.42,0.92]],[C+43,[hipC[0]+0.47,1.08],'out'],[C+50,[hipC[0]+0.47,1.02]],[C+90,[hipC[0]+0.47,1.03]]]);
  const GF=[-0.118,0.1], GN=[0.1,-0.17];
  const hip=track([[40,[hipX(40),0.49]],[46,[hipX(46),0.485],'lin'],[54,[0.55,0.43],'in'],[60,[0.93,0.40],'lin'],[65,[1.0,0.41],'out'],
    [78,[0.84,0.49]],[C-24,[0.88,0.49]],[C-17,[0.82,0.30]],[C-14,[0.98,0.36],'in'],[C-7,[(0.98+hipC[0])/2+0.1,0.70],'out'],
    [C,hipC,'in'],[C+4,[hipC[0]+0.1,0.13],'out'],[C+16,[hipC[0]+0.36,0.13],'out'],[C+28,[hipC[0]+0.22,0.30]],[C+36,[hipC[0]+0.18,0.42]],
    [C+43,[hipC[0]+0.18,0.52],'out'],[C+48,[hipC[0]+0.18,0.47]],[C+54,[hipC[0]+0.18,0.50]],[C+90,[hipC[0]+0.18,0.495]]]);
  const lean=track([[40,0.1],[46,0.16],[54,0.75],[60,0.98],[65,0.92],[78,-0.14],[C-24,0.06],[C-17,0.66],[C-14,0.74],[C-7,1.15],[C,1.42],
    [C+4,1.5],[C+16,1.48],[C+28,0.55],[C+36,0.1],[C+43,-0.2],[C+50,-0.12],[C+90,-0.12]]);
  const tilt=track([[40,-0.04],[46,-0.35],[52,-0.15],[60,-0.45],[66,-0.3],[78,0.22],[C-24,0.05],[C-17,-0.32],[C-7,-0.45],[C,-0.55],[C+16,-0.6],
    [C+28,-0.2],[C+36,0.0],[C+43,-0.42],[C+50,-0.38],[C+90,-0.36]]);
  const sq=track([[40,1],[58,1],[61,0.93],[65,1],[C-20,1],[C-17,0.82],[C-14,0.94],[C-11,1.12],[C-5,1.06],[C,1.08],[C+3,0.88],[C+8,1.02],[C+12,1],
    [C+40,1],[C+43,1.09],[C+47,0.94],[C+51,1.0],[C+90,1]]);
  const footL=footTrack([[40,0.056,0,0],[50,0.056,0,0],[56,0.70,0,0,0.09],[74,0.70,0,0],[80,0.82,0,0,0.06],[C-14,0.82,0,0],
    [C-6,hipC[0]-0.75,0.42,-0.6,0,'out'],[C,hipC[0]-0.52,0.33,-0.9],[C+4,hipC[0]-0.42,0.06,-1.3],[C+16,hipC[0]-0.12,0.06,-1.3],
    [C+28,hipC[0]-0.12,0,0],[C+36,hipC[0]-0.02,0,0,0.05],[C+44,hipC[0]-0.2,0,0],[C+90,hipC[0]-0.2,0,0]]);
  const footR=footTrack([[40,hipX(30)+0.216,0,0],[42,hipX(30)+0.216,0,0],[46,0.155,0.035,-0.25,0.05,'out'],[51,0.155,0.03,-0.35],
    [58,1.04,0,0,0.12],[74,1.04,0,0],[80,0.97,0,0,0.05],[C-14,0.97,0,0],[C-6,hipC[0]-0.6,0.30,-0.3,0,'out'],[C,hipC[0]-0.62,0.42,-0.7],
    [C+4,hipC[0]-0.5,0.16,-1.2],[C+16,hipC[0]-0.2,0.16,-1.2],[C+28,hipC[0]+0.46,0,0,0.12],[C+36,hipC[0]+0.36,0,0],[C+44,hipC[0]+0.36,0,0],[C+90,hipC[0]+0.36,0,0]]);
  const hL=track([[40,[0,0]],[46,[0.30,1.18]],[50,[0.48,1.02]],[54,[0.97,0.86]],[60,[1.42,0.88],'lin'],[65,[1.36,0.84],'out'],
    [78,[1.09,1.0]],[C-24,[1.10,1.0]],[C-17,[0.52,0.52]],[C-14,[0.62,0.50]],[C-7,[hipC[0]+0.1,1.0]],[C,[vx+GN[0],vy+GN[1]]]]);
  const hR=track([[40,[0,0]],[46,[0.12,1.02]],[50,[0.58,1.22]],[54,[0.92,0.96]],[60,[1.20,0.69],'lin'],[65,[1.19,0.67],'out'],
    [78,[0.9,1.01]],[C-24,[0.9,1.02]],[C-17,[0.47,0.58]],[C-14,[0.58,0.55]],[C-7,[hipC[0]+0.02,1.05]],[C,[vx+GF[0],vy+GF[1]]]]);
  const total=Math.max(210, C+70);
  const emo=makeEmotionTrack([[0,'neutral'],[8,'happy'],[44,'surprised'],[64,'sad'],[C-22,'angry'],[C+1,'surprised'],[C+20,'happy']],[30,90,C+32,C+62]);
  function pose(f){
    const wk=walkPose(Math.min(f,60));
    const p={ hip:hip(f), lean:lean(f), tilt:tilt(f), sq:sq(f), footL:footL(f), footR:footR(f) };
    if(f<C){ p.handL=hL(Math.max(f,46)); p.handR=hR(Math.max(f,46)); }
    else { const h=hold(f); p.handL=[h[0]+GN[0],h[1]+GN[1]]; p.handR=[h[0]+GF[0],h[1]+GF[1]]; p.hold=h; }
    const w=sstep(41,46,f);
    let out=p;
    if(w<1){ out={}; for(const k of Object.keys(wk)){ const a=wk[k], b=p[k];
      out[k]=Array.isArray(a)?a.map((v,j)=>lerp(v,b[j],w)):lerp(a,b,w);} }
    // dive: arms swing from tucked (anticipation) to reaching forward, always in front of the shoulders
    if(f>C-16 && f<C){ const ln=out.lean, up=[Math.sin(ln),Math.cos(ln)], sq=out.sq, hip=out.hip;
      const sh=[hip[0]+up[0]*LT*0.84*sq, hip[1]+up[1]*LT*0.84*sq];
      const mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
      const t1=sstep(C-16,C-12,f), t2=sstep(C-12,C-6,f), t3=sstep(C-5,C,f);
      let L=mix(hL(C-16),[sh[0]-0.3,sh[1]-0.26],t1); L=mix(L,[sh[0]+0.36,sh[1]+0.10],t2); L=mix(L,[vx+GN[0],vy+GN[1]],t3);
      let Rr=mix(hR(C-16),[sh[0]-0.34,sh[1]-0.2],t1); Rr=mix(Rr,[sh[0]+0.32,sh[1]+0.16],t2); Rr=mix(Rr,[vx+GF[0],vy+GF[1]],t3);
      out.handL=L; out.handR=Rr; }
    out=retarget(out===p?{...p}:out,f);
    // head clearance: while the vase is held up high, keep it beside the head, not behind it (big-headed specs)
    if(out.hold && f>C+20){ const ln=out.lean, up=[Math.sin(ln),Math.cos(ln)], hp=out.hip;
      const hc=[hp[0]+up[0]*(P.LT+0.1+P.HR*0.9), hp[1]+up[1]*(P.LT+0.1+P.HR*0.9)];
      const need=hc[0]+P.HR*1.05+0.12+(P.brim||0)-out.hold[0], w=sstep(C+20,C+34,f);
      if(need>0 && out.hold[1]>hc[1]-P.HR-0.2){ const dx=need*w, dy=-Math.min(0.08,need*0.6)*w; for(const k of ['hold','handL','handR']) out[k]=[out[k][0]+dx,out[k][1]+dy]; } }
    // bone-length safety: pull unreachable IK targets to max reach (never stretch bones)
    { const ln=out.lean, up=[Math.sin(ln),Math.cos(ln)], hip=out.hip, sq=out.sq;
      const sh=[hip[0]+up[0]*P.LT*0.84*sq, hip[1]+up[1]*P.LT*0.84*sq];
      const pull=(root,t,max)=>{ const dx=t[0]-root[0], dy=t[1]-root[1], d=Math.hypot(dx,dy); return d>max? [root[0]+dx/d*max, root[1]+dy/d*max] : t; };
      const RA=(P.LUA+P.LLA)*0.985, RL=(P.LTH+P.LSH)*0.99;
      out.handL=pull(sh,out.handL,RA); out.handR=pull(sh,out.handR,RA);
      for(const k of ['footL','footR']){ const ft=out[k]; const a=pull(hip,[ft[0]-0.01,ft[1]+0.03],RL); out[k]=[a[0]+0.01,a[1]-0.03,ft[2]]; }
    }
    Object.assign(out, emo(f));
    return out;
  }
  return {pose,total,C,hold:f=>pose(f).hold||hold(f)};
}

