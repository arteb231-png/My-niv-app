// Ink faces: emotions, blinks, lip-sync mouth, hair styles, glasses, caps.
import { INK, stroke, sub, blob, circ, rng, PPM } from '../rig/rig.js';
const D2R = Math.PI / 180;

export const EMO = {
  neutral:    { brow: 0, browY: 0, eye: 1, curve: 0.15, open: 0, smirk: 0, wink: 0 },
  happy:      { brow: -6, browY: 0.01, eye: 0.75, curve: 0.85, open: 0.25, smirk: 0, wink: 0 },
  sad:        { brow: -24, browY: 0.005, eye: 0.85, curve: -0.7, open: 0, smirk: 0, wink: 0 },
  angry:      { brow: 26, browY: -0.012, eye: 0.85, curve: -0.5, open: 0.1, smirk: 0, wink: 0 },
  smug:       { brow: 10, browY: 0, eye: 0.55, curve: 0.45, open: 0, smirk: 0.8, wink: 0 },
  shocked:    { brow: -14, browY: 0.035, eye: 1.45, curve: -0.2, open: 0.9, smirk: 0, wink: 0 },
  determined: { brow: 18, browY: -0.008, eye: 0.9, curve: -0.15, open: 0, smirk: 0, wink: 0 },
  curious:    { brow: -8, browY: 0.02, eye: 1.15, curve: 0.05, open: 0.1, smirk: 0.3, wink: 0 },
  bored:      { brow: 0, browY: -0.005, eye: 0.45, curve: -0.15, open: 0, smirk: 0, wink: 0 },
  sly:        { brow: 8, browY: 0.01, eye: 0.8, curve: 0.6, open: 0, smirk: 1, wink: 1 },
  gossip:     { brow: -10, browY: 0.015, eye: 1.1, curve: 0.3, open: 0.35, smirk: 0.4, wink: 0 },
  yawn:       { brow: -8, browY: 0.01, eye: 0.05, curve: 0, open: 1.2, smirk: 0, wink: 0 },
  proud:      { brow: -4, browY: 0.01, eye: 0.6, curve: 0.9, open: 0.15, smirk: 0, wink: 0 },
};

