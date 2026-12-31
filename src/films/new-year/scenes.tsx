import type { FC } from "react";
import { random } from "remotion";
import type { SceneProps } from "../../engine/types";
import { Plane, W, World } from "../../engine/World";
import { blink, hops, lerp, mix, progress, track, wave } from "../../engine/time";
import { Comet, LooseScarf, Snowman, Star } from "../../world/Cast";
import { Lettering } from "../../world/Lettering";
import { type Burst, Fir, Fireworks, Glow, Hill, Moon, Sky, Snowfall, Snowground } from "../../world/Scenery";
import { SPOT, Square, TOP, TREE } from "./Square";

/** One beat of the waltz: 90 bpm, so a three-beat bar lasts exactly two seconds. */
const BEAT = 2 / 3;

/** Night sky with the title, then down to the square and its starless tree. */
export const Opening: FC<SceneProps> = ({ t }) => (
  <Square
    t={t}
    toMidnight={2400}
    cam={{ y: track(t, [[1.9, -420], [3.9, 540, "inOut"]]), zoom: track(t, [[3.4, 1], [6.6, 1.06, "soft"]]) }}
    sky={
      <g opacity={1 - progress(t, 2.2, 3)}>
        <Lettering lines={["Зірка", "для ялинки"]} x={960} y={60} size={190} t={t} at={0.3} />
      </g>
    }
  >
    <Snowman {...SPOT} s={0.62} t={t} look={[0.8, -0.6]} eyes={blink(t)} />
  </Square>
);

/** The snowman wonders where to find a star. One falls past him. */
export const Wonder: FC<SceneProps> = ({ t }) => {
  const fall = progress(t, 2, 3.3, "linear");
  const awe = t > 2.15;
  const jump = track(t, [[2.15, 0], [2.35, 46, "out"], [2.6, 0, "in"]]);
  return (
    <Square
      t={t + 6}
      toMidnight={1500}
      cam={{
        x: track(t, [[0, 900], [4.6, 960, "soft"]]),
        y: 640,
        zoom: track(t, [[0, 1.38], [4.6, 1.46, "soft"]]),
      }}
      sky={<Comet from={[300, 250]} to={[1750, 640]} p={fall} s={1.15} />}
    >
      <Snowman
        {...SPOT}
        s={0.86}
        t={t}
        mood={awe ? "awe" : "calm"}
        look={[
          track(t, [[0, 0.8], [1.5, 0.8], [2.1, -0.8, "out"], [3.2, 1, "soft"]]),
          track(t, [[0, -0.9], [2.2, -0.9], [3.3, -0.2, "soft"]]),
        ]}
        lean={track(t, [[0, 0], [0.8, -4], [1.7, -4], [2.2, 0], [3.5, 5]])}
        arms={[track(t, [[2.1, -22], [2.4, 34, "back"]]), track(t, [[0.4, -22], [0.9, 48, "back"], [1.7, 48], [2.1, -10], [2.4, 34, "back"]])]}
        hop={jump}
        eyes={awe ? 1 : blink(t, 1.9, 1.1)}
      />
    </Square>
  );
};

const Forest: FC<{ scroll: number; y: number; gap: number; h: number; color: string; snow?: string; seed: string }> = ({
  scroll, y, gap, h, color, snow, seed,
}) => {
  const first = Math.floor((scroll - 300) / gap);
  return (
    <>
      {Array.from({ length: Math.ceil((W + 600) / gap) + 1 }, (_, i) => {
        const n = first + i;
        const r = random(`${seed}${n}`);
        return <Fir key={n} x={n * gap - scroll + r * gap * 0.5} y={y + r * 14} h={h * (0.75 + r * 0.5)} color={color} snow={snow} />;
      })}
    </>
  );
};

