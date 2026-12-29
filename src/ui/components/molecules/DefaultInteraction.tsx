"use client";

import { useSpring, useTransform, motion } from "motion/react";
import type { MotionValue } from "motion/react";

interface ThemeInteractionProps {
  x: MotionValue<number>;
  y: MotionValue<number>;
}

const SPOTLIGHT_SIZE = 220;

// 커서/터치 지점을 은은하게 따라다니는 spotlight glow.
const DefaultInteraction = ({ x, y }: ThemeInteractionProps) => {
  const springX = useSpring(x, { stiffness: 260, damping: 32 });
  const springY = useSpring(y, { stiffness: 260, damping: 32 });
  const glowX = useTransform(springX, (v) => v - SPOTLIGHT_SIZE / 2);
  const glowY = useTransform(springY, (v) => v - SPOTLIGHT_SIZE / 2);

  return (
    <motion.div
      aria-hidden
      className="absolute top-0 left-0 rounded-full blur-2xl"
      style={{
        x: glowX,
        y: glowY,
        width: SPOTLIGHT_SIZE,
        height: SPOTLIGHT_SIZE,
        background:
          "radial-gradient(circle, var(--accent) 0%, transparent 70%)",
        opacity: 0.5,
      }}
    />
  );
};

export { DefaultInteraction, type ThemeInteractionProps };
