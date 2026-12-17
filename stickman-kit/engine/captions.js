// Burned-in captions from captions.json: {"audio": "...", "words": [[word, t0, t1], ...]} (current word highlighted)
export function makeCaptions(cap, fps = 30) {
  const words = cap.words || [], chunks = []; let cur = [];
  words.forEach((w, i) => {
    cur.push(w); const len = cur.map(x => x[0]).join(' ').length, gap = words[i + 1] ? words[i + 1][1] - w[2] : 9;
    if (/[.,…»!?]$/.test(w[0]) || len > 16 || cur.length >= 3 || gap > 0.35) { chunks.push(cur); cur = []; }
  });
  if (cur.length) chunks.push(cur);
  return (ctx, f, W, H) => {
    const t = f / fps; let ci = -1;
    chunks.forEach((c, i) => { const next = chunks[i + 1] ? chunks[i + 1][0][1] : 99; if (t >= c[0][1] - 0.05 && t < Math.min(next, c[c.length - 1][2] + 0.9)) ci = i; });
    if (ci < 0) return;
    const c = chunks[ci], parts = c.map(w => w[0].toUpperCase());
    ctx.font = 'bold 76px "DejaVu Sans"'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const sp = 22, ws = parts.map(p => ctx.measureText(p).width), lines = [[]]; let lw = 0;
    parts.forEach((p, i) => { if (lw + ws[i] > W - 140 && lines.at(-1).length) { lines.push([]); lw = 0; } lines.at(-1).push(i); lw += ws[i] + sp; });
    const y0 = H * (cap.y || 0.8) - (lines.length - 1) * 48, pop = Math.min(1, (t - c[0][1] + 0.05) / 0.12);
    lines.forEach((ln, li) => {
      let x = (W - (ln.reduce((a, i) => a + ws[i], 0) + sp * (ln.length - 1))) / 2; const y = y0 + li * 96;
      for (const i of ln) {
        ctx.save(); ctx.translate(x + ws[i] / 2, y); ctx.scale(0.85 + 0.15 * pop, 0.85 + 0.15 * pop);
        ctx.lineWidth = 16; ctx.strokeStyle = '#1c1510'; ctx.strokeText(parts[i], -ws[i] / 2, 0);
        ctx.fillStyle = t >= c[i][1] - 0.03 ? '#ffd23f' : '#fffaf0'; ctx.fillText(parts[i], -ws[i] / 2, 0);
        ctx.restore(); x += ws[i] + sp;
      }
    });
  };
}
