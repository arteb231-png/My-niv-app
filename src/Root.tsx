import { Composition } from "remotion";
import { Film, filmFrames } from "./engine/Film";
import { films } from "./films";

const FPS = 30;

export const Root = () => (
  <>
    {films.map((film) => (
      <Composition
        key={film.id}
        id={film.id}
        component={Film}
        defaultProps={{ filmId: film.id }}
        durationInFrames={filmFrames(film, FPS)}
        fps={FPS}
        width={1920}
        height={1080}
      />
    ))}
  </>
);
