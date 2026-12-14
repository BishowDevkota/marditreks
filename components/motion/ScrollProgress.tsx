"use client";

import { useEffect, useRef } from "react";

/**
 * Reading-progress bar pinned to the top edge, for long pages (articles, trek
 * itineraries). Sits just above the sticky header (z-50) and below the mobile
 * drawer and modals.
 */
export function ScrollProgress() {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const { scrollHeight, clientHeight } = document.documentElement;
      const room = scrollHeight - clientHeight;
      const progress = room > 0 ? Math.min(1, Math.max(0, window.scrollY / room)) : 0;
      if (ref.current) ref.current.style.transform = `scaleX(${progress})`;
    };
    const queue = () => {
      frame ||= requestAnimationFrame(update);
    };
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue, { passive: true });
    queue();
    return () => {
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[51] h-[3px] origin-left bg-primary transition-transform duration-150 ease-out"
      style={{ transform: "scaleX(0)" }}
    />
  );
}
