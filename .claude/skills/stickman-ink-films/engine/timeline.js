// engine/timeline.js — VOICE-FIRST timeline: the scene's cuts and beats come from the measured voice-over
// (tools/vo.py writes out/<name>_vo_timing.json: {total, fps?, phrases:[{id,text,start,end,pause_after,hook?}]}).
//   import { loadTiming, voiceTimeline } from '../../engine/timeline.js';
//   const T=await loadTiming('out/film_vo_timing.json', {seconds:20, ids:['hook','meet','react','bye']});   // fallback if missing
//   const TL=voiceTimeline(T,[{id:'hook',from:'hook'},{id:'meet',from:'meet'},{id:'react',from:'react'},{id:'bye',from:'bye'}],{lead:0.15});
//   TL.TOTAL, TL.shot('react') -> {id,f0,f1}, TL.at('react',0.5) -> frame at 50% of that LINE, TL.keys -> contact-sheet frames
// Rules: a shot starts 'lead' seconds before its first line (the picture leads the voice slightly), ends where the next shot
// starts; the last shot ends at the end of the audio (incl. tail). The first shot is the HOOK / cold open (≤ ~3 s).
export const FPS=30;
const fr=(t,fps=FPS)=>Math.round(t*fps);
// fetch a timing JSON relative to the kit root; if it does not exist, build an even placeholder timing so the scene still runs
export async function loadTiming(path,fb={}){
  if(path){ try{ const r=await fetch('/'+path.replace(/^\/+/,'')+'?'+Date.now()); if(r.ok){ const T=await r.json(); T.source=path; return T; } }catch(e){} }
  const ids=fb.ids||['hook','meet','react','bye'], secs=fb.seconds||20, hook=Math.min(2.8,secs*0.14), rest=(secs-hook-1.0)/(ids.length-1);
  let t=0; const phrases=ids.map((id,i)=>{ const d=i===0?hook:rest-0.35; const p={id,text:'',start:+t.toFixed(3),end:+(t+d).toFixed(3),pause_after:0.35}; t+=d+0.35; return p; });
  return {total:+(t+0.65).toFixed(3), placeholder:true, phrases};
}
// plan: [{id, from: phraseId|index, lead?}] in film order. Returns the shot list + helpers.
export function voiceTimeline(T,plan,o={}){
  const fps=o.fps||T.fps||FPS, lead=o.lead??0.15, P=T.phrases||[];
  const idx=k=>typeof k==='number'?k:P.findIndex(p=>p.id===k);
  const TOTAL=fr(T.total,fps);
  const shots=plan.map((s,i)=>{ const j=idx(s.from??s.id); const ph=j>=0?P[j]:null;
    const f0=i===0?0:ph?Math.max(0,fr(ph.start-(s.lead??lead),fps)):null; return {id:s.id,from:j,f0,f1:0,line:ph?ph.id:null,missing:!ph}; });
  // a PLAN shot whose line is not in the script (fewer phrases than shots) gets the second half of the previous shot
  for(let i=1;i<shots.length;i++) if(shots[i].f0==null){ let n=TOTAL; for(let k=i+1;k<shots.length;k++) if(shots[k].f0!=null){ n=shots[k].f0; break; }
    const pv=shots[i-1].f0; shots[i].f0=Math.round(pv+(n-pv)*0.5); }
  const missing=shots.filter(s=>s.missing).map(s=>s.id);
  for(let i=0;i<shots.length;i++){ shots[i].f1=i<shots.length-1?shots[i+1].f0:TOTAL; if(shots[i].f1<=shots[i].f0) shots[i].f1=shots[i].f0+1; }
  const byId=Object.fromEntries(shots.map(s=>[s.id,s]));
  const pid=id=>{ const j=idx(id); return P[j]; };
  const at=(id,u=0)=>{ const p=pid(id); if(!p){ const s=byId[id]; return s?Math.round(s.f0+(s.f1-s.f0)*u):0; } return fr(p.start+(p.end-p.start)*u,fps); };
  const shotAt=f=>{ for(const s of shots) if(f<s.f1) return s; return shots[shots.length-1]; };
  // contact-sheet keys: 2-3 per shot (just after the cut, mid, just before the next cut)
  const keys=[]; const cap={};
  for(const s of shots){ const L=s.f1-s.f0; const ks=L>60?[s.f0+6,Math.round(s.f0+L*0.55),s.f1-6]:[Math.round(s.f0+L*0.5)]; for(const k of ks){ keys.push(k); cap[k]=s.id; } }
  const hook=shots[0]; const hookWarn=hook&&(hook.f1-hook.f0)>fps*3.2?'hook shot longer than ~3 s: tighten the first line / cut to the strongest image sooner':null;
  // the line being spoken at frame f (for in-scene captions / debugging)
  const lineAt=f=>{ const t=f/fps; for(const p of P) if(t>=p.start&&t<=p.end) return p; return null; };
  // word onset estimate (no word timings from TTS): syllable share of the line's speech time, internal pauses (gaps) skipped.
  // Use it to land a camera beat / cut on the FIRST SYLLABLE of a key word (book §14.5: ±3 frames) — TL.word('bite','закашлявся')
  const VOW=/[аеєиіїоуюяaeiouy]/gi;
  // with an ElevenLabs voice the timing JSON carries REAL word onsets (p.words: [{w,start,end}] in film seconds) and those win.
  const norm=s=>String(s).toLowerCase().replace(/\u0301/g,'').replace(/[^\p{L}\p{N}'’-]/gu,'');
  const word=(id,w,off=0)=>{ const p=pid(id); if(p&&p.words&&p.words.length){ const q=norm(String(w).split(/\s+/)[0]); const hit=p.words.find(x=>norm(x.w)===q)||p.words.find(x=>norm(x.w).startsWith(q)||q.startsWith(norm(x.w))&&norm(x.w).length>=3);
      if(hit) return fr(hit.start+off,fps); }
    if(!p||!p.text) return at(id,0); const txt=(p.spoken||p.text).replace(/\u0301/g,''); const i=txt.toLowerCase().indexOf(String(w).toLowerCase());
    if(i<0){ console.warn('TL.word: "'+w+'" not in line '+id); return at(id,0); } const syl=t=>(t.match(VOW)||[]).length; const before=syl(txt.slice(0,i)), all=Math.max(1,syl(txt));
    const gaps=[...(p.gaps||[])].sort((a,b)=>a[0]-b[0]); const speech=(p.end-p.start)-gaps.reduce((s2,g)=>s2+(g[1]-g[0]),0); let t=before/all*speech;
    for(const g of gaps) if(t>=g[0]-1e-6) t+=g[1]-g[0]; return fr(p.start+t+off,fps); };
  return {fps,TOTAL,shots,word,shot:id=>byId[id],shotAt,at,start:id=>at(id,0),end:id=>at(id,1),keys:[...new Set(keys)].sort((a,b)=>a-b),captions:cap,lineAt,hookWarn,missing,phrases:P,placeholder:!!T.placeholder};
}
