/**
 * Logo shown on the loading screen. A static, background-removed logo (a small
 * copy of /public/images/logo/bg-removed-logo.png) — kept local so the loading
 * screen renders instantly without an extra API round-trip. Every page fetches
 * it ahead of need, so it must stay small and behind everything on the page.
 * The company name is written out beside it, so the image itself is silent.
 */
export function LoadingLogo() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/images/logo/logo-mark-160.webp"
      alt=""
      width={56}
      height={56}
      fetchPriority="low"
      className="h-14 w-14 object-contain"
    />
  );
}
