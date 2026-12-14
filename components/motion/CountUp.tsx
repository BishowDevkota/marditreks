"use client";

import { useEffect, useRef } from "react";

/** How long the count takes. */
const COUNT_MS = 1400;

/**
 * "2,500+" → prefix "", number 2500, suffix "+". Null when there is no number,
 * or more than one: counting "3–9" up would show "0–9", "1–9", … on the way.
 */
function parse(value: string) {
  const match = value.match(/^(\D*?)(\d[\d,]*(?:\.\d+)?)([\s\S]*)$/);
  if (!match) return null;
  const [, prefix, digits, suffix] = match;
  if (/\d/.test(suffix)) return null;
  const target = Number(digits.replace(/,/g, ""));
  if (!Number.isFinite(target)) return null;
  return {
    prefix,
    suffix,
    target,
    decimals: digits.includes(".") ? digits.split(".")[1].length : 0,
    grouped: digits.includes(","),
  };
}

/**
 * Counts a stat up from zero the first time it is scrolled into view, keeping
 * whatever surrounds the number ("$", "+", "★"). The real value is what gets
 * rendered — on the server and for anyone who prefers reduced motion — and the
 * count only ever touches the text while it runs.
 */
export function CountUp({ value, className }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    const parsed = parse(value);
    if (!el || !parsed || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / COUNT_MS);
        // Fast out of the gate, settling onto the number.
        const count = parsed.target * (1 - (1 - t) ** 4);
        el.textContent =
          t === 1
            ? value
            : parsed.prefix +
              count.toLocaleString("en-US", {
                minimumFractionDigits: parsed.decimals,
                maximumFractionDigits: parsed.decimals,
                useGrouping: parsed.grouped,
              }) +
              parsed.suffix;
        if (t < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      el.textContent = value;
    };
  }, [value]);

  return (
    <span ref={ref} className={className}>
      {value}
    </span>
  );
}
