import { type FC, type ReactNode, useId } from "react";
import { random } from "remotion";
import { H, W } from "../engine/World";
import { mix, wave } from "../engine/time";

export const useSvgId = () => `i${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

export const Glow: FC<{ x: number; y: number; r: number; color: string; opacity?: number }> = ({
  x, y, r, color, opacity = 1,
}) => {
  const id = useSvgId();
  if (opacity <= 0 || r <= 0) return null;
  return (
    <>
      <radialGradient id={id}>
        <stop offset="0" stopColor={color} stopOpacity={0.85} />
        <stop offset="0.35" stopColor={color} stopOpacity={0.34} />
        <stop offset="1" stopColor={color} stopOpacity={0} />
      </radialGradient>
      <circle cx={x} cy={y} r={r} fill={`url(#${id})`} opacity={opacity} />
    </>
  );
};

export const Sky: FC<{ top: string; bottom: string; t: number; stars?: number; seed?: string }> = ({
  top, bottom, t, stars = 90, seed = "sky",
}) => {
  const id = useSvgId();
  return (
    <>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={top} />
        <stop offset="1" stopColor={bottom} />
      </linearGradient>
      <rect x={-600} y={-1000} width={W + 1200} height={H + 1400} fill={`url(#${id})`} />
      {Array.from({ length: stars }, (_, i) => {
        const r = 1.4 + random(`${seed}r${i}`) * 2.6;
        const twinkle = 0.6 + 0.4 * wave(t, 1.6 + random(`${seed}p${i}`) * 2.5, random(`${seed}o${i}`));
        return (
          <circle
            key={i}
            cx={random(`${seed}x${i}`) * (W + 400) - 200}
            cy={random(`${seed}y${i}`) * 1500 - 850}
            r={r}
            fill="#fff3d0"
            opacity={twinkle * 0.85}
          />
        );
      })}
    </>
  );
};

export const Moon: FC<{ x: number; y: number; r?: number }> = ({ x, y, r = 82 }) => (
  <g>
    <Glow x={x} y={y} r={r * 4} color="#f7e9bf" opacity={0.5} />
    <circle cx={x} cy={y} r={r} fill="#f9efcf" />
    <g fill="#e6d7ac">
      <circle cx={x - r * 0.32} cy={y - r * 0.2} r={r * 0.2} />
      <circle cx={x + r * 0.3} cy={y + r * 0.26} r={r * 0.26} />
      <circle cx={x + r * 0.32} cy={y - r * 0.42} r={r * 0.11} />
      <circle cx={x - r * 0.24} cy={y + r * 0.46} r={r * 0.12} />
    </g>
  </g>
);

/** Rolling hill line, solid down to the bottom of the world. */
export const Hill: FC<{
  y: number; amp: number; period: number; phase?: number; fill: string; from?: number; to?: number;
}> = ({ y, amp, period, phase = 0, fill, from = -700, to = W + 700 }) => {
  let d = `M${from} ${H + 700}`;
  for (let x = from; x <= to; x += 40) d += `L${x} ${hillY({ y, amp, period, phase }, x)}`;
  return <path d={`${d}L${to} ${H + 700}Z`} fill={fill} />;
};

export const hillY = (h: { y: number; amp: number; period: number; phase?: number }, x: number) =>
  h.y + h.amp * (0.75 * wave(x, h.period, h.phase) + 0.25 * wave(x, h.period * 0.41, (h.phase ?? 0) + 0.3));

export const Snowground: FC<{ y: number; top?: string; bottom?: string; amp?: number; phase?: number }> = ({
  y, top = "#e4eefb", bottom = "#bfd3ee", amp = 14, phase = 0,
}) => {
  const id = useSvgId();
  return (
    <>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1={y} x2="0" y2={y + 300}>
        <stop offset="0" stopColor={top} />
        <stop offset="1" stopColor={bottom} />
      </linearGradient>
      <Hill y={y} amp={amp} period={1500} phase={phase} fill={`url(#${id})`} />
    </>
  );
};

