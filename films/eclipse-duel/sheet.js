import { W, H, Cam, setX, initStamps, B, css, c, fill, nrm } from './engine.js';
import { POSE, fighter, palMix, swing, run, pm } from './chars.js';
const ctx = document.getElementById('c').getContext('2d'); setX(ctx); initStamps();
const E = t => ({ pal: palMix(t), wind: [.5, .05, -.1] });
const mkst = (who, pose, yaw, o = {}) => { const s = Object.assign({ who, pos: [0, 0, 0], yaw, pose, t: 1 }, o); return s; };
window.DUR = 10;
window.render = t => {
  B.n = Math.floor(t * 12); const n = Math.floor(t); ctx.fillStyle = n % 2 ? '#3a3f78' : '#e9b98c'; ctx.fillRect(0, 0, W, H); const e = E(n % 2);
  const kS = { sw: { d: nrm([-.3, -.4, .8]), n: [0, 1, 0] } };
  if (n < 2) { // figures
    const L = [['W', POSE.stand, 0], ['W', POSE.lunge, 1.2], ['W', POSE.arch, 1.57], ['K', null, .0], ['K', null, -1.0], ['K', run(.6), 1.57]];
    L.forEach(([w, p, y], i) => { const cam = new Cam([0, 1.25, 8.2], [0, 1.1, 0], 0, 24, 0); cam.sx = -780 + i * 312; let o = { sw: { d: nrm([-.25, -.75, .6]), n: [1, 0, 0] } }; let ps = p; if (w === 'K' && !p) { const s = swing(POSE.lunge, i === 3 ? -1.9 : .5, i === 3 ? .3 : 1.2, 0); ps = s.pose; o = { sw: s.sw, two: true }; } fighter(cam, mkst(w, ps, y, o), e); });
  } else { const i = n - 2, wh = i < 4, yaw = [0, .6, 1.2, -.5][i % 4]; const st = mkst(wh ? 'W' : 'K', POSE.stand, yaw, { ex: wh ? { lid: 1, lum: i === 1 ? .8 : 0 } : { mouth: i % 4 === 0 || i % 4 === 1 ? 1 : 0, rage: 1, cuts: i % 4 } }); const y = wh ? 1.66 : 1.98; const cam = new Cam([0, y - .03, 1.5], [0, y - .03, 0], 0, 24, 0); fighter(cam, st, e); }
};
window.READY = true;