/** Hopping through the forest towards the glow. Every landing is on the beat. */
export const Journey: FC<SceneProps> = ({ t }) => {
  const speed = 430;
  const scroll = t * speed;
  const { height, squash } = hops(t, BEAT);
  const x = 800;
  const landed = Math.floor(t / BEAT + 0.28);
  return (
    <World>
      <Sky top="#0b1f3f" bottom="#3f7f9c" t={t} seed="forest" />
      <Moon x={420} y={210} r={70} />
      <Glow x={1660} y={600} r={lerp(330, 620, t / 6)} color="#ffcf6b" opacity={0.65 + 0.12 * wave(t, 1.3)} />
      <Hill y={640} amp={46} period={1500} phase={scroll * 0.00006} fill="#2c6483" />
      <Forest scroll={scroll * 0.22} y={715} gap={92} h={250} color="#215470" seed="far" />
      <Hill y={715} amp={16} period={1100} phase={scroll * 0.0002} fill="#5b93ae" />
      <Forest scroll={scroll * 0.5} y={805} gap={215} h={430} color="#174a57" snow="#cfe3f2" seed="mid" />
      <Snowground y={800} amp={10} phase={(scroll / 1500) % 1} />
      {Array.from({ length: 9 }, (_, i) => {
        const n = landed - i;
        const px = x - (scroll - n * BEAT * speed);
        return n > -4 ? <ellipse key={n} cx={px} cy={896} rx={58} ry={11} fill="#a3bce0" opacity={0.8} /> : null;
      })}
      {[0, 1].map((i) => {
        const age = t - (landed - i) * BEAT + 0.1;
        if (age < 0 || age > 0.6) return null;
        return Array.from({ length: 9 }, (_, k) => {
          const dir = (k - 4) / 4;
          const p = age / 0.6;
          return (
            <circle
              key={`${i}${k}`}
              cx={x + dir * (70 + 130 * p) - age * speed}
              cy={890 - 90 * Math.sin(p * Math.PI) * (1 - Math.abs(dir) * 0.5)}
              r={13 * (1 - p)}
              fill="#fff"
            />
          );
        });
      })}
      <Snowman
        x={x} y={900} s={0.92} t={t} look={[1, -0.1]} mood={t > 4 ? "awe" : "calm"}
        hop={height * 120} squash={squash} lean={7 - height * 5}
        arms={[-20 + height * 55, -20 + height * 55]} eyes={blink(t, 2.3, 0.6)} warm={0.35 * (t / 6)}
      />
      <Snowfall t={t} wind={-210} seed="run" />
    </World>
  );
};

