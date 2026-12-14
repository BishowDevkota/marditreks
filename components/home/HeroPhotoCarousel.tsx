"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";

const subscribeNoop = () => () => undefined;

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function subscribeVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

type SlideState = "active" | "leaving" | "idle";

/**
 * The home hero's photos, each crossfading in over the one before. Fills its
 * positioned parent; its controls sit at the bottom centre, above the hero's copy.
 *
 * The first photo is in the server HTML at full opacity, as the page's LCP.
 * Each of the others joins the page only once it is next in line, so the
 * photos load one at a time and never compete with the first screen.
 *
 * The bar filling the current dot is the timer: when it fills, the next photo
 * shows. Pausing the bar (the pause button, or pointing at or tabbing into the
 * controls) pauses the carousel where it is. With reduced motion asked for,
 * it starts paused and switches photos without the fade or the zoom.
 */
export function HeroPhotoCarousel({
  slides,
  interval,
  label = "Hero photos",
}: {
  /** The photos, each filling its positioned parent; the first is shown first. */
  slides: React.ReactNode[];
  /** Seconds each photo shows. */
  interval: number;
  label?: string;
}) {
  const count = slides.length;
  const [active, setActive] = useState(0);
  // The photo fading out under the active one. Null until the first change,
  // so the first photo is painted at full opacity from the first frame.
  const [leaving, setLeaving] = useState<number | null>(null);
  // Photos in the page. Starts with the first; a photo, once added, stays.
  const [added, setAdded] = useState<ReadonlySet<number>>(() => new Set([0]));
  // Null until someone presses pause or play: until then, play unless reduced motion is asked for.
  const [pausedByUser, setPausedByUser] = useState<boolean | null>(null);
  // Pointer over the controls, or keyboard focus in them.
  const [held, setHeld] = useState(false);

  const hydrated = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false
  );
  const pageHidden = useSyncExternalStore(subscribeVisibility, () => document.hidden, () => false);

  const paused = pausedByUser ?? reducedMotion;
  const running = hydrated && !paused && !held && !pageHidden;

  function addSlides(...indexes: number[]) {
    setAdded((prev) => (indexes.every((i) => prev.has(i)) ? prev : new Set([...prev, ...indexes])));
  }

  function show(next: number) {
    const target = (next + count) % count;
    if (target === active) return;
    // The one after is fetched now, so it is ready by the time it is due.
    addSlides(target, (target + 1) % count);
    setLeaving(active);
    setActive(target);
  }

  // The second photo, once the page has finished loading and is idle.
  useEffect(() => {
    let idle: number | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const queue = () => {
      const add = () => setAdded((prev) => (prev.has(1) ? prev : new Set([...prev, 1])));
      if ("requestIdleCallback" in window) idle = window.requestIdleCallback(add, { timeout: 3000 });
      else timer = setTimeout(add, 500);
    };
    if (document.readyState === "complete") queue();
    else window.addEventListener("load", queue, { once: true });
    return () => {
      window.removeEventListener("load", queue);
      if (idle !== undefined) window.cancelIdleCallback(idle);
      if (timer !== undefined) clearTimeout(timer);
    };
  }, []);

  return (
    <>
      {/* A stacking context of its own (z-0), so the slides' order stays under the hero's overlay. */}
      <div className="absolute inset-0 z-0">
        {slides.map((slide, i) => {
          const state: SlideState = i === active ? "active" : i === leaving ? "leaving" : "idle";
          if (state === "idle" && !added.has(i)) return null;
          return (
            <div
              key={i}
              data-state={state}
              aria-hidden={state === "active" ? undefined : true}
              className={`absolute inset-0 ${
                state === "active"
                  ? `z-[2] ${leaving !== null ? "hero-slide-in" : ""}`
                  : state === "leaving"
                    ? "z-[1]"
                    : "invisible z-0"
              }`}
            >
              {/* The same settle the hero's still photo has, replayed as each photo arrives. */}
              <div className={`absolute inset-0 ${state === "idle" ? "" : "ken-burns-out"}`}>{slide}</div>
            </div>
          );
        })}
      </div>

      {/* Controls — bottom centre of the hero, level with the floating
          WhatsApp button in the corner (components/layout/FloatingButtons.tsx:
          44px, 16px up, 24px from sm). GreenCompassHero pads its copy clear of
          them where the copy sits at the foot. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[18px] z-30 sm:bottom-[26px]">
        <div className="flex justify-center px-5">
          <div
            role="group"
            aria-label={label}
            className="arrives pointer-events-auto flex animate-[rise-in_0.6s_cubic-bezier(0.22,1,0.36,1)_1s_backwards] items-center gap-0.5 rounded-full bg-black/30 p-1 text-white ring-1 ring-white/15 backdrop-blur-md"
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") setHeld(true);
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === "mouse") setHeld(false);
            }}
            // Keyboard focus only: a click leaves focus on the button it pressed.
            onFocus={(e) => {
              if (e.target.matches(":focus-visible")) setHeld(true);
            }}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHeld(false);
            }}
          >
            <button
              type="button"
              onClick={() => show(active - 1)}
              aria-label="Previous photo"
              className="grid h-8 w-8 place-items-center rounded-full text-white/85 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden />
            </button>

            <div className="flex items-center">
              {slides.map((_, i) => {
                const current = i === active;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => show(i)}
                    aria-label={`Show photo ${i + 1} of ${count}`}
                    aria-current={current ? "true" : undefined}
                    className="group grid h-8 place-items-center rounded-full px-[3px] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white"
                  >
                    <span
                      className={`relative block h-1.5 overflow-hidden rounded-full transition-[width,background-color] duration-300 ${
                        current ? "w-7 bg-white/35" : "w-1.5 bg-white/55 group-hover:bg-white/90"
                      }`}
                    >
                      {current && hydrated && (
                        <span
                          key={active}
                          className="absolute inset-0 origin-left rounded-full bg-white"
                          style={{
                            animation: `hero-progress ${interval}s linear both`,
                            animationPlayState: running ? "running" : "paused",
                          }}
                          onAnimationEnd={(e) => {
                            if (e.target === e.currentTarget) show(active + 1);
                          }}
                        />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => show(active + 1)}
              aria-label="Next photo"
              className="grid h-8 w-8 place-items-center rounded-full text-white/85 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white"
            >
              <ChevronRight className="h-4 w-4" aria-hidden />
            </button>

            <span className="mx-0.5 h-4 w-px bg-white/20" aria-hidden />

            <button
              type="button"
              onClick={() => setPausedByUser(!paused)}
              aria-label={paused ? "Play photo slideshow" : "Pause photo slideshow"}
              className="grid h-8 w-8 place-items-center rounded-full text-white/85 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white"
            >
              {paused ? <Play className="h-3.5 w-3.5" aria-hidden /> : <Pause className="h-3.5 w-3.5" aria-hidden />}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
