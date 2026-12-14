"use client";

import { useEffect } from "react";
import { LazyMotion, MotionConfig } from "framer-motion";
import { whenQuiet } from "@/lib/when-quiet";
import { startReveals } from "./reveals";
import { closeBootWindow } from "./useReveal";

/** The first sign of someone using the page: a pointer moving over it, a touch, a key, a scroll. */
const FIRST_TOUCH = ["pointerdown", "pointerover", "keydown", "focusin", "touchstart", "wheel", "scroll"] as const;
/** Without any of those, the engine is fetched this long after the page has settled anyway. */
const UNPROMPTED_MS = 5000;

/**
 * Framer Motion's engine: what it animates is menus, dialogs, dropdowns and
 * the like, all of which wait on someone using the page — nothing on screen
 * at load depends on it. So it is fetched at the first sign of someone, or a
 * few seconds after the page has settled, and stays out of the page load.
 * Until then `m` components are plain elements.
 */
function loadFeatures() {
  return new Promise<void>((resolve) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const go = () => {
      cancel();
      clearTimeout(timer);
      FIRST_TOUCH.forEach((type) => window.removeEventListener(type, go, true));
      resolve();
    };
    const cancel = whenQuiet(() => {
      timer = setTimeout(go, UNPROMPTED_MS);
    });
    FIRST_TOUCH.forEach((type) => window.addEventListener(type, go, { capture: true, passive: true }));
  }).then(() => import("./features").then((mod) => mod.default));
}

/**
 * Site-wide motion setup: starts the scroll reveals (reveals.ts) and sets
 * Framer Motion up for menus, dialogs and the like.
 *
 * `LazyMotion` + the `m` components ship the animation engine once instead of
 * bundling it into every `motion.*` element; `strict` turns an accidental
 * `motion.*` import into an error so the saving can't quietly regress.
 *
 * `reducedMotion="user"` honours the visitor's OS setting — movement is
 * dropped, opacity changes are kept.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => startReveals(), []);
  // Runs once the shell has hydrated; see closeBootWindow.
  useEffect(() => closeBootWindow(1500), []);

  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
