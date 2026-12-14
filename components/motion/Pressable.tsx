import Link from "next/link";
import type { ComponentProps, CSSProperties } from "react";

interface PressFeel {
  /** Px the element rises on hover. 0 turns the lift off. */
  lift?: number;
  /** Scale while pressed. */
  press?: number;
}

/** The feel itself is CSS: `.pressable` in globals.css. */
function feel(lift: number, press: number, className?: string, style?: CSSProperties) {
  return {
    className: className ? `pressable ${className}` : "pressable",
    style: { "--lift": `${-lift}px`, "--press": press, ...style } as CSSProperties,
  };
}

/**
 * A `next/link` that lifts on hover and gives under the finger. The feel drives
 * the element's transform and its transition, so its own classes should style
 * colours and shadows only.
 */
export function MotionLink({ lift = 2, press = 0.97, className, style, ...props }: ComponentProps<typeof Link> & PressFeel) {
  return <Link {...feel(lift, press, className, style)} {...props} />;
}

/** Plain anchor (external links, `tel:`, `mailto:`) with the same feel. */
export function MotionAnchor({ lift = 2, press = 0.97, className, style, ...props }: ComponentProps<"a"> & PressFeel) {
  return <a {...feel(lift, press, className, style)} {...props} />;
}

/** Button with the same feel. Disabled buttons stay still. */
export function MotionButton({ lift = 0, press = 0.96, className, style, ...props }: ComponentProps<"button"> & PressFeel) {
  return <button {...feel(lift, press, className, style)} {...props} />;
}
