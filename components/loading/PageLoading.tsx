import { LoadingLogo } from "@/components/LoadingLogo";

/**
 * The loading screen: the compass mark on a white disc, circled by a turning
 * green arc over a soft glow, above the company name.
 *
 * Shown while a route's server data streams in (the loading.tsx files), full
 * screen while a link waits for the next page (NavigationLoader in
 * app/layout.tsx), and while the booking form waits for the session. Plain
 * markup and CSS, so it adds no JavaScript; for visitors who ask for less
 * motion the arc and the glow hold still.
 */
export function PageLoading() {
  return (
    <div
      role="status"
      className="flex min-h-[60vh] w-full flex-col items-center justify-center px-4 py-16"
    >
      <div className="relative flex h-28 w-28 items-center justify-center">
        <div
          aria-hidden="true"
          className="absolute -inset-12 rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--color-accent)_70%,transparent),transparent)] motion-safe:animate-pulse"
        />
        <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-surface shadow-[0_10px_30px_-12px_rgb(0_120_82/0.35)] ring-1 ring-border">
          <LoadingLogo />
        </div>
        <svg
          aria-hidden="true"
          viewBox="0 0 112 112"
          className="absolute inset-0 h-full w-full motion-safe:animate-spin [animation-duration:1.4s]"
        >
          <circle cx="56" cy="56" r="54" fill="none" strokeWidth="2.5" className="stroke-primary/10" />
          {/* A quarter of the ring: the circumference is 2π × 54 ≈ 339. */}
          <circle
            cx="56"
            cy="56"
            r="54"
            fill="none"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="85 254"
            className="stroke-primary"
          />
        </svg>
      </div>

      <p className="mt-8 text-xs font-semibold uppercase tracking-[0.28em] text-secondary">
        Mardi Treks
      </p>
      <p className="mt-2 text-sm text-text-muted">Just a moment…</p>
    </div>
  );
}
