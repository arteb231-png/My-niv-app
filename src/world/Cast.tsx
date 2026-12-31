import type { FC } from "react";
import { lerp, mix, wave } from "../engine/time";
import { Glow } from "./Scenery";

const COAL = "#1b2440";
const SCARF = "#e4452f";
const SCARF_DARK = "#b92f24";

const ScarfTail: FC<{ x: number; y: number; angle: number; length?: number }> = ({
  x, y, angle, length = 92,
}) => (
  <g transform={`translate(${x} ${y}) rotate(${angle})`}>
    <path d={`M-17 0Q-22 ${length * 0.5} -19 ${length}H19Q22 ${length * 0.5} 17 0Z`} fill={SCARF} />
    <path d={`M-20 ${length * 0.62}h40v14h-40Z`} fill="#fff1dc" />
    <path
      d={`M-15 ${length}v12M-5 ${length}v14M5 ${length}v14M15 ${length}v12`}
      stroke={SCARF_DARK} strokeWidth={5} strokeLinecap="round"
    />
  </g>
);

export type Mood = "calm" | "awe" | "sad" | "happy";

export const Snowman: FC<{
  x: number;
  y: number;
  s?: number;
  t: number;
  /** Where the eyes point, -1..1 on each axis. */
  look?: [number, number];
  mood?: Mood;
  scarf?: boolean;
  /** Arm angles in degrees above horizontal. */
  arms?: [left: number, right: number];
  /** Height off the ground. */
  hop?: number;
  squash?: number;
  lean?: number;
  eyes?: number;
  /** Warm light falling from the right, 0..1. */
  warm?: number;
}> = ({
  x, y, s = 1, t, look = [0, 0], mood = "calm", scarf = true, arms = [-18, -18],
  hop = 0, squash = 0, lean = 0, eyes = 1, warm = 0,
}) => {
  const [lx, ly] = look;
  const breathe = 0.008 * wave(t, 2.6);
  const white = mix("#f6faff", "#fff3d6", warm);
  const shade = mix("#c3d5ef", "#d9c9d8", warm);
  const side = lx < -0.1 ? -1 : 1;
  const wide = mood === "awe" ? 1.25 : 1;

  const arm = (dir: 1 | -1, angle: number) => (
    <g transform={`translate(${dir * 92} -158) scale(${dir} 1) rotate(${-angle})`}>
      <path d="M0 0Q50 -7 104 0M74 -2L98 -28M80 -1L104 26" stroke="#5a3b36" strokeWidth={10} strokeLinecap="round" fill="none" />
    </g>
  );

  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={0} cy={4} rx={lerp(122, 80, Math.min(1, hop / 160))} ry={18} fill="#8fa9d2" opacity={0.6} />
      <g transform={`translate(0 ${-hop}) rotate(${lean}) scale(${1 + squash - breathe} ${1 - squash + breathe})`}>
        {arm(-1, arms[0])}
        {arm(1, arms[1])}
        <path d="M-84 -14C-150 -70 -128 -222 0 -222C128 -222 150 -70 84 -14Q0 16 -84 -14Z" fill={shade} />
        <path d="M-70 -26C-134 -72 -118 -216 6 -218C104 -214 122 -92 70 -36Q0 -4 -70 -26Z" fill={white} />
        <circle cx={lx * 10} cy={-138} r={9} fill={COAL} />
        <circle cx={lx * 10} cy={-92} r={9} fill={COAL} />

        <g transform={`rotate(${lx * 5} 0 -200)`}>
          <circle cx={0} cy={-272} r={86} fill={shade} />
          <circle cx={6} cy={-277} r={79} fill={white} />

          {/* Enamel bucket */}
          <g transform="translate(-14 -340) rotate(-11)">
            <path d="M-54 8L-42 -78H42L54 8Z" fill="#2f8f8a" />
            <path d="M8 8L6 -78H42L54 8Z" fill="#24736f" />
            <ellipse cx={0} cy={-78} rx={42} ry={9} fill="#3fa8a1" />
            <rect x={-62} y={0} width={124} height={16} rx={8} fill="#1d5b5a" />
            <circle cx={-26} cy={-34} r={7} fill="#fff1dc" />
            <circle cx={-2} cy={-46} r={7} fill="#fff1dc" />
            <circle cx={22} cy={-32} r={7} fill="#fff1dc" />
          </g>

          <g transform={`translate(${lx * 20} ${ly * 14})`}>
            {[-31, 31].map((ex) => (
              <g key={ex} transform={`translate(${ex} -290) scale(${wide} ${wide * eyes})`}>
                {mood === "happy" ? (
                  <path d="M-13 5Q0 -14 13 5" stroke={COAL} strokeWidth={8} strokeLinecap="round" fill="none" transform={`scale(1 ${1 / Math.max(eyes, 0.6)})`} />
                ) : (
                  <>
                    <ellipse rx={10} ry={13} fill={COAL} />
                    <circle cx={3} cy={-5} r={3.6} fill="#fff" />
                  </>
                )}
              </g>
            ))}
            {mood === "sad" && (
              <path d="M-46 -318L-22 -326M46 -318L22 -326" stroke={COAL} strokeWidth={6} strokeLinecap="round" />
            )}
            <circle cx={-52} cy={-258} r={13} fill="#ffa9a0" opacity={0.55} />
            <circle cx={52} cy={-258} r={13} fill="#ffa9a0" opacity={0.55} />
            {mood === "awe" && <ellipse cx={side * 2} cy={-228} rx={10} ry={12} fill={COAL} />}
            {mood === "calm" && <path d="M-18 -233Q0 -221 18 -233" stroke={COAL} strokeWidth={6} strokeLinecap="round" fill="none" />}
            {mood === "sad" && <path d="M-15 -226Q0 -237 15 -226" stroke={COAL} strokeWidth={6} strokeLinecap="round" fill="none" />}
            {mood === "happy" && <path d="M-26 -240Q0 -200 26 -240Q0 -232 -26 -240Z" fill={COAL} stroke={COAL} strokeWidth={6} strokeLinejoin="round" />}
            <path
              d={`M${-side * 9} -276Q${side * 34} -276 ${side * 72} -252Q${side * 30} -246 ${-side * 6} -250Q${-side * 18} -264 ${-side * 9} -276Z`}
              fill="#ff8a3c"
            />
            <path d={`M${side * 20} -273l${-side * 3} 9M${side * 38} -264l${-side * 2} 7`} stroke="#d9641f" strokeWidth={4} strokeLinecap="round" />
          </g>
        </g>

        {scarf && (
          <>
            <ScarfTail x={-46} y={-186} angle={10 + 7 * wave(t, 1.7) - squash * 60 + hop * 0.12} />
            <path d="M-78 -216Q0 -172 78 -216L82 -188Q0 -140 -82 -188Z" fill={SCARF} stroke={SCARF} strokeWidth={10} strokeLinejoin="round" />
            <path d="M-34 -192l-4 28M6 -186v30M44 -194l6 28" stroke="#fff1dc" strokeWidth={9} strokeLinecap="round" />
          </>
        )}
      </g>
    </g>
  );
};