/** The frozen star, and the scarf that warms it up. */
export const Gift: FC<SceneProps> = ({ t }) => {
  const arrive = progress(t, 0, 3 * BEAT, "linear");
  const walking = t < 3 * BEAT;
  const { height, squash } = hops(t, BEAT);
  const give = progress(t, 4, 5.1, "inOut");
  const given = t >= 5.1;
  const glow = track(t, [[0, 0.06], [5.1, 0.06], [6, 1, "out"]]);
  const x = lerp(60, 690, arrive);
  const shiver = (1 - glow) * 4 * Math.sin(t * 58) * (0.5 + 0.5 * wave(t, 0.9));
  const float = progress(t, 5.7, 7, "back");
  const star = { x: 1130 + shiver, y: 800 - 130 * float + 10 * float * wave(t, 2) };
  const joy = t > 5.9 ? hops(t - 5.9, BEAT) : { height: 0, squash: 0 };
  return (
    <World
      cam={{
        x: track(t, [[0, 960], [3, 960], [5, 940, "soft"]]),
        y: track(t, [[1.4, 540], [4.6, 640, "soft"]]),
        zoom: track(t, [[1.4, 1], [4.6, 1.3, "soft"], [8.6, 1.36, "soft"]]),
      }}
    >
      <Plane depth={0.3}>
        <Sky top={mix("#1a1c46", "#3a2558", glow)} bottom={mix("#56599a", "#c0708a", glow)} t={t} seed="glade" />
      </Plane>
      <Plane depth={0.6}>
        <Hill y={650} amp={50} period={1400} phase={0.55} fill={mix("#43488a", "#6d4a86", glow)} />
        {[-60, 70, 180, 300, 430, 1330, 1450, 1560, 1690, 1820, 1960].map((fx, i) => (
          <Fir key={fx} x={fx} y={770} h={330 + (i % 3) * 90} color={mix(i % 2 ? "#2d3270" : "#343a7c", i % 2 ? "#4d3168" : "#573873", glow)} />
        ))}
      </Plane>
      <Plane>
        <Snowground
          y={800} amp={12} phase={0.6}
          top={mix("#d5dcf5", "#fff0d2", glow)} bottom={mix("#b3bfe6", "#eccbd0", glow)}
        />
        {[0, 1, 2].map((i) => {
          const fx = lerp(60, 690, i / 3);
          return arrive * 3 >= i + 0.3 && <ellipse key={i} cx={fx} cy={892} rx={58} ry={11} fill="#97a5d4" opacity={0.7} />;
        })}
        <ellipse cx={1130} cy={868} rx={170} ry={30} fill={mix("#9aa8d8", "#e9b98f", glow)} opacity={0.7} />
        <Star
          {...star} t={t} s={1.12} glow={glow} scarf={given} mood={glow > 0.4 ? "happy" : "cold"}
          rotate={track(t, [[5.6, -14], [6.4, 0, "back"]])} look={[-0.9, -0.3]} eyes={blink(t, 2.2, 0.4)}
        />
        <path
          d="M930 902C960 830 1030 846 1076 858Q1130 880 1186 852C1240 826 1310 838 1340 902Q1130 940 930 902Z"
          fill={mix("#e3e8fa", "#fff5df", glow)}
        />
        <Snowman
          x={x} y={895} t={t} s={0.98} scarf={t < 4}
          mood={walking ? "calm" : glow > 0.4 ? "happy" : "sad"}
          look={[0.9, walking ? 0.1 : track(t, [[5.7, 0.7], [7, 0.1]])]}
          hop={walking ? height * 95 : joy.height * 46}
          squash={walking ? squash : joy.squash * 0.7}
          lean={track(t, [[2, 0], [2.6, 7], [5.2, 7], [5.9, 0]])}
          arms={[
            track(t, [[3.4, -22], [3.9, 52, "out"], [4.4, -8], [5.8, -8], [6.1, 48, "back"]]),
            track(t, [[3.4, -22], [3.9, 58, "out"], [4.8, 8], [5.8, 8], [6.1, 48, "back"]]),
          ]}
          eyes={blink(t, 2.9, 0.2)} warm={glow}
        />
        {t >= 4 && !given && (
          <LooseScarf
            x={lerp(x + 20, 1130, give)} y={lerp(700, 836, give) - 210 * Math.sin(give * Math.PI)}
            s={lerp(1, 0.84, give)} rotate={give * 360} t={t}
          />
        )}
        {t > 5.1 && t < 6.6 &&
          Array.from({ length: 16 }, (_, i) => {
            const p = (t - 5.1) / 1.5;
            const a = (i / 16) * Math.PI * 2;
            const reach = 110 + 240 * (1 - (1 - p) ** 3);
            return <circle key={i} cx={star.x + Math.cos(a) * reach} cy={star.y + Math.sin(a) * reach} r={(i % 2 ? 9 : 5) * (1 - p)} fill="#fff0b0" />;
          })}
      </Plane>
      <Plane depth={0}>
        <Snowfall t={t} wind={12} seed="glade" count={100} />
      </Plane>
    </World>
  );
};

