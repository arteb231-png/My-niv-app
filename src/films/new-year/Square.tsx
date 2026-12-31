import type { FC, ReactNode } from "react";
import { type Cam, Plane, World } from "../../engine/World";
import { mix } from "../../engine/time";
import { ClockTower, Fir, Hill, House, Moon, Sky, Snowfall, Snowground } from "../../world/Scenery";
import { Tree, TREE_TIP } from "../../world/Tree";

export const TREE = { x: 1180, y: 850 };
/** Centre of the star when it sits on the tree. */
export const TOP = { x: TREE.x, y: TREE.y + TREE_TIP - 28 };
/** Where the snowman likes to stand. */
export const SPOT = { x: 740, y: 905 };

/** The village square: the same set for every scene that returns to it. */
export const Square: FC<{
  t: number;
  cam?: Partial<Cam>;
  /** Tree lights, 0..1. */
  lit?: number;
  /** Village windows, 0..1. */
  windows?: number;
  toMidnight: number;
  sky?: ReactNode;
  behindTree?: ReactNode;
  children?: ReactNode;
}> = ({ t, cam, lit = 0, windows = 0.45, toMidnight, sky, behindTree, children }) => (
  <World cam={cam}>
    <Plane depth={0.25}>
      <Sky top="#0c1f45" bottom={mix("#4a6cab", "#8a6fae", lit)} t={t} />
      <Moon x={1610} y={120} />
    </Plane>
    <Plane depth={0.4}>{sky}</Plane>
    <Plane depth={0.6}>
      <Hill y={690} amp={60} period={1300} phase={0.1} fill="#3a5a98" />
      {[60, 190, 300, 860, 960, 1040, 1380, 1480, 1700, 1850].map((x, i) => (
        <Fir key={x} x={x} y={745} h={150 + (i % 3) * 38} color={i % 2 ? "#28487f" : "#2d4f89"} />
      ))}
      <Hill y={745} amp={22} period={1700} phase={0.4} fill="#6d8fc6" />
    </Plane>
    <Plane depth={0.85}>
      <House x={455} y={812} w={215} h={130} wall="#8d6f8e" roof="#4a3a63" lit={windows} t={t} />
      <ClockTower x={215} y={815} toMidnight={toMidnight} lit={windows} />
      <House x={720} y={810} w={200} h={118} wall="#5f7fb0" roof="#33497f" lit={windows} t={t + 2} />
      <House x={1530} y={812} w={225} h={126} wall="#a37a7c" roof="#573d5e" lit={windows} t={t + 3.4} />
      <House x={1800} y={820} w={250} h={146} wall="#5f7fb0" roof="#33497f" lit={windows} t={t + 1} />
    </Plane>
    <Plane>
      <Snowground y={815} phase={0.15} top={mix("#dfeafa", "#fff0dc", lit * 0.7)} />
      {behindTree}
      <Tree x={TREE.x} y={TREE.y} lit={lit} t={t} />
      {children}
    </Plane>
    <Plane depth={0}>
      <Snowfall t={t + 20} />
    </Plane>
  </World>
);