const starPath = (R: number, r: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const q = i % 2 ? r : R;
    return `${i ? "L" : "M"}${Math.cos(a) * q} ${Math.sin(a) * q}`;
  }).join("") + "Z";

export const Star: FC<{
  x: number;
  y: number;
  s?: number;
  t: number;
  /** 0 is frozen and grey, 1 shines. */
  glow?: number;
  scarf?: boolean;
  mood?: "cold" | "happy";
  look?: [number, number];
  rotate?: number;
  eyes?: number;
}> = ({ x, y, s = 1, t, glow = 1, scarf = false, mood = "happy", look = [0, 0], rotate = 0, eyes = 1 }) => {
  const pulse = 1 + 0.05 * wave(t, 1.33);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <Glow x={0} y={0} r={330 * pulse * (0.4 + 0.6 * glow)} color="#ffc94d" opacity={glow} />
      <g transform={`rotate(${rotate})`}>
        <path
          d={starPath(76, 42)}
          fill={mix("#8f9cc4", "#ffd45c", glow)}
          stroke={mix("#8f9cc4", "#ffd45c", glow)}
          strokeWidth={26}
          strokeLinejoin="round"
        />
        <path d={starPath(60, 34)} fill={mix("#a8b4d8", "#ffe490", glow)} stroke={mix("#a8b4d8", "#ffe490", glow)} strokeWidth={14} strokeLinejoin="round" transform="translate(-4 -5)" />
        {scarf && (
          <>
            <ScarfTail x={34} y={34} angle={-14 + 9 * wave(t, 1.5)} length={62} />
            <path d="M-55 26Q0 56 55 26L58 44Q0 78 -58 44Z" fill={SCARF} stroke={SCARF} strokeWidth={9} strokeLinejoin="round" />
            <path d="M-24 40l-3 20M8 44v20" stroke="#fff1dc" strokeWidth={7} strokeLinecap="round" />
          </>
        )}
        <g transform={`translate(${look[0] * 7} ${look[1] * 5 - 4})`}>
          {[-19, 19].map((ex) => (
            <g key={ex} transform={`translate(${ex} -4) scale(1 ${eyes})`}>
              <ellipse rx={6.5} ry={9} fill="#3a2a44" />
              <circle cx={2} cy={-3} r={2.4} fill="#fff" />
            </g>
          ))}
          <circle cx={-34} cy={10} r={8} fill="#ff8f7a" opacity={0.25 + 0.5 * glow} />
          <circle cx={34} cy={10} r={8} fill="#ff8f7a" opacity={0.25 + 0.5 * glow} />
          {mood === "happy" ? (
            <path d="M-10 9Q0 24 10 9Z" fill="#3a2a44" stroke="#3a2a44" strokeWidth={4} strokeLinejoin="round" />
          ) : (
            <path d="M-11 15q3.7 -7 7.4 0t7.4 0t7.4 0" stroke="#3a2a44" strokeWidth={4} strokeLinecap="round" fill="none" />
          )}
        </g>
      </g>
    </g>
  );
};

