import type { FC } from "react";
import { FONT } from "../engine/font";
import { track } from "../engine/time";
import { useSvgId } from "./Scenery";

/** Display text drawn in the world, one word dropping in after another. */
export const Lettering: FC<{
  lines: string[]; x: number; y: number; size: number; t: number; at: number; color?: string; outline?: string;
}> = ({ lines, x, y, size, t, at, color = "#fff3cf", outline = "#10244a" }) => {
  const id = useSvgId();
  return (
    <g fontFamily={FONT} fontWeight={800} fontSize={size} textAnchor="middle">
      {lines.map((line, i) => {
        const start = at + i * 0.33;
        const pop = track(t, [[start, 0.6], [start + 0.55, 1, "back"]]);
        const show = track(t, [[start, 0], [start + 0.2, 1, "out"]]);
        return (
          <g key={`${id}${line}`} opacity={show} transform={`translate(${x} ${y + i * size * 1.02}) scale(${pop})`}>
            <text stroke={outline} strokeWidth={size * 0.16} strokeLinejoin="round" fill={outline} y={size * 0.05}>
              {line}
            </text>
            <text fill={color}>{line}</text>
          </g>
        );
      })}
    </g>
  );
};