export const Fir: FC<{ x: number; y: number; h: number; color: string; snow?: string }> = ({
  x, y, h, color, snow,
}) => {
  const tier = (top: number, bottom: number, w: number) =>
    `M0 ${-top * h}C${w * 0.25 * h} ${-(top * 0.6 + bottom * 0.4) * h} ${w * 0.7 * h} ${-(bottom + 0.04) * h} ${w * h} ${-bottom * h}Q0 ${-(bottom - 0.07) * h} ${-w * h} ${-bottom * h}C${-w * 0.7 * h} ${-(bottom + 0.04) * h} ${-w * 0.25 * h} ${-(top * 0.6 + bottom * 0.4) * h} 0 ${-top * h}Z`;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-0.035 * h} y={-0.14 * h} width={0.07 * h} height={0.16 * h} fill="#2b2338" />
      <path d={tier(0.62, 0.1, 0.3)} fill={color} />
      <path d={tier(0.82, 0.34, 0.235)} fill={color} />
      <path d={tier(1, 0.58, 0.165)} fill={color} />
      {snow && <path d={tier(1, 0.82, 0.07)} fill={snow} />}
    </g>
  );
};

export const House: FC<{
  x: number; y: number; w: number; h: number; wall: string; roof: string; lit?: number; t: number; smoke?: boolean;
}> = ({ x, y, w, h, wall, roof, lit = 0, t, smoke = true }) => {
  const glass = mix("#24406b", "#ffc857", lit);
  const win = (wx: number, wy: number, s: number) => (
    <g key={`${wx}${wy}`} transform={`translate(${wx} ${wy})`}>
      {lit > 0 && <Glow x={0} y={0} r={s * 2.4} color="#ffb545" opacity={lit * 0.7} />}
      <rect x={-s / 2} y={-s * 0.6} width={s} height={s * 1.2} rx={5} fill={glass} />
      <path d={`M0 ${-s * 0.6}V${s * 0.6}M${-s / 2} 0H${s / 2}`} stroke={roof} strokeWidth={5} />
      <rect x={-s * 0.62} y={s * 0.58} width={s * 1.24} height={9} rx={4.5} fill="#edf4fd" />
    </g>
  );
  const rh = w * 0.62;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={w * 0.2} y={-h - rh * 0.86} width={w * 0.13} height={rh * 0.6} fill={roof} />
      <rect x={w * 0.18} y={-h - rh * 0.9} width={w * 0.17} height={13} rx={6} fill="#edf4fd" />
      {smoke &&
        [0, 1, 2, 3].map((i) => {
          const p = (t / 5 + i / 4) % 1;
          return (
            <circle
              key={i}
              cx={w * 0.265 + 26 * p + 10 * wave(t, 4, i / 4)}
              cy={-h - rh * 0.95 - p * 130}
              r={9 + p * 22}
              fill="#c9d8ef"
              opacity={0.32 * Math.sin(p * Math.PI)}
            />
          );
        })}
      <rect x={-w / 2} y={-h} width={w} height={h + 30} fill={wall} />
      <rect x={-w / 2} y={-h} width={w} height={26} fill="#0b1a36" opacity={0.22} />
      <path d={`M0 ${-h - rh}L${w * 0.64} ${-h + 14}H${-w * 0.64}Z`} fill={roof} />
      <path
        d={`M0 ${-h - rh - 14}L${w * 0.68} ${-h + 12}Q${w * 0.6} ${-h + 34} ${w * 0.5} ${-h + 6}Q${w * 0.38} ${-h - rh * 0.02} ${w * 0.3} ${-h - rh * 0.34}Q${w * 0.14} ${-h - rh * 0.5} 0 ${-h - rh * 0.62}Q${-w * 0.16} ${-h - rh * 0.4} ${-w * 0.27} ${-h - rh * 0.36}Q${-w * 0.36} ${-h - rh * 0.02} ${-w * 0.5} ${-h + 8}Q${-w * 0.6} ${-h + 36} ${-w * 0.68} ${-h + 12}Z`}
        fill="#edf4fd"
      />
      {win(-w * 0.24, -h * 0.5, w * 0.2)}
      {win(w * 0.24, -h * 0.5, w * 0.2)}
    </g>
  );
};