/** The scarf on its own, while it travels from one friend to the other. */
export const LooseScarf: FC<{ x: number; y: number; s?: number; rotate?: number; t: number }> = ({
  x, y, s = 1, rotate = 0, t,
}) => (
  <g transform={`translate(${x} ${y}) scale(${s}) rotate(${rotate})`}>
    <ScarfTail x={-52} y={0} angle={28 + 14 * wave(t, 0.6)} />
    <ScarfTail x={52} y={0} angle={-28 - 14 * wave(t, 0.6, 0.2)} length={70} />
    <path d="M-66 -14Q0 30 66 -14L70 14Q0 58 -70 14Z" fill={SCARF} stroke={SCARF} strokeWidth={10} strokeLinejoin="round" />
    <path d="M-28 6l-4 26M8 12v26M42 4l5 26" stroke="#fff1dc" strokeWidth={9} strokeLinecap="round" />
  </g>
);

/** A shooting star with its tail stretching back along the path. */
export const Comet: FC<{ from: [number, number]; to: [number, number]; p: number; s?: number }> = ({
  from, to, p, s = 1,
}) => {
  if (p <= 0 || p >= 1) return null;
  const at = (q: number) => [lerp(from[0], to[0], q), lerp(from[1], to[1], q * q * 0.35 + q * 0.65)];
  const [x, y] = at(p);
  return (
    <g>
      {Array.from({ length: 26 }, (_, i) => {
        const [tx, ty] = at(Math.max(0, p - i * 0.013));
        return <circle key={i} cx={tx} cy={ty} r={s * 15 * (1 - i / 26)} fill={mix("#fff0b8", "#ff9f6b", i / 26)} opacity={0.75 * (1 - i / 26)} />;
      })}
      <Glow x={x} y={y} r={150 * s} color="#ffdf80" />
      <path d={starPath(26 * s, 13 * s)} transform={`translate(${x} ${y}) rotate(${p * 500})`} fill="#fff3c4" stroke="#fff3c4" strokeWidth={8 * s} strokeLinejoin="round" />
    </g>
  );
};
