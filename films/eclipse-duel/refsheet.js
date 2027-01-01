// Frame one: the model sheet (figures, portraits, city and sunset strip)
import { W, H, Cam, setX, X, B, c, css, nrm, stroke, mk } from './engine.js'; import { POSE, fighter, palMix, swing } from './chars.js'; import * as Wd from './world.js';
export function sheetFrame(ctx) {
  const E = { pal: palMix(0), wind: [.35, 0, -.2] }; B.n = 2; setX(ctx); const st = mk(); setX(st.x); const cm = new Cam([12, 34, -80], [0, 12, 60], 0, 62); Wd.sky(cm, 0); Wd.city(cm, 0); for (const b of Wd.causeway(cm)) Wd.box(cm, b); setX(ctx);
  ctx.fillStyle = '#efe2cb'; ctx.fillRect(0, 0, W, H); ctx.drawImage(st.cv, 0, 250, W, 560, 480, 830, 960, 220);
  const fig = (who, x, yaw, pose, sw, two) => { const cam = new Cam([0, 1.3, 8], [0, 1.16, 0], 0, 20, 0); cam.sx = x; fighter(cam, { who, pos: [0, 0, 0], yaw, pose, t: 1, sw, two }, E); }; fig('W', -745, .35, POSE.regal, { d: nrm([-.3, -.8, .4]), n: [1, 0, 0] }); const q = POSE.stand.slice(); q[6] = -.4; q[7] = .75; fig('K', 740, -.3, q, { d: nrm([-.16, .97, -.2]), n: [.2, 0, 1] });
  const bust = (who, x, yaw, ex, y) => { ctx.save(); ctx.beginPath(); ctx.rect(x, 40, 460, 760); ctx.clip(); const cam = new Cam([0, y, 1.35], [0, y, 0], 0, 24, 0); cam.sx = x + 230 - W / 2; cam.sy = -60; fighter(cam, { who, pos: [0, 0, 0], yaw, pose: POSE.stand, t: 1, ex }, E, { noCape: 1 }); ctx.restore(); }; bust('W', 485, .35, { lid: .95 }, 1.66); bust('K', 975, -.25, { mouth: 1, rage: 1, lid: 1.2 }, 1.97);
  for (const [a, b] of [[[480, 40], [480, 1050]], [[960, 40], [960, 815]], [[1440, 40], [1440, 1050]], [[480, 822], [1440, 822]]]) stroke([a, b], 4, c('#5a3f4a'), { smooth: false, in: .05, out: .05 });
}
