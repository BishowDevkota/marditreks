import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { getLegacyRedirectMap, normalizeLegacyPath } from "@/lib/legacy-redirects";

/**
 * Sends anyone who is not a signed-in admin from /admin/* to /admin/login
 * before the page renders. app/admin/(protected)/layout.tsx checks again, and
 * every admin Server Action checks for itself; this check is here because a
 * layout's redirect does not stop the page under it from running its queries.
 */
async function guardAdmin(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();

  const session = await auth();
  if ((session?.user as { role?: string } | undefined)?.role === "admin") return NextResponse.next();

  return NextResponse.redirect(new URL("/admin/login", request.url));
}

/**
 * Legacy redirect proxy — runs before rendering on page requests that no page
 * answers for itself (see `config.matcher`). If the requested path matches an
 * admin-configured legacy redirect, the visitor is sent to the new destination
 * (308 permanent / 307 temporary).
 *
 * The redirect map is cached in-process by `getLegacyRedirectMap()` (single
 * query per instance per minute, served stale while it refreshes), because the
 * proxy runs on every request and Next.js explicitly warns it is "not intended
 * for slow data fetching".
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return guardAdmin(request);

  const key = normalizeLegacyPath(pathname);

  // Never redirect the homepage.
  if (key === "/") return NextResponse.next();

  let entry;
  try {
    entry = (await getLegacyRedirectMap())[key];
  } catch (error) {
    // Fail open: a redirect lookup must never take the whole site down.
    console.error("[proxy] legacy redirect lookup failed:", error);
    return NextResponse.next();
  }

  if (!entry) return NextResponse.next();

  const status = entry.permanent ? 308 : 307;
  return NextResponse.redirect(new URL(entry.newPath, request.url), status);
}

export const config = {
  matcher: [
    // Every page request except:
    //   - API routes, Next.js internals, the admin & CMS, and anything that
    //     looks like a static/public file (contains a dot — /images/*,
    //     /robots.txt, /llms.txt);
    //   - the home page, which is never redirected (`.+`, not `.*`);
    //   - /<category> and /blog, which are always live pages, and
    //     /<category>/<slug> and /blog/<slug>, whose pages look the legacy map
    //     up themselves when nothing lives at the URL
    //     (app/(marketing)/[category]/[slug]/page.tsx, blog/[slug]/page.tsx).
    // On Vercel this function runs in one region (vercel.json) before the CDN
    // cache, so every request it matches crosses to that region and back even
    // when the page is cached; skipping it is what lets the pages people land
    // on be served straight from the nearest edge.
    "/((?!api|_next/static|_next/image|admin|payload|.*\\..*|(?:treks|tours|climbing|activities|blog)(?:/[^/]+)?/?$).+)",
    // The admin, for the sign-in guard above (never the legacy redirects).
    "/admin",
    "/admin/:path*",
  ],
};
