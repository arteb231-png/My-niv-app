import fs from 'fs'; import {segRanges} from '../scene/nv/plan.js';
const ep=+process.argv[2]; const T=JSON.parse(fs.readFileSync(`out/nv_e${ep}_vo_timing.json`)); console.log(segRanges(ep,T).map((s,i)=>`${i} ${s.id} ${s.f0} ${s.f1-1}`).join('\n'));