/** The star circles the tree up to its tip while the last seconds run out. */
export const Midnight: FC<SceneProps> = ({ t, duration }) => {
  const climb = progress(t, 1.5, 3.7, "inOut");
  const turn = climb * Math.PI * 4;
  const start = { x: 930, y: 720 };
  const width = 250 * Math.sin(climb * Math.PI) ** 0.7;
  const star = {
    x: lerp(start.x, TOP.x, climb) - Math.sin(turn) * width,
    y: lerp(start.y + 10 * wave(t, 2) * (1 - climb), TOP.y, climb),
  };
  const behind = climb > 0 && climb < 1 && Math.cos(turn) < 0;
  const starNode = (
    <Star {...star} t={t} s={lerp(0.74, 0.68, climb)} glow={0.85} scarf look={[-0.7, climb > 0.9 ? 0.7 : 0]} eyes={blink(t, 2.4)} />
  );
  const count = Math.floor((t - 4) / BEAT);
  const beat = (t - 4) % BEAT;
  return (
    <Square
      t={t + 24}
      toMidnight={track(t, [[0, 300], [duration, 0, "linear"]])}
      windows={0.6}
      behindTree={behind && starNode}
      cam={{
        x: track(t, [[1.5, 960], [3.7, 860, "inOut"]]),
        y: track(t, [[1.5, 590], [3.7, 410, "inOut"]]),
        zoom: track(t, [[0, 1.12], [1.5, 1.16, "soft"], [3.7, 1.24, "inOut"], [6, 1.32, "linear"]]),
      }}
    >
      {!behind && starNode}
      <Snowman
        {...SPOT} s={0.66} t={t} scarf={false} mood={t > 3.8 ? "awe" : "happy"}
        look={[0.9, track(t, [[1.5, -0.1], [3.7, -1]])]} arms={[track(t, [[1.4, -18], [1.9, 40, "back"]]), track(t, [[1.4, -18], [1.9, 40, "back"]])]}
        eyes={blink(t, 2.8)}
      />
      {t >= 4 && count < 3 && (
        <Lettering key={count} lines={[String(3 - count)]} x={700} y={470} size={360} t={beat} at={-0.12} />
      )}
    </Square>
  );
};

const BURSTS: Burst[] = [
  { at: 0.1, x: 330, y: 190, r: 210, color: "#ff6b4a" },
  { at: 0.67, x: 1560, y: 210, r: 230, color: "#7fe0d0" },
  { at: 1.33, x: 760, y: 130, r: 200, color: "#ffd45c" },
  { at: 2, x: 1720, y: 330, r: 180, color: "#ff9fc0" },
  { at: 2.67, x: 210, y: 330, r: 190, color: "#7fe0d0" },
  { at: 3.33, x: 1500, y: 170, r: 220, color: "#ffd45c" },
  { at: 4, x: 1760, y: 200, r: 210, color: "#ff6b4a" },
  { at: 4.67, x: 1450, y: 330, r: 170, color: "#ff9fc0" },
];

/** Midnight: the lights run down the tree and the whole village wakes. */
export const Celebration: FC<SceneProps> = ({ t }) => {
  const lit = progress(t, 0, 1.35, "out");
  const windows = track(t, [[0.2, 0.6], [1.2, 1, "out"]]);
  const joy = hops(t, BEAT);
  const joy2 = hops(t + BEAT / 2, BEAT);
  return (
    <>
      <Square
        t={t + 30}
        toMidnight={0}
        lit={lit}
        windows={windows}
        cam={{ zoom: track(t, [[0, 1.16], [1.4, 1, "out"], [6, 1.03, "soft"]]), y: track(t, [[0, 490], [1.4, 540, "out"]]) }}
        sky={<Fireworks t={t} bursts={BURSTS} />}
        behindTree={<Glow x={TREE.x} y={TREE.y - 300} r={620} color="#ffb84d" opacity={0.5 * lit} />}
      >
        <Star {...TOP} t={t} s={0.68} glow={1} scarf look={[-0.5, 0.6]} eyes={blink(t, 2.4)} />
        <Snowman x={455} y={900} s={0.42} t={t + 1} scarf={false} mood="happy" look={[0.8, -0.6]} hop={joy2.height * 70} squash={joy2.squash} arms={[45, 45]} warm={lit * 0.5} />
        <Snowman x={1500} y={905} s={0.48} t={t + 2} scarf={false} mood="happy" look={[-0.8, -0.6]} hop={joy2.height * 64} squash={joy2.squash} arms={[45, 45]} warm={lit * 0.5} />
        <Snowman {...SPOT} s={0.66} t={t} scarf={false} mood="happy" look={[0.8, -0.7]} hop={joy.height * 80} squash={joy.squash} arms={[52, 52]} warm={lit * 0.7} />
      </Square>
      <World>
        <Lettering lines={["З Новим", "2027 роком!"]} x={655} y={200} size={124} t={t} at={2.67} />
        <rect width={W} height={1080} fill="#fff6d8" opacity={0.75 * (1 - progress(t, 0, 0.45, "out"))} />
      </World>
    </>
  );
};
