import type { FC } from "react";
import { AbsoluteFill } from "remotion";
import { FONT } from "./font";
import { progress } from "./time";
import type { Caption } from "./types";

const TONE = { ink: "#14294a", light: "#fff6df" };

/** Storybook captions: words settle in one after another at the foot of the page. */
export const Captions: FC<{ t: number; captions: Caption[] }> = ({ t, captions }) => (
  <AbsoluteFill>
    {captions
      .filter((c) => t >= c.at && t < c.to)
      .map((c) => {
        const out = progress(t, c.to - 0.3, c.to, "in");
        return (
          <div
            key={c.at}
            style={{
              position: "absolute",
              left: 160,
              right: 160,
              bottom: 52,
              textAlign: "center",
              fontFamily: FONT,
              fontWeight: 600,
              fontSize: 52,
              lineHeight: 1.25,
              color: TONE[c.tone ?? "ink"],
              opacity: 1 - out,
              textWrap: "balance",
            }}
          >
            {c.text.split(" ").map((word, i) => {
              const p = progress(t, c.at + i * 0.09, c.at + i * 0.09 + 0.4, "out");
              return (
                <span key={i}>
                  <span
                    style={{
                      display: "inline-block",
                      opacity: p,
                      transform: `translateY(${(1 - p) * 18}px)`,
                    }}
                  >
                    {word}
                  </span>{" "}
                </span>
              );
            })}
          </div>
        );
      })}
  </AbsoluteFill>
);
