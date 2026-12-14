import { getChromeSettings } from "@/lib/nav-menu";
import { buildOrganizationSchema } from "@/lib/organization-schema";
import { getPageContent } from "@/lib/page-content";
import { SITE_URL } from "@/lib/seo";

/**
 * The Agentic Resource Discovery (ARD) manifest: what an AI agent can use on
 * this site, in the format at https://github.com/ards-project/ard-spec.
 *
 * Only what robots.txt lets agents fetch is listed — the sitemap, and the
 * company's details inline — never the /api/ routes, which it disallows.
 * Every entry keeps to ARD's standard or `application/*` media types and
 * carries 2–5 sample queries, which is what the validator in Lighthouse asks
 * for a clean pass.
 */
export const dynamic = "force-static";
// The company details come from the CMS, like the site's own JSON-LD.
export const revalidate = 86400;

const HOST = new URL(SITE_URL).hostname;

export async function GET() {
  const [settings, pageContent] = await Promise.all([
    getChromeSettings(),
    getPageContent().catch(() => null),
  ]);

  const manifest = {
    entries: [
      {
        identifier: `urn:air:${HOST}:site:sitemap`,
        displayName: "Mardi Treks sitemap",
        type: "application/xml",
        url: `${SITE_URL}/sitemap.xml`,
        description:
          "Every public page: guided treks, peak climbs, tours and activities in Nepal, with the travel guides on the blog.",
        representativeQueries: [
          "Guided treks in Nepal with a local company",
          "Everest, Annapurna and Manaslu trek itineraries and prices",
          "Nepal trekking permits, seasons and packing advice",
        ],
        tags: ["nepal", "trekking", "tours", "himalaya"],
      },
      {
        identifier: `urn:air:${HOST}:site:organization`,
        displayName: "Mardi Treks, Pokhara",
        type: "application/ld+json",
        data: { "@context": "https://schema.org", ...buildOrganizationSchema(settings, pageContent) },
        description: "The trekking company itself: who runs it, where it is and how to reach it.",
        representativeQueries: [
          "Contact a trekking agency in Pokhara",
          "Locally owned Nepal trekking company",
        ],
        tags: ["travel agency", "pokhara", "nepal"],
      },
    ],
  };

  return Response.json(manifest, {
    headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" },
  });
}
