'use client';

import { MotionConfig } from 'framer-motion';

/**
 * Makes every Framer Motion animation on the site follow the visitor's
 * "reduce motion" system setting: movement (slides, parallax, tilt, the logo
 * ticker) is skipped, while fades still run.
 */
export default function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
