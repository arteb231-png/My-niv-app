import type { FC } from "react";
import { mix, wave } from "../engine/time";
import { Glow } from "./Scenery";

/** Tip of the tree in its own coordinates; the star sits here. */
export const TREE_TIP = -640;

const TIERS = [
  { top: -640, bottom: -470, w: 100 },
  { top: -560, bottom: -350, w: 152 },
  { top: -450, bottom: -230, w: 204 },
  { top: -335, bottom: -105, w: 256 },
];
const BULBS = ["#ffd45c", "#ff6b4a", "#7fe0d0", "#ff9fc0"];

const tierPath = ({ top, bottom, w }: (typeof TIERS)[number], half = false) => {
  const n = 5;
  const step = (2 * w) / n;
  const mid = top * 0.42 + bottom * 0.58;
  let d = half ? "" : `M0 ${top}C${-w * 0.2} ${mid} ${-w * 0.62} ${bottom - 24} ${-w} ${bottom}`;
  if (half) d = `M0 ${top}L0 ${bottom + 34}`;
  for (let i = half ? n / 2 : 0; i < n; i++) {
    const x0 = -w + Math.floor(i) * step;
    const sag = 34 * (1 - Math.abs((x0 + step / 2) / w) * 0.5);
    d += `Q${x0 + step / 2} ${bottom + sag} ${x0 + step} ${bottom + (i >= n - 1 ? 0 : sag * 0.45)}`;
  }
  return `${d}C${w * 0.62} ${bottom - 24} ${w * 0.2} ${mid} 0 ${top}Z`;
};

/** The town tree. `lit` runs 0..1 and the lights wake from the tip downwards. */
export const Tree: FC<{ x: number; y: number; s?: number; lit?: number; t: number }> = ({
  x, y, s = 1, lit = 0, t,
}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={6} rx={250} ry={26} fill="#8fa9d2" opacity={0.55} />
    <rect x={-27} y={-120} width={54} height={126} fill="#5a3b36" />
    <rect x={4} y={-120} width={23} height={126} fill="#46302f" />
    {[...TIERS].reverse().map((tier, r) => {
      const base = ["#1c6158", "#20695d", "#267363", "#2c7d69"][r];
      const n = 4 + (3 - r);
      return (
        <g key={tier.top}>
          <path d={tierPath(tier)} fill={mix(base, "#2f9070", lit * 0.6)} />
          <path d={tierPath(tier, true)} fill="#0c3240" opacity={0.26} />
          <path
            d={`M${-tier.w} ${tier.bottom}q${tier.w * 0.12} -4 ${tier.w * 0.24} -26q${tier.w * 0.05} 22 ${tier.w * 0.16} 12q-${tier.w * 0.1} 30 -${tier.w * 0.4} 14Z`}
            fill="#edf4fd"
          />
          <path
            d={`M${tier.w} ${tier.bottom}q${-tier.w * 0.12} -4 ${-tier.w * 0.24} -26q${-tier.w * 0.05} 22 ${-tier.w * 0.16} 12q${tier.w * 0.1} 30 ${tier.w * 0.4} 14Z`}
            fill="#d3e1f4"
          />
          {Array.from({ length: n }, (_, i) => {
            const u = (i + 0.5) / n;
            const bw = tier.w * 0.66;
            const bx = -bw + 2 * bw * u;
            const by = tier.bottom - 34 + 26 * Math.sin(u * Math.PI);
            const depth = (by - TREE_TIP) / -TREE_TIP;
            const on = Math.min(1, Math.max(0, (lit * 1.25 - depth) * 6));
            const color = BULBS[(i + r) % BULBS.length];
            const twinkle = 0.75 + 0.25 * wave(t, 1.33, (i * 0.37 + r * 0.21) % 1);
            return (
              <g key={i}>
                <Glow x={bx} y={by} r={62} color={color} opacity={on * twinkle} />
                <circle cx={bx} cy={by} r={13} fill={mix("#3f6f80", color, on)} />
                <circle cx={bx - 4} cy={by - 4} r={4} fill="#fff" opacity={0.25 + 0.6 * on} />
              </g>
            );
          })}
        </g>
      );
    })}
  </g>
);
