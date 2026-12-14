const ZOOMS = {
  /** Settles from slightly close to rest — the default hero entrance. */
  out: "ken-burns-out",
  /** A slow push in that lasts as long as anyone stays on the hero. */
  in: "ken-burns-in",
} as const;

/**
 * Slow zoom for a full-bleed hero image, in CSS (globals.css). Only the scale
 * moves: the image is painted at full opacity from the first frame, so it
 * still counts as the page's LCP the moment it arrives. Fills its positioned
 * parent.
 */
export function KenBurns({
  children,
  zoom = "out",
  className = "",
}: {
  children: React.ReactNode;
  zoom?: keyof typeof ZOOMS;
  className?: string;
}) {
  return <div className={`absolute inset-0 ${ZOOMS[zoom]} ${className}`}>{children}</div>;
}
