import type { Metadata } from "next";
import { CLOUDINARY_CLOUD_NAME } from "@/lib/cloudinary-url";
import "./globals.css";
import { Analytics } from "@vercel/analytics/react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SessionProvider } from "@/components/layout/SessionProvider";
import { ScrollToTop } from "@/components/layout/ScrollToTop";
import { FloatingButtons } from "@/components/layout/FloatingButtons";
import { NavigationLoader } from "@/components/layout/NavigationLoader";
import { VisitorTracker } from "@/components/layout/VisitorTracker";
import { PageLoading } from "@/components/loading/PageLoading";
import { MotionProvider, PageTransition } from "@/components/motion";
import { prisma } from "@/lib/prisma";
import { getCachedOrFetch, CACHE_TTL } from "@/lib/redis";
import { getChromeSettings, getNavCategories, parseDropdownTreks } from "@/lib/nav-menu";
import { getPageContent } from "@/lib/page-content";
import { sanitizeInlineHtml } from "@/lib/sanitize";
import { PreloadResources } from "./preload-resources";
import { DEFAULT_OG_IMAGE, OG_LOCALE, serializeJsonLd, SITE_URL } from "@/lib/seo";
import { buildOrganizationSchema } from "@/lib/organization-schema";

// Site chrome (header/footer) rarely changes. Cache for 1 year and refresh
// on-demand after CMS edits (revalidatePath). The effective route cache is
// the LOWEST revalidate across the route tree.
export const revalidate = 31536000;

const CLOUDINARY_BASE = `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/image/upload/`;

/** Separate cache key — intentionally different from cacheKeys.siteSettings
 *  so generateMetadata doesn't overwrite the full settings cache that
 *  RootLayout relies on for navigation, topBarContent, and dropdown treks. */
const METADATA_SETTINGS_KEY = "layout:metadata";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getCachedOrFetch(
    METADATA_SETTINGS_KEY,
    () => prisma.siteSetting.findUnique({
      where: { id: "site-settings" },
      select: {
        siteName: true,
        defaultMetaTitle: true,
        defaultMetaDescription: true,
        defaultKeywords: true,
        defaultOgImage: true,
      },
    }),
    CACHE_TTL.YEARLY
  );

  // Icons come only from the file conventions — app/favicon.ico, app/icon.png
  // and app/apple-icon.png: same-origin, square, and exactly the size they
  // declare. The CMS logo used to be listed here as well, but Cloudinary's
  // f_auto served it as WebP under a false "192x192" label (the file is
  // 500x500), and as a WebP apple-touch-icon, which iOS ignores — muddying
  // which icon search engines should show beside the site.
  const ogImageUrl = settings?.defaultOgImage
    ? settings.defaultOgImage.startsWith("http")
      ? settings.defaultOgImage
      : `${CLOUDINARY_BASE}c_fill,w_1200,h_630,q_auto,f_auto/${settings.defaultOgImage}`
    : undefined;
  // Every brand string below reads from siteSetting.siteName so the company name
  // lives in one place; the literal is only a fallback for an unseeded database.
  const siteName = settings?.siteName?.trim() || "Mardi Treks";
  const defaultTitle =
    settings?.defaultMetaTitle ||
    `${siteName} | Premier Trekking & Tour Agency in Nepal`;
  const defaultDescription =
    settings?.defaultMetaDescription ||
    `Experience the Himalayas with ${siteName}. Expert-guided trekking and tour packages in Nepal.`;

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: defaultTitle,
      template: `%s | ${siteName}`,
    },
    description: defaultDescription,
    openGraph: {
      title: defaultTitle,
      description: defaultDescription,
      url: SITE_URL,
      siteName,
      locale: OG_LOCALE,
      type: "website",
      images: ogImageUrl
        ? [{ url: ogImageUrl, width: 1200, height: 630, alt: siteName }]
        : [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: defaultTitle,
      description: defaultDescription,
      // No `images`: Next copies them from the page's own og:image, so a page
      // that only sets openGraph still gets a matching card.
      // No `site` handle: add the brand's X account here if it opens one.
    },
    robots: {
      index: true,
      follow: true,
      // Allow large image previews and full-length snippets; large previews
      // are also what makes pages eligible for Discover's big-image cards.
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
    verification: {
      google: [
        "3g8ld_Z_hk7Fz6wMkMzRKvDHlDN1WhudtQdb0yi9j54",
        "BZ1rmPBIC5KctAkorFrZiXz6qcSZJJ3kuKcZQzz9iZw",
        "rx6vwiBWod6BEwoAqmqVjvvj8mJ7iIkLRJ0nHiI31P0",
      ],
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Fetch independent data in parallel — cuts cold-start latency by ~3×
  const [categories, settingsData, pageContent] = await Promise.all([
    getNavCategories(),
    getChromeSettings(),
    // Only the footer section is used — for the Organization's contact details.
    getPageContent().catch(() => null),
  ]);

  const navigation = (() => {
    try {
      const nav = JSON.parse(settingsData?.navigation || "[]");
      return Array.isArray(nav) ? nav : [];
    } catch {
      return [];
    }
  })() as { label: string; href: string }[];

  // Which categories open a dropdown. The trips inside it are fetched by the
  // header when someone reaches for the menu (app/api/nav-menu).
  const menuCategories = Object.entries(parseDropdownTreks(settingsData?.categoryDropdownTreks))
    .filter(([, ids]) => ids.length > 0)
    .map(([slug]) => slug);

  const siteName = settingsData?.siteName || "Mardi Treks";
  const siteDescription =
    settingsData?.description ||
    settingsData?.tagline ||
    "Nepal trekking and travel company.";
  const siteUrl = SITE_URL;
  const organizationId = `${siteUrl}/#organization`;
  const websiteId = `${siteUrl}/#website`;
  const organizationSchema = buildOrganizationSchema(settingsData, pageContent);

  // This block is what Google reads for the site name above each result.
  // While it doubts `name` it falls back to the bare domain; an alternateName
  // is the fix its site-name guide asks for first, with the lowercase domain
  // as the last-resort entry.
  const websiteSchema = {
    "@type": "WebSite",
    "@id": websiteId,
    name: siteName,
    alternateName: [`${siteName} Nepal`, new URL(siteUrl).hostname],
    // The home page in the exact form Google's site-name guide shows.
    url: `${siteUrl}/`,
    description: siteDescription,
    inLanguage: "en",
    publisher: { "@id": organizationId },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteUrl}/search?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className="h-full scroll-smooth antialiased"
    >
      <body className="flex min-h-full flex-col overflow-x-hidden">
        <PreloadResources />
        <SessionProvider>
          <MotionProvider>
            <ScrollToTop />
            <Header
              categories={categories}
              siteLogo={settingsData?.logo || null}
              navigation={navigation}
              menuCategories={menuCategories}
              topBarContent={settingsData?.topBarContent ? sanitizeInlineHtml(settingsData.topBarContent) : null}
            />
            {/* ── Global Structured Data ── */}
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{
                __html: serializeJsonLd({
                  "@context": "https://schema.org",
                  "@graph": [
                    organizationSchema,
                    websiteSchema,
                  ],
                }),
              }}
            />
            <main className="flex-1">
              <PageTransition>{children}</PageTransition>
            </main>
            <Footer />
            <Analytics />
            <VisitorTracker />
            <FloatingButtons />
            {/* Server-rendered here, so the loading screen adds no JavaScript. */}
            <NavigationLoader>
              <PageLoading />
            </NavigationLoader>
          </MotionProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