export function drawHead(ctx, spec, sk, p, opts, P, W, sd, F) {
  const emo = opts.emo || EMO.neutral;
  const [cx, cy] = P(sk.head);
  const r = sk.headR * (spec.headScale || 1) * PPM;
  const look = p.look, ox = look * r * 0.32 * F;
  const skin = spec.skin || '#fbf1e1';
  ctx.save(); ctx.translate(cx, cy); ctx.rotate((p.head + p.lean * 0.3) * D2R * F);
  const hs = spec.hairStyle;
  if (hs === 'bouffant') blob(ctx, circ(0, -r * 0.55, r * 1.25, 24, 1.1, 0.95), spec.hair, W * 0.9, sd(30));
  if (hs === 'ponytail') blob(ctx, [[-r * 0.8 * F, -r * 0.3], [-r * 1.6 * F, r * 0.2], [-r * 1.5 * F, r * 0.9], [-r * 1.0 * F, r * 0.2]], spec.hair, W * 0.8, sd(31));
  blob(ctx, circ(0, 0, r, 30, 1, 1.03), skin, W, sd(33));
  if (hs === 'messy') {
    const pts = []; for (let i = 0; i <= 8; i++) { const a = Math.PI * (1.05 + i / 8 * 0.9), rr = r * (i % 2 ? 1.22 : 1.02); pts.push([Math.cos(a) * rr, Math.sin(a) * rr + r * 0.05]); }
    pts.push([r * 0.9, -r * 0.35], [-r * 0.9, -r * 0.35]); blob(ctx, pts, spec.hair, W * 0.85, sd(34));
  } else if (hs === 'bouffant') {
    blob(ctx, [[-r * 1.02, -r * 0.1], [-r * 0.9, -r * 0.8], [0, -r * 1.12], [r * 0.9, -r * 0.8], [r * 1.02, -r * 0.1], [r * 0.4, -r * 0.55], [-r * 0.3, -r * 0.5]], spec.hair, W * 0.85, sd(35));
    if (opts.frazzle) for (let i = 0; i < 9; i++) { const a = Math.PI * (1.05 + i / 9 * 0.9); stroke(ctx, [[Math.cos(a) * r * 1.4, Math.sin(a) * r * 1.3 - r * 0.4], [Math.cos(a) * r * 2.0, Math.sin(a) * r * 1.9 - r * 0.5]], W * 0.6, INK, sd(80 + i)); }
  } else if (hs === 'ponytail') {
    blob(ctx, [[-r * 1.02, 0], [-r * 0.8, -r * 0.8], [0, -r * 1.06], [r * 0.8, -r * 0.8], [r * 1.02, 0], [r * 0.3, -r * 0.6], [-r * 0.6, -r * 0.45]], spec.hair, W * 0.85, sd(36));
  }
  if (opts.soot) { ctx.fillStyle = 'rgba(40,30,25,0.4)'; ctx.beginPath(); ctx.arc(ox - r * 0.45, r * 0.35, r * 0.25, 0, 7); ctx.arc(ox + r * 0.5, -r * 0.15, r * 0.18, 0, 7); ctx.fill(); }
  // eyes + brows
  const ex = r * 0.33, ey = -r * 0.02, eo = Math.max(0.03, emo.eye);
  const ps = look * r * 0.09 * F + (opts.gaze || 0) * r * 0.1 * F;
  for (const s of [-1, 1]) {
    const x = ox + s * ex, rx = r * 0.21, ry = r * 0.27 * Math.min(1.5, eo);
    const winkThis = emo.wink > 0.5 && s === F;
    if (eo < 0.12 || winkThis) stroke(ctx, [[x - rx, ey], [x, ey + (winkThis ? -r * 0.08 : r * 0.04)], [x + rx, ey]], W * 0.8, INK, sd(40 + s));
    else {
      ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.ellipse(x, ey, rx, ry, 0, 0, 7); ctx.fill();
      stroke(ctx, circ(x, ey, 1, 18, rx, ry).concat([[x + rx, ey]]), W * 0.6, INK, sd(42 + s), 0.6);
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + ps, ey + ry * 0.1, Math.min(rx, ry) * 0.55, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + ps - rx * 0.2, ey - ry * 0.15, rx * 0.16, 0, 7); ctx.fill();
      if (eo < 0.8) { const lid = ry * 2 * (1 - eo / 0.8) * 0.75; ctx.fillStyle = skin; ctx.fillRect(x - rx - 2, ey - ry - 2, rx * 2 + 4, lid + 2); stroke(ctx, [[x - rx, ey - ry + lid], [x + rx, ey - ry + lid]], W * 0.7, INK, sd(44 + s)); }
    }
    const by = ey - r * 0.42 - emo.browY * PPM - (eo > 1.2 ? r * 0.08 : 0);
    // angry: inner ends low; sad: inner ends high; smirk lifts one brow
    const ang = -s * (emo.brow + (emo.smirk && s === -F ? -14 * emo.smirk : 0)) * D2R, bl = r * 0.24;
    stroke(ctx, [[x - Math.cos(ang) * bl, by - Math.sin(ang) * bl], [x + Math.cos(ang) * bl, by + Math.sin(ang) * bl]], W * 0.85, INK, sd(46 + s));
  }
  if (spec.glasses) {
    ctx.lineWidth = W * 0.5; ctx.strokeStyle = INK;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(ox + s * ex, ey, r * 0.27, r * 0.25, 0, 0, 7); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(ox - ex + r * 0.27, ey); ctx.lineTo(ox + ex - r * 0.27, ey); ctx.stroke();
  }
  // mouth (lip-sync via opts.talk)
  const my = r * 0.5, mw = r * 0.34, open = Math.max(emo.open, (opts.talk || 0) * 0.9), curve = emo.curve, sm = emo.smirk * F;
  if (open > 0.12) {
    const h = r * 0.32 * open, wv = mw * (emo.open > 0.8 ? 0.6 : 0.85), pts = [];
    for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; pts.push([ox + Math.cos(a) * wv, my + Math.sin(a) * h + (Math.sin(a) < 0 ? -curve * r * 0.08 : 0)]); }
    blob(ctx, pts, '#5a1e1a', W * 0.75, sd(50));
    if (open > 0.4) { ctx.fillStyle = '#d46a5c'; ctx.beginPath(); ctx.ellipse(ox, my + h * 0.55, wv * 0.55, h * 0.35, 0, 0, 7); ctx.fill(); }
  } else {
    stroke(ctx, sub([[ox - mw, my - curve * r * 0.12 - sm * r * 0.1], [ox + sm * r * 0.05, my + curve * r * 0.16], [ox + mw, my - curve * r * 0.12 + sm * r * 0.1]], 4), W * 0.85, INK, sd(51));
    if (spec.lipstick) stroke(ctx, sub([[ox - mw * 0.7, my - curve * r * 0.1], [ox, my + curve * r * 0.12], [ox + mw * 0.7, my - curve * r * 0.1]], 4), W * 0.9, spec.lipstick, sd(52), 0.5);
  }
  if (spec.stubble) { ctx.fillStyle = INK; const rr = rng(7); for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.arc(ox + (rr() - 0.5) * r, my + r * 0.2 + rr() * r * 0.25, W * 0.18, 0, 7); ctx.fill(); } }
  if (spec.blush) { ctx.fillStyle = 'rgba(230,110,110,0.35)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(ox + s * r * 0.55, r * 0.28, r * 0.15, r * 0.08, 0, 0, 7); ctx.fill(); } }
  if (opts.tear) { ctx.fillStyle = '#7fc4e8'; ctx.strokeStyle = INK; ctx.lineWidth = 3; const ty = ey + r * 0.3 + opts.tear * r * 0.6; ctx.beginPath(); ctx.ellipse(ox + ex * F * -1, ty, r * 0.07, r * 0.11, 0, 0, 7); ctx.fill(); ctx.stroke(); }
  if (opts.cap) {
    blob(ctx, [[-r * 1.3, -r * 0.95], [0, -r * 1.3], [r * 1.3, -r * 0.95], [0, -r * 0.62]], '#26222a', W * 0.7, sd(53));
    blob(ctx, [[-r * 0.6, -r * 0.82], [r * 0.6, -r * 0.82], [r * 0.55, -r * 0.55], [-r * 0.55, -r * 0.55]], '#26222a', W * 0.6, sd(54));
    stroke(ctx, [[0, -r * 0.95], [r * 0.9 * F, -r * 0.7], [r * 0.95 * F, -r * 0.3]], W * 0.45, '#e2b23a', sd(55));
  }
  ctx.restore();
}
