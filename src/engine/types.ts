import type { FC } from "react";

export type SceneProps = {
  /** Seconds since this scene's cut. */
  t: number;
  /** Length of the scene in seconds, cut to cut. */
  duration: number;
};

export type Caption = {
  at: number;
  to: number;
  text: string;
  /** "ink" reads on snow, "light" reads on the night sky. */
  tone?: "ink" | "light";
};

export type Cue = {
  /** Seconds since the scene's cut. */
  at: number;
  /** File name in public/audio, without the extension. */
  sound: string;
  volume?: number;
};

export type SceneScript = {
  id: string;
  component: FC<SceneProps>;
  duration: number;
  /** How this scene arrives over the previous one. */
  enter?: { type: "cut" | "fade" | "iris"; seconds?: number; origin?: [number, number] };
  captions?: Caption[];
  cues?: Cue[];
};

export type FilmScript = {
  id: string;
  music?: { sound: string; volume?: number };
  scenes: SceneScript[];
};