/** Town clock. `toMidnight` is the number of seconds left until twelve. */
export const ClockTower: FC<{ x: number; y: number; toMidnight: number; lit?: number }> = ({
  x, y, toMidnight, lit = 0,
}) => {
  const minute = -(toMidnight / 3600) * 360;
  const hour = minute / 12;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-72} y={-430} width={144} height={460} fill="#4b5f94" />
      <rect x={8} y={-430} width={64} height={460} fill="#3e5185" />
      <path d="M0 -640L96 -424H-96Z" fill="#2c3a68" />
      <path d="M0 -652L58 -512Q34 -496 22 -528Q4 -500 -14 -530Q-36 -500 -58 -512Z" fill="#edf4fd" />
      <rect x={-90} y={-434} width={180} height={18} rx={9} fill="#edf4fd" />
      <Glow x={0} y={-340} r={150} color="#ffd98a" opacity={0.45 + 0.4 * lit} />
      <circle cx={0} cy={-340} r={56} fill="#2c3a68" />
      <circle cx={0} cy={-340} r={48} fill="#fff1cb" />
      {Array.from({ length: 12 }, (_, i) => (
        <rect
          key={i} x={-2} y={-384} width={4} height={i % 3 ? 7 : 12} rx={2} fill="#2c3a68"
          transform={`rotate(${i * 30} 0 -340)`}
        />
      ))}
      <rect x={-4} y={-366} width={8} height={30} rx={4} fill="#2c3a68" transform={`rotate(${hour} 0 -340)`} />
      <rect x={-3} y={-380} width={6} height={44} rx={3} fill="#d9432f" transform={`rotate(${minute} 0 -340)`} />
      <circle cx={0} cy={-340} r={6} fill="#2c3a68" />
      <path d="M-26 30V-60A26 26 0 0 1 26 -60V30Z" fill="#2c3a68" />
      <rect x={-13} y={-230} width={26} height={52} rx={13} fill={mix("#24406b", "#ffc857", lit)} />
    </g>
  );
};

/** Falling snow fixed to the lens. Bigger flakes are nearer and faster. */
export const Snowfall: FC<{ t: number; count?: number; wind?: number; seed?: string; children?: ReactNode }> = ({
  t, count = 130, wind = 20, seed = "snow",
}) => (
  <>
    {Array.from({ length: count }, (_, i) => {
      const near = random(`${seed}n${i}`) ** 2;
      const speed = 55 + near * 130;
      const span = H + 60;
      const y = ((random(`${seed}y${i}`) * span + t * speed) % span) - 30;
      const drift = random(`${seed}x${i}`) * (W + 200) + t * wind * (0.6 + near) + 24 * wave(t, 3 + near * 3, i * 0.37);
      const x = (((drift % (W + 200)) + W + 200) % (W + 200)) - 100;
      return <circle key={i} cx={x} cy={y} r={2.2 + near * 7} fill="#fff" opacity={0.45 + 0.4 * (1 - near)} />;
    })}
  </>
);

export type Burst = { at: number; x: number; y: number; r: number; color: string };

export const Fireworks: FC<{ t: number; bursts: Burst[] }> = ({ t, bursts }) => (
  <>
    {bursts.map((b, n) => {
      const rise = 0.5;
      const age = t - b.at;
      if (age < -rise || age > 1.9) return null;
      if (age < 0) {
        const p = 1 + age / rise;
        const y = b.y + 460 * (1 - p) ** 2;
        return <path key={n} d={`M${b.x} ${y}v${60 * (1 - p) + 8}`} stroke={b.color} strokeWidth={6} strokeLinecap="round" />;
      }
      const spread = 1 - Math.exp(-3.4 * age);
      const tail = 1 - Math.exp(-3.4 * Math.max(0, age - 0.16));
      const fall = 70 * age * age;
      const fade = Math.max(0, 1 - (age / 1.9) ** 2);
      return (
        <g key={n} opacity={fade}>
          <Glow x={b.x} y={b.y} r={b.r * 1.5} color={b.color} opacity={0.6 * Math.exp(-3 * age)} />
          {Array.from({ length: 34 }, (_, i) => {
            const ring = i % 2 ? 1 : 0.58;
            const a = (i / 34) * Math.PI * 2 + n;
            const reach = b.r * ring * (0.88 + 0.24 * random(`fw${n}-${i}`));
            const at = (s: number, f: number) =>
              `${b.x + Math.cos(a) * reach * s} ${b.y + Math.sin(a) * reach * s + f}`;
            return (
              <path
                key={i}
                d={`M${at(tail, fall * 0.7)}L${at(spread, fall)}`}
                stroke={i % 2 ? b.color : "#fff4cf"}
                strokeWidth={7 * fade + 2}
                strokeLinecap="round"
              />
            );
          })}
        </g>
      );
    })}
  </>
);
