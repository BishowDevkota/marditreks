import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getNavMenu } from "@/lib/nav-menu";
import { apiRateLimit, checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-security";

/**
 * GET /api/nav-menu
 * The trips inside the header's dropdowns. They used to be written into every
 * page — about 200 links and 150 KB of HTML each time — so the header now asks
 * for them when someone reaches for the menu. The category pages list every
 * trip in their HTML, which is where crawlers find them.
 */
export async function GET(request: NextRequest) {
  const rateCheck = await checkRateLimit(apiRateLimit, getClientIp(request));
  if (!rateCheck.success) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429, headers: { "Retry-After": String(rateCheck.reset) } }
    );
  }
  try {
    return NextResponse.json(await getNavMenu(), {
      headers: { "Cache-Control": "public, max-age=300, s-maxage=300, stale-while-revalidate=86400" },
    });
  } catch (error) {
    console.error("Failed to build the navigation menu:", error);
    return NextResponse.json({ error: "Failed to load the menu" }, { status: 500 });
  }
}
