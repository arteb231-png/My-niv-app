import { createContext, type FC, type ReactNode, useContext } from "react";
import { AbsoluteFill } from "remotion";

export const W = 1920;
export const H = 1080;

export type Cam = { x: number; y: number; zoom: number };

const CamContext = createContext<Cam>({ x: W / 2, y: H / 2, zoom: 1 });

/** A drawn world seen by a camera that looks at (x, y). */
export const World: FC<{ cam?: Partial<Cam>; children: ReactNode }> = ({ cam, children }) => (
  <AbsoluteFill>
    <CamContext.Provider value={{ x: W / 2, y: H / 2, zoom: 1, ...cam }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%">
        {children}
      </svg>
    </CamContext.Provider>
  </AbsoluteFill>
);

/** Parallax plane: depth 0 stays fixed to the lens, 1 moves with the camera. */
export const Plane: FC<{ depth?: number; children: ReactNode }> = ({ depth = 1, children }) => {
  const cam = useContext(CamContext);
  const x = W / 2 + (cam.x - W / 2) * depth;
  const y = H / 2 + (cam.y - H / 2) * depth;
  const zoom = 1 + (cam.zoom - 1) * depth;
  return (
    <g transform={`translate(${W / 2} ${H / 2}) scale(${zoom}) translate(${-x} ${-y})`}>{children}</g>
  );
};
