/**
 * A section that starts below the fold: the browser skips laying it out and
 * painting it until it is scrolled near (`.below-fold` in globals.css). It is
 * in the HTML all the same, for search engines, find-in-page and links to it.
 */
export function BelowFold({
  phone,
  wide,
  children,
}: {
  /** Roughly how tall it is on a phone, in px, so the scrollbar is right before it has been laid out. */
  phone: number;
  /** The same from a laptop's width up. */
  wide: number;
  children: React.ReactNode;
}) {
  return (
    <div className="below-fold" style={{ "--tall": `${phone}px`, "--wide": `${wide}px` } as React.CSSProperties}>
      {children}
    </div>
  );
}
