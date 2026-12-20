// engine/world.js — UNIVERSAL 3-PLANE WORLD SYSTEM. One call upgrades ANY location (built-in or custom):
//   const built = S.buildSetting('kitchen');                       // or build your own place on 'empty'
//   S.buildWorld({ timeOfDay:'sunset', weather:'clear', seed:3, density:1, foreground:'auto', horizon:'auto', crowd:4, sunbeams:'auto' });
// or from the URL / render.py:  --q 'time=night&weather=rain&seed=2&density=1.4&fg=auto&crowd=6&beams=1&horizon=city'
// (URL options also switch the world on for older scenes that never call buildWorld). Every option is optional:
//   timeOfDay  morning | day (default, = the classic look) | sunset | evening | night
//   weather    clear (default) | rain | snow | fog | leaves          (interiors: shown in the window views; fog also hazes the room)
//   seed       integer (default 1) — same location, visibly different dressing / wall textures / colours / clutter
//   density    0..2 (default 1) — amount of midground clutter
//   foreground auto (default) | none | branch | fence | doorframe | table_edge | chair_back | shelf_edge | hanging_lamp | bus_rail  (join with '+')
//   horizon    auto (default) | village | city | hills | field | coast | none   (exteriors)
//   crowd      0..N background silhouettes (default 0); exteriors walk in the far midground, interiors pass by outside the windows
//   sunbeams   auto (default: on for morning/day/sunset) | true | false | number (strength)
//   ambient    true (default) — wind sway, birds, drifting clouds, dust motes;  retexture: true (default) — procedural textures on flat walls/floors
//   dressing   auto (default) | none — ground detail + small set pieces near the lens (world_life.js)   URL &dress=0
//   animals    auto (default) | none | cat,dog,chickens,pigeons,sparrows — ink-card animals near the actors   URL &animals=...
//   room       {zb,xl,xr,hc} interior bounds for custom interiors (built-ins set built.room);  crowdZ  z of the crowd lane (exterior)
// Returns {opts, update(f,fps), info}; stage.applyCamera(f) calls update(f) every frame, so it is fully deterministic.
import * as THREE from 'three';
import { mulberry } from './textures.js';
import { TIME, TIME_NAMES, WEATHER_NAMES, applyTime, makeLamps, makeSunbeams, makeWeather } from './atmosphere.js';
import { nearDressing, animalsLayer } from './world_life.js';
import { peopleLayer } from './world_people.js';
import { airLayer } from './world_air.js';
import { foregroundLayer, midgroundDetail, horizonLayer, windowViews, ambientLife, FOREGROUND_NAMES, HORIZON_NAMES } from './world_layers.js';
export { TIME_NAMES, WEATHER_NAMES, FOREGROUND_NAMES, HORIZON_NAMES };
export const WORLD_DEFAULTS={timeOfDay:'day',weather:'clear',seed:1,density:1,foreground:'auto',horizon:'auto',crowd:0,sunbeams:'auto',ambient:true,retexture:true,dressing:'auto',animals:'auto',people:'auto',air:'auto'};
const INDOOR_NAMES=new Set(['room','school','shop','hospital','kitchen','bus']);
const CROWD_Z={street:-5.0,yard:-7.5,field:-9,rooftop:-30,market:-3.6,garden:-9,river:-14};
// world options from URL params (time, weather, seed, density, fg, horizon, crowd, beams); null if none given
export function worldOptsFromQuery(Q){ const m={air:'air',people:'people',dress:'dressing',dressing:'dressing',animals:'animals',time:'timeOfDay',weather:'weather',seed:'seed',density:'density',fg:'foreground',foreground:'foreground',horizon:'horizon',crowd:'crowd',beams:'sunbeams',sunbeams:'sunbeams',world:'world'};
  const o={}; let any=false; for(const [k,v] of Object.entries(m)){ const val=Q.get(k); if(val==null) continue; any=true; if(v==='world') continue; o[v]=['seed','density','crowd'].includes(v)?+val:val==='true'||val==='1'&&v==='sunbeams'?true:val==='false'||val==='0'&&v==='sunbeams'?false:val; }
  return any?o:null; }
