import { DISTANCE, DURATION, STAGGER, type RevealFrom } from "./presets";

/** Tags a reveal can render as, so wrappers never change the document outline. */
export type MotionTag =
  | "div" | "main" | "section" | "article" | "aside" | "header" | "footer" | "nav"
  | "ul" | "ol" | "li" | "span" | "p" | "h1" | "h2" | "h3" | "h4"
  | "figure" | "blockquote" | "form" | "dl" | "label";

type PassthroughProps = React.HTMLAttributes<HTMLElement>;

/**
 * Scroll reveals are plain elements carrying data attributes, rendered on the
 * server like any other HTML: nothing to hydrate, however many a page has.
 * The one RevealController (reveals.ts) in the layout plays them.
 */
function revealAttributes(from: RevealFrom, distance: number, duration: number, delay: number) {
  // Only what differs from the defaults: these go into the page's data as well as its HTML.
  return {
    "data-reveal": from,
    ...(distance !== DISTANCE && { "data-reveal-distance": distance }),
    ...(duration !== DURATION.base && { "data-reveal-duration": duration }),
    ...(delay > 0 && { "data-reveal-delay": delay }),
  };
}

interface RevealProps extends PassthroughProps {
  as?: MotionTag;
  /** Direction the element arrives from. */
  from?: RevealFrom;
  /** Seconds to wait after entering the viewport. */
  delay?: number;
  duration?: number;
  /** Travel distance in px. */
  distance?: number;
}

/** Fades and slides its content in the first time it is scrolled into view. */
export function Reveal({
  as = "div",
  from = "bottom",
  delay = 0,
  duration = DURATION.base,
  distance = DISTANCE,
  ...rest
}: RevealProps) {
  const Tag = as as "div";
  return <Tag {...revealAttributes(from, distance, duration, delay)} {...rest} />;
}

interface StaggerProps extends PassthroughProps {
  as?: MotionTag;
  /** Seconds between one child and the next. */
  gap?: number;
  /** Seconds before the first child starts. */
  delay?: number;
}

/**
 * Reveals its `StaggerItem` children one after another when the group scrolls
 * into view. Meant for groups that fit on screen together — a heading stack, a
 * row of stats. For long grids, give each card its own `Reveal` so lower rows
 * wait until they are actually scrolled to.
 */
export function Stagger({ as = "div", gap = STAGGER, delay = 0, ...rest }: StaggerProps) {
  const Tag = as as "div";
  return <Tag data-stagger={gap} {...(delay > 0 && { "data-stagger-delay": delay })} {...rest} />;
}

interface StaggerItemProps extends PassthroughProps {
  as?: MotionTag;
  from?: RevealFrom;
  duration?: number;
  distance?: number;
}

/** One step of a `Stagger`. Its timing comes from the parent group. */
export function StaggerItem({
  as = "div",
  from = "bottom",
  duration = DURATION.base,
  distance = DISTANCE,
  ...rest
}: StaggerItemProps) {
  const Tag = as as "div";
  return <Tag {...revealAttributes(from, distance, duration, 0)} data-reveal-item="" {...rest} />;
}
