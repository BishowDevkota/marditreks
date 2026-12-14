import { DISTANCE, DURATION, EASE_OUT_CSS, STAGGER, hiddenTransform, type RevealFrom } from "./presets";

/**
 * Plays the scroll reveals (Reveal, Stagger) of the whole site.
 *
 * The server never renders anything hidden. Content that arrives in the HTML
 * is painted as-is, so it is visible without JavaScript, counts toward LCP the
 * moment it paints, and reads normally to crawlers. Only once the page is
 * interactive does an element that sits *below* the viewport get tucked away
 * ("armed") so it can animate in when scrolled to. Anything already on screen
 * is left exactly as the server painted it.
 *
 * Elements created by a client-side navigation were never in any HTML, so they
 * simply start hidden and animate in — which is what gives each new page its
 * entrance.
 *
 * Hiding is a paused Web Animation held on its first frame: React's DOM is not
 * touched, print and the PDF export can override it with `!important`
 * (globals.css), and once played it leaves nothing behind.
 */

/** What starts a reveal: a lone one, or a whole group. ("manual": a chart that plays its own, see useReveal.) */
const TRIGGERS = '[data-reveal]:not([data-reveal-item]):not([data-reveal="manual"]), [data-stagger]';
/** Starts a little inside the viewport so the movement is seen, not missed. */
const ROOT_MARGIN = "0px 0px -40px 0px";
/**
 * For this long after start, new elements are treated like server HTML: a
 * Suspense boundary that bails out to client rendering swaps its
 * server-rendered fallback for a client render in this window, and those
 * elements were on screen a moment ago.
 */
const BOOT_MS = 1500;

function seconds(el: Element, name: string, fallback: number): number {
  const value = el.getAttribute(name);
  return value === null ? fallback : Number(value) || 0;
}

/** Holds `el` on the first frame of its entrance until played. */
function park(el: Element, delay: number, reduced: boolean): Animation {
  const from = (el.getAttribute("data-reveal") || "bottom") as RevealFrom;
  const transform = reduced ? undefined : hiddenTransform(from, seconds(el, "data-reveal-distance", DISTANCE));
  const animation = el.animate(
    transform
      ? [{ opacity: 0, transform }, { opacity: 1, transform: "none" }]
      : [{ opacity: 0 }, { opacity: 1 }],
    {
      duration: seconds(el, "data-reveal-duration", DURATION.base) * 1000,
      delay: delay * 1000,
      easing: EASE_OUT_CSS,
      fill: "backwards",
    }
  );
  animation.pause();
  return animation;
}

/** Starts watching the page. Returns a stop. */
export function startReveals(): () => void {
  if (!("IntersectionObserver" in window) || !("animate" in Element.prototype)) return () => undefined;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const parked = new WeakMap<Element, Animation[]>();
  const known = new WeakSet<Element>();
  const bootUntil = performance.now() + BOOT_MS;

  function arm(trigger: Element) {
    if (!trigger.hasAttribute("data-stagger")) {
      parked.set(trigger, [park(trigger, seconds(trigger, "data-reveal-delay", 0), reduced.matches)]);
    } else {
      const gap = seconds(trigger, "data-stagger", STAGGER);
      const start = seconds(trigger, "data-stagger-delay", 0);
      const items = [...trigger.querySelectorAll("[data-reveal-item]")].filter(
        (item) => item.closest("[data-stagger]") === trigger
      );
      parked.set(trigger, items.map((item, i) => park(item, start + i * gap, reduced.matches)));
    }
    inView.observe(trigger);
  }

  /** Plays what has come into view. */
  const inView = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        inView.unobserve(target);
        parked.get(target)?.forEach((animation) => animation.play());
        parked.delete(target);
      }
    },
    { rootMargin: ROOT_MARGIN }
  );

  /**
   * Hides what is about to come into view, a screen ahead: a long page's worth
   * of elements is never all set up at once. Whatever is on screen already
   * (the page opened on it, or jumped straight to it) stays as it is.
   */
  const nearView = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting, boundingClientRect, rootBounds } of entries) {
        if (!isIntersecting) continue;
        nearView.unobserve(target);
        // The viewport's height from the observer itself (its root reaches a
        // screen further down): window.innerHeight would lay the page out.
        const viewport = rootBounds ? rootBounds.height / 2 : window.innerHeight;
        if (boundingClientRect.top >= viewport) arm(target);
      }
    },
    { rootMargin: "0px 0px 100% 0px" }
  );

  document.querySelectorAll(TRIGGERS).forEach((trigger) => {
    known.add(trigger);
    nearView.observe(trigger);
  });

  // Runs before the new elements are painted, so none of them flashes first.
  const mutations = new MutationObserver((records) => {
    const added: Element[] = [];
    for (const { addedNodes } of records) {
      for (const node of addedNodes) {
        if (!(node instanceof Element)) continue;
        const triggers = node.firstElementChild ? [...node.querySelectorAll(TRIGGERS)] : [];
        if (node.matches(TRIGGERS)) triggers.push(node);
        for (const trigger of triggers) {
          if (known.has(trigger)) continue;
          known.add(trigger);
          added.push(trigger);
        }
      }
    }
    if (added.length === 0) return;
    if (performance.now() < bootUntil) {
      added.forEach((trigger) => nearView.observe(trigger));
      return;
    }
    // All measured before any is hidden, so the page is laid out once.
    const onScreen = added.map((trigger) => trigger.getBoundingClientRect().top < window.innerHeight);
    added.forEach((trigger, i) => (onScreen[i] ? arm(trigger) : nearView.observe(trigger)));
  });
  mutations.observe(document.body, { childList: true, subtree: true });

  return () => {
    inView.disconnect();
    nearView.disconnect();
    mutations.disconnect();
  };
}
