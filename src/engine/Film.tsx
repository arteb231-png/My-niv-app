import { Audio } from "@remotion/media";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import type { FC } from "react";
import { AbsoluteFill, Easing, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { films } from "../films";
import { Captions } from "./Captions";
import { useFont } from "./font";
import { iris } from "./iris";
import type { FilmScript, SceneScript } from "./types";

const frames = (seconds: number, fps: number) => Math.round(seconds * fps);

/** Frame at which each scene cuts in, plus the end of the film. */
const cutsOf = (film: FilmScript, fps: number) => {
  const cuts = [0];
  let time = 0;
  for (const scene of film.scenes) cuts.push(frames((time += scene.duration), fps));
  return cuts;
};

export const filmFrames = (film: FilmScript, fps: number) => cutsOf(film, fps)[film.scenes.length];

const enterFrames = (scene: SceneScript | undefined, fps: number) =>
  !scene?.enter || scene.enter.type === "cut" ? 0 : frames(scene.enter.seconds ?? 0.6, fps);

const Scene: FC<{ scene: SceneScript }> = ({ scene }) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const { component: Component, duration, captions = [] } = scene;
  return (
    <AbsoluteFill>
      <Component t={t} duration={duration} />
      <Captions t={t} captions={captions} />
    </AbsoluteFill>
  );
};

const sound = (name: string) => staticFile(`audio/${name}.mp3`);

export const Film: FC<{ filmId: string }> = ({ filmId }) => {
  useFont();
  const { fps } = useVideoConfig();
  const film = films.find((f) => f.id === filmId);
  if (!film) throw new Error(`No film with id "${filmId}" in src/films/index.ts`);
  const cuts = cutsOf(film, fps);

  return (
    <AbsoluteFill style={{ background: "#0b1d3a" }}>
      <TransitionSeries>
        {film.scenes.flatMap((scene, i) => {
          // A scene keeps playing under the next one's entrance, so cuts stay exactly
          // where the script puts them, whatever the transition length.
          const length = cuts[i + 1] - cuts[i] + enterFrames(film.scenes[i + 1], fps);
          const enter = i === 0 ? 0 : enterFrames(scene, fps);
          const [x, y] = scene.enter?.origin ?? [0.5, 0.5];
          return [
            enter > 0 && (
              <TransitionSeries.Transition
                key={`${scene.id}-enter`}
                presentation={(scene.enter?.type === "iris" ? iris(x, y) : fade()) as ReturnType<typeof fade>}
                timing={linearTiming({ durationInFrames: enter, easing: Easing.inOut(Easing.cubic) })}
              />
            ),
            <TransitionSeries.Sequence key={scene.id} name={scene.id} durationInFrames={length}>
              <Scene scene={scene} />
            </TransitionSeries.Sequence>,
          ];
        })}
      </TransitionSeries>

      {film.music && <Audio src={sound(film.music.sound)} volume={film.music.volume ?? 1} />}
      {film.scenes.flatMap((scene, i) =>
        (scene.cues ?? []).map((cue) => (
          <Sequence
            key={`${scene.id}-${cue.sound}-${cue.at}`}
            name={`♪ ${cue.sound}`}
            from={cuts[i] + frames(cue.at, fps)}
            layout="none"
          >
            <Audio src={sound(cue.sound)} volume={cue.volume ?? 1} />
          </Sequence>
        )),
      )}
    </AbsoluteFill>
  );
};