export function buildWorld(S,setting,opts={}){ const o={...WORLD_DEFAULTS,...opts}; if(!TIME[o.timeOfDay]) o.timeOfDay='day'; if(!WEATHER_NAMES.includes(o.weather)) o.weather='clear';
  const built=S.built||{}; const indoor=INDOOR_NAMES.has(setting)||!!o.room||(!!built.room&&setting!=='empty');
  const ctx={setting,indoor,seed:o.seed|0,rng:mulberry((o.seed|0)*1013+setting.length*97+7),time:o.timeOfDay,weather:o.weather,crowd:o.crowd|0,crowdZ:o.crowdZ??CROWD_Z[setting],
    room:o.room||built.room||null,windows:[],lamps:[],P:TIME[o.timeOfDay]};
  S.scene.traverse(m=>{ if(m.userData&&m.userData.window) ctx.windows.push(m); if(m.userData&&m.userData.lamp) ctx.lamps.push(m); });
  const parts={}, ups=[];
  ctx.P=applyTime(S,o.timeOfDay,ctx);
  if(o.retexture!==false||o.density>0) parts.mid=midgroundDetail(S,ctx,o.retexture===false?0:o.density);
  parts.horizon=horizonLayer(S,ctx,o.horizon); if(parts.horizon) ups.push(parts.horizon);
  parts.windows=windowViews(S,ctx); if(parts.windows) ups.push(parts.windows);
  if(indoor&&!ctx.lamps.length&&ctx.P.lamps>0&&ctx.room){ const R=ctx.room, L=new THREE.Group(); L.position.set((R.xl+R.xr)/2*0.3,R.hc,R.zb+2.2); L.userData.swayPend=1; L.userData.lamp={color:'#fff1c8'};
    const cord=new THREE.Mesh(new THREE.CylinderGeometry(0.008,0.008,0.6,6),S.toon('#333')); cord.position.y=-0.3; L.add(cord); const sh=new THREE.Mesh(new THREE.ConeGeometry(0.2,0.18,14,1,true),S.toon('#c9a24a',{side:THREE.DoubleSide})); sh.position.y=-0.62; L.add(sh);
    const b=new THREE.Mesh(new THREE.SphereGeometry(0.05,10,8),new THREE.MeshBasicMaterial({color:'#fff1c8'})); b.position.y=-0.66; L.add(b); S.add(L,{cast:false}); ctx.lamps.push(L); }
  parts.lamps=makeLamps(S,ctx,ctx.P);
  const beamsOn=o.sunbeams==='auto'?['morning','day','sunset'].includes(o.timeOfDay)&&(indoor?ctx.windows.some(w=>!w.userData.window.scroll):o.timeOfDay!=='day'):!!o.sunbeams;
  if(beamsOn){ parts.beams=makeSunbeams(S,ctx,ctx.P,typeof o.sunbeams==='number'?o.sunbeams:1); if(parts.beams) ups.push(parts.beams); }
  parts.weather=makeWeather(S,ctx,o.weather,ctx.P); if(parts.weather) ups.push(parts.weather);
  if(o.ambient!==false){ parts.ambient=ambientLife(S,ctx,o); ups.push(parts.ambient); }
  // NEAR world (world_life.js): ground detail + small set pieces between the lens and the actors, and ink-card animals
  if(o.dressing!==false&&o.dressing!=='none'&&o.dressing!=='0'&&o.dressing!==0) parts.near=nearDressing(S,ctx,{density:o.density});
  parts.air=airLayer(S,ctx,o.air); if(parts.air) ups.push(parts.air);
  parts.people=peopleLayer(S,ctx,o.people); if(parts.people) ups.push(parts.people);
  parts.animals=animalsLayer(S,ctx,o.animals); if(parts.animals) ups.push(parts.animals);
  parts.fg=foregroundLayer(S,ctx,o.foreground); if(parts.fg) ups.push(parts.fg);
  if(ctx.skyMat) ups.push({update:(f,fps)=>{ ctx.skyMat.uniforms.t.value=f/fps; }});
  const info={setting,indoor,time:o.timeOfDay,weather:o.weather,seed:ctx.seed,windows:ctx.windows.length,lamps:ctx.lamps.length,clutter:parts.mid?parts.mid.added:0,retextured:parts.mid?parts.mid.retex:0,
    horizon:parts.horizon?parts.horizon.kind:null,foreground:parts.fg?parts.fg.els.map(e=>e.name):[],sunbeams:!!parts.beams,crowd:ctx.crowd,near:parts.near||null,animals:parts.animals?parts.animals.items.map(a=>a.kind):[],people:parts.people?parts.people.items.map(a=>a.act):[],air:parts.air?parts.air.kinds:[]};
  if(typeof window!=='undefined'){ window.WORLD_INFO=info; if(new URLSearchParams(location.search).get('worldlog')) console.log('WORLD_INFO '+JSON.stringify(info)); }
  return { opts:o, info, parts, update(f,fps=30){ for(const u of ups) u.update(f,fps); } }; }
