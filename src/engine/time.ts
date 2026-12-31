import { Easing, interpolate, interpolateColors } from "remotion";

export const ease = {
  linear: (x: number) => x,
  in: Easing.in(Easing.cubic),
  out: Easing.out(Easing.cubic),
  inOut: Easing.inOut(Easing.cubic),
  soft: Easing.inOut(Easing.sin),
  back: Easing.out(Easing.back(1.7)),
  bounce: Easing.bounce,
};

export type Ease = keyof typeof ease;

/** [time in seconds, value, easing used to arrive at this value] */
export type Key = [at: number, value: number, by?: Ease];

/** Value of a keyframed property at time t. Holds before the first and after the last key. */
export const track = (t: number, keys: Key[]): number => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [at, value, by = "inOut"] = keys[i];
    if (t < at) {
      const [prevAt, prev] = keys[i - 1];
      return prev + (value - prev) * ease[by]((t - prevAt) / (at - prevAt));
    }
  }
  return keys[keys.length - 1][1];
};

/** 0 → 1 between two moments. */
export const progress = (t: number, from: number, to: number, by: Ease = "inOut") =>
  track(t, [[from, 0], [to, 1, by]]);

export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

export const mix = (a: string, b: string, p: number) =>
  interpolateColors(Math.min(1, Math.max(0, p)), [0, 1], [a, b]);

/** Smooth oscillation, -1..1. */
export const wave = (t: number, period: number, phase = 0) =>
  Math.sin((t / period + phase) * Math.PI * 2);

/** Repeated hops: height 0..1 and squash around each landing. */
export const hops = (t: number, period: number) => {
  const p = (((t % period) + period) % period) / period;
  const air = 0.72;
  if (p < air) {
    const x = p / air;
    return { height: 4 * x * (1 - x), squash: -0.06 * Math.sin(x * Math.PI) };
  }
  return { height: 0, squash: 0.16 * Math.sin(((p - air) / (1 - air)) * Math.PI) };
};

/** A blink every few seconds: 1 is open, 0 is closed. */
export const blink = (t: number, every = 2.7, offset = 0) => {
  const p = (((t + offset) % every) + every) % every;
  return interpolate(p, [0, 0.07, 0.15], [1, 0.05, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
};
