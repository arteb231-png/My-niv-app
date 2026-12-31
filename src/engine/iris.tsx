import type { TransitionPresentation, TransitionPresentationComponentProps } from "@remotion/transitions";
import type { FC } from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";

type IrisProps = { x: number; y: number };

const Iris: FC<TransitionPresentationComponentProps<IrisProps>> = ({
  children,
  presentationDirection,
  presentationProgress,
  passedProps: { x, y },
}) => {
  const { width, height } = useVideoConfig();
  const cx = x * width;
  const cy = y * height;
  const reach = Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy));
  if (presentationDirection === "exiting") return <AbsoluteFill>{children}</AbsoluteFill>;
  const r = reach * presentationProgress;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: `circle(${r}px at ${cx}px ${cy}px)` }}>{children}</AbsoluteFill>
      {presentationProgress > 0 && presentationProgress < 1 && (
        <svg width={width} height={height} style={{ position: "absolute" }}>
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="#f4f8ff" strokeWidth={16} />
        </svg>
      )}
    </AbsoluteFill>
  );
};

/** The next scene opens as a circle growing from a point (0..1 of the frame). */
export const iris = (x: number, y: number): TransitionPresentation<IrisProps> => ({
  component: Iris,
  props: { x, y },
});
