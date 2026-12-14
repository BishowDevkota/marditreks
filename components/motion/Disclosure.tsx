"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { EASE_OUT_CSS } from "./presets";

/**
 * A native <details> whose content slides open and closed.
 *
 * Every panel stays in the HTML (for search engines, and so it still opens
 * without JavaScript); once hydrated the toggle is taken over so the height
 * can animate. The `open` attribute is only removed after the closing
 * animation, since <details> hides its content the instant it goes.
 *
 * Open state is mirrored to `data-state="open" | "closed"`, so the summary can
 * style itself with `group-data-[state=open]:` from a server component, or
 * take `summary` as a function of the open state from a client one.
 */
export function Disclosure({
  defaultOpen = false,
  summary,
  summaryClassName,
  className,
  style,
  children,
}: {
  defaultOpen?: boolean;
  summary: React.ReactNode | ((open: boolean) => React.ReactNode);
  summaryClassName?: string;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  const [expanded, setExpanded] = useState(defaultOpen);
  const [openAttr, setOpenAttr] = useState(defaultOpen);
  const panelRef = useRef<HTMLDivElement | null>(null);
  /** The panel's height as the toggle was clicked: where the slide starts, even mid-slide. */
  const fromHeight = useRef<number | null>(null);

  // Layout effect: the collapsed size must be set before the newly opened
  // <details> is painted, or the full panel flashes for a frame.
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel?.animate || fromHeight.current === null) {
      if (fromHeight.current !== null && !expanded) setOpenAttr(false);
      return;
    }
    const natural = panel.scrollHeight;
    const from = fromHeight.current;
    const to = expanded ? natural : 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const animation = panel.animate(
      [
        { height: `${from}px`, opacity: natural ? Math.min(1, from / natural) : 0 },
        { height: `${to}px`, opacity: expanded ? 1 : 0 },
      ],
      // Held on its last frame until the attribute is gone, so it cannot flash open again.
      { duration: reduced ? 0 : expanded ? 350 : 250, easing: EASE_OUT_CSS, fill: expanded ? "none" : "forwards" }
    );
    animation.onfinish = () => {
      if (expanded) return;
      flushSync(() => setOpenAttr(false));
      animation.cancel();
    };
    return () => {
      animation.onfinish = null;
      animation.cancel();
    };
  }, [expanded]);

  return (
    <details className={className} style={style} open={openAttr} data-state={expanded ? "open" : "closed"}>
      <summary
        onClick={(e) => {
          e.preventDefault();
          fromHeight.current = openAttr ? (panelRef.current?.getBoundingClientRect().height ?? 0) : 0;
          if (!expanded) setOpenAttr(true);
          setExpanded(!expanded);
        }}
        className={summaryClassName}
      >
        {typeof summary === "function" ? summary(expanded) : summary}
      </summary>
      <div ref={panelRef} style={{ overflow: "hidden" }}>
        {children}
      </div>
    </details>
  );
}
