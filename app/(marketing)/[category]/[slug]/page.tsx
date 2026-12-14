import React from "react";
import { CLOUDINARY_CLOUD_NAME } from "@/lib/cloudinary-url";
import { Clock, Gauge, Mountain, Calendar, Flag } from "lucide-react";
import { Users } from "lucide-react";

import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { getLegacyRedirectMap, normalizeLegacyPath } from "@/lib/legacy-redirects";
import { Check, Star, ChevronDown, Search, X as XIcon } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCachedOrFetch, cacheKeys, CACHE_TTL } from "@/lib/redis";
import { HeroPhoto } from "@/components/layout/HeroPhoto";
import { RouteMapImage } from "@/components/trek/RouteMapImage";
import { PricingCalculator } from "@/components/trek/PricingCalculator";
import { AltitudeProfile } from "@/components/trek/AltitudeProfile";
import { ReviewForm } from "@/components/trek/ReviewForm";
import { ReviewCarousel } from "@/components/home/ReviewCarousel";
import { FixDepartureTable } from "@/components/trek/FixDepartureTable";
import { SectionNav } from "@/components/trek/SectionNav";
import { SharePdfButton } from "@/components/trek/SharePdfButton";
import { pdfLetterhead } from "@/lib/pdf-letterhead";
import { GUIDES_HEADING } from "@/lib/pdf-package";
import GallerySection from "@/components/trek/GallerySection";
import { GalleryProvider } from "@/components/trek/GalleryContext";
import { ScrollToHash } from "@/components/trek/ScrollToHash";
import { TrekCard, trekCardSelect } from "@/components/trek/TrekCard";
import { ContactFormSection } from "@/components/home/ContactFormSection";
import { SearchBar } from "@/components/search/SearchBar";

import { FAQAccordion } from "@/components/ui/FAQAccordion";
import { CountUp, Disclosure, KenBurns, Reveal, ScrollProgress, Stagger, StaggerItem } from "@/components/motion";
import { sanitizeRichText } from "@/lib/sanitize";
import { OG_LOCALE, SITE_NAME, SITE_URL, brandedTitle, ogImages, seoDescription, seoImageUrl, serializeJsonLd } from "@/lib/seo";
import { tripHeroFacts, tripMetaDescription, tripMetaTitle } from "@/lib/trip-seo";
import { linkAuthorities } from "@/lib/authority-links";
import { nameInSentence, splitOverview, tripFaqs, tripLead, tripName as nameOf } from "@/lib/trip-summary";
import { getPageContent } from "@/lib/page-content";
import { reviewProfiles } from "@/lib/review-profiles";
import { offerValidity, tierLabel, tripShippingDetails } from "@/lib/pricing";
import { TERMS_SLUG, getPublishedLegalSlugs, tripReturnPolicy } from "@/lib/legal-pages";
import { ReviewProfileLinks, profileNames } from "@/components/trek/ReviewProfiles";

export const revalidate = 604800; // Trek detail cached 7 days; refreshed on-demand after CMS edits

async function getTrek(slug: string, categorySlug: string) {
  const cacheKey = cacheKeys.trek(`${categorySlug}:${slug}`);
  return getCachedOrFetch(
    cacheKey,
    async () => {
      const trek = await prisma.trek.findUnique({
        where: { slug, status: "published" },
        // The uploaded GPS route is no longer shown (the map is a photo), and
        // it made the cached trip up to 928 KB, so it is not read at all.
        omit: { geoJsonData: true },
        include: {
          itinerary: { orderBy: { dayNumber: "asc" } },
          pricingTiers: true,
          availableDates: true,
          faqs: true,
          reviews: { where: { approved: true } },
          category: true,
          galleryImages: true,
        },
      });
      if (!trek) return null;
      if (trek.category?.slug !== categorySlug) return null;
      return trek;
    },
    CACHE_TTL.MODERATE
  );
}

export async function generateStaticParams() {
  const treks = await prisma.trek.findMany({
    where: { status: "published", categoryId: { not: null } },
    select: { slug: true, category: { select: { slug: true } } },
  });
  return treks.flatMap((trek) =>
    trek.category ? [{ category: trek.category.slug, slug: trek.slug }] : []
  );
}

export async function generateMetadata({ params }: { params: Promise<{ category: string; slug: string }> }): Promise<Metadata> {
  const { category: catSlug, slug } = await params;
  const trek = await getTrek(slug, catSlug);
  if (!trek) return {};
  // The lowest group tier: the "From $…" on the cards and in the Offer markup.
  const fromPrice = getMinPrice(trek.pricingTiers || []) || trek.price;
  // Titles come from scripts/apply-package-titles.mts ("<trip> – N Days:
  // Itinerary & Cost"); the price is added where it fits (lib/trip-seo.ts),
  // and the brand only after that, when there is still room (brandedTitle).
  const socialTitle = brandedTitle(tripMetaTitle(trek.metaTitle || trek.title, fromPrice)).absolute;
  const description = tripMetaDescription(
    seoDescription(
      trek.metaDescription || trek.overview,
      `Plan the ${trek.title} with local Nepal trekking experts, including itinerary, difficulty, price and practical trip details.`
    ),
    fromPrice
  );
  const trekImage = seoImageUrl(trek.heroImage);
  return {
    title: { absolute: socialTitle },
    description,
    alternates: { canonical: `${SITE_URL}/${catSlug}/${slug}` },
    // No `type` here: Next's metadata API only knows website, article and the
    // media types, and writes no og:type when it is left out. The page itself
    // renders og:type "product" with its price (see ProductDetailPage).
    openGraph: {
      title: socialTitle,
      description,
      url: `${SITE_URL}/${catSlug}/${slug}`,
      siteName: SITE_NAME,
      locale: OG_LOCALE,
      images: ogImages(trekImage, `${trek.title} in Nepal`),
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: trekImage
        ? [trekImage]
        : undefined,
    },
  };
}

function parseElevation(elevation: string): number {
  const parsed = parseFloat(elevation.replace(/[,m\s]/g, ""));
  return isNaN(parsed) ? 0 : parsed;
}

/** Metres as feet, for readers who think in feet: 4,130 -> "13,550 ft". */
function feet(metres: number): string {
  return `${Math.round(metres * 3.28084).toLocaleString("en-US")} ft`;
}

/**
 * An elevation as stored ("2,340 m", "3230m") with its height in feet added:
 * "2,340 m / 7,677 ft". Anything that is not a single height in metres, or
 * that already gives feet, is shown as it is.
 */
function withFeet(elevation: string): string {
  const match = elevation.trim().match(/^(\d{1,2},?\d{3}|\d{2,3})\s*m$/i);
  if (!match) return elevation;
  const metres = Number(match[1].replace(",", ""));
  return `${metres.toLocaleString("en-US")} m / ${feet(metres)}`;
}

/** Only what the altitude chart draws: whole rows doubled the itinerary in the HTML. */
function altitudeDays(itinerary: any[]) {
  return itinerary
    .filter((day) => day.elevation)
    .map(({ dayNumber, title, elevation, accommodation, placeDescription, description }) => ({
      dayNumber,
      title,
      elevation,
      accommodation,
      description: placeDescription || seoDescription(description, "", 220),
    }));
}

function getMinPrice(tiers: any[]): number {
  if (!tiers || tiers.length === 0) return 0;
  return Math.min(...tiers.map((t: any) => t.pricePerPerson || 0));
}

function getMaxAltitude(itinerary: any[]): number {
  let max = 0;
  for (const day of itinerary) {
    if (day.elevation) {
      const val = parseElevation(day.elevation);
      if (val > max) max = val;
    }
  }
  return max;
}

function getAvgRating(reviews: any[]): number {
  if (!reviews.length) return 0;
  const approved = reviews.filter((r: any) => r.approved);
  if (!approved.length) return 0;
  return approved.reduce((a: number, r: any) => a + r.rating, 0) / approved.length;
}

export default async function ProductDetailPage({ params }: { params: Promise<{ category: string; slug: string }> }) {
  const { category: catSlug, slug } = await params;
  const trek = await getTrek(slug, catSlug);
  if (!trek) {
    // A retired trip (scripts/merge-duplicate-trek.mts): the legacy redirect
    // is applied here, not in proxy.ts, which skips trip URLs so they are
    // served from the CDN without a round trip to the function region. This
    // keeps the old URL's links and rankings flowing to the trip that replaced it.
    const moved = (await getLegacyRedirectMap())[normalizeLegacyPath(`/${catSlug}/${slug}`)];
    if (moved) permanentRedirect(moved.newPath);
    notFound();
  }

  // Normalize data
  const itinerary = trek.itinerary || [];
  const pricingTiers = trek.pricingTiers || [];
  const faqs = trek.faqs || [];
  const reviews = trek.reviews || [];
  const rawInclusions = (trek.inclusions as string) || "";
  const rawExclusions = (trek.exclusions as string) || "";
  // Detect legacy format (JSON array string like `["item1","item2"]`) vs new HTML content
  const isLegacyInclusions = rawInclusions.trim().startsWith("[") && rawInclusions.trim().endsWith("]");
  const isLegacyExclusions = rawExclusions.trim().startsWith("[") && rawExclusions.trim().endsWith("]");
  const inclusions = isLegacyInclusions ? JSON.parse(rawInclusions) : rawInclusions;
  const exclusions = isLegacyExclusions ? JSON.parse(rawExclusions) : rawExclusions;
  const addons = (typeof trek.addons === "string" ? JSON.parse(trek.addons) : trek.addons) || [];
  const customSections = (typeof trek.customSections === "string" ? JSON.parse(trek.customSections) : trek.customSections) || [];
  const sectionData: Record<string, { heading?: string; description?: string }> =
    typeof (trek as any).sectionData === "string" ? JSON.parse((trek as any).sectionData) : {};

  // Fix Departure — recurring weekly days + custom start dates
  const fixedDepartureDays: string[] = (() => {
    try {
      const v = JSON.parse((trek as any).fixedDepartureDays || "[]");
      return Array.isArray(v) ? v.filter((d: any) => typeof d === "string") : [];
    } catch {
      return [];
    }
  })();
  const customStartDates: string[] = (() => {
    try {
      const v = JSON.parse((trek as any).customStartDates || "[]");
      return Array.isArray(v) ? v.filter((d: any) => typeof d === "string") : [];
    } catch {
      return [];
    }
  })();

  // Section ordering — parse from saved data, fall back to default
  const savedSectionOrder: string[] = (trek as any).sectionOrder
    ? (() => { try { return JSON.parse((trek as any).sectionOrder); } catch { return []; } })()
    : [];
  // Map admin section IDs to client section IDs
  const clientSectionIds = ["overview", "itinerary", "altitude", "inEx", "pricing", "fixedDepartures", "addons", "map", "faqs", "reviews", "gallery", "contact"];
  const sectionOrderList = savedSectionOrder.length > 0
    ? savedSectionOrder
    : clientSectionIds;
  const sectionOrderMap: Record<string, number> = {};
  sectionOrderList.forEach((id, i) => { sectionOrderMap[id] = i; });

  const minPrice = getMinPrice(pricingTiers);
  const offerPrice = minPrice > 0 ? minPrice : trek.price;
  // This season and the next, rolling on each January (lib/pricing.ts).
  const validity = offerValidity();
  const priceYear = validity.year;
  const maxAltitude = trek.maxAltitude || getMaxAltitude(itinerary);
  const avgRating = getAvgRating(reviews);

  // Section headings name the trip ("Annapurna Base Camp Trek Itinerary: 5
  // Days"), which is what people search for, unless the admin has written a
  // heading of their own. The stock headings below count as not written.
  const tripName = nameOf(trek.title);
  const heading = (stored: string | undefined, stock: string[], named: string) =>
    !stored || stock.includes(stored.trim()) ? named : stored;
  const itineraryHeading = heading(
    sectionData.itinerary?.heading,
    ["Itinerary", "Tour Plan"],
    trek.duration > 1 ? `${tripName} Itinerary: ${trek.duration} Days` : `${tripName} Itinerary`
  );
  const pricingHeading = heading(sectionData.pricing?.heading, ["Pricing"], `${tripName} Cost ${priceYear}–${priceYear + 1}`);
  const mapHeading = heading(sectionData.map?.heading, ["Route Map", "Tour Map"], `${tripName} Route Map`);
  // The summary paragraph and two FAQs are written from the trip's own data
  // (lib/trip-summary.ts), so they always agree with the facts box and prices.
  const tripFacts = {
    title: trek.title,
    duration: trek.duration,
    subtitle: trek.subtitle,
    categorySlug: catSlug,
    difficulty: trek.difficulty,
    bestTime: trek.bestTime,
    maxAltitude,
    price: trek.price,
    pricingTiers,
    addons,
  };
  const lead = tripLead(tripFacts);
  const overview = splitOverview(trek.overview);
  // Each official body the copy names (a national park, the conservation trust,
  // the Department of Tourism) links to its own site once per page, at its first
  // mention in reading order: the overview, the itinerary's days and the custom
  // sections, where sectionOrder places them (lib/authority-links.ts).
  const linkedBodies = new Set<string>();
  const linkedHtml = new Map<object, string>();
  const linkable: { at: number; parts: { key: object; html?: string }[] }[] = [
    { at: sectionOrderMap.overview ?? -1, parts: [{ key: overview, html: overview.story }] },
    { at: sectionOrderMap.itinerary ?? Infinity, parts: itinerary.map((day) => ({ key: day, html: day.description })) },
    ...(customSections as { id: string; data?: { content?: string } }[]).map((cs) => ({
      at: sectionOrderMap[cs.id] ?? Infinity,
      parts: [{ key: cs, html: cs.data?.content }],
    })),
  ];
  for (const { parts } of linkable.sort((a, b) => a.at - b.at)) {
    for (const { key, html } of parts) if (html) linkedHtml.set(key, linkAuthorities(html, linkedBodies));
  }
  const story = linkedHtml.get(overview) ?? overview.story;
  const heroFacts = tripHeroFacts(trek);
  const allFaqs: { question: string; answer: string }[] = [
    ...faqs.map((f: any) => ({ question: f.question, answer: f.answer })),
    ...tripFaqs(tripFacts, faqs),
  ];
  // Stored as a Date, or as its ISO string when the trip came from the cache.
  // Not shown to visitors; it only feeds the WebPage schema's dateModified.
  const updatedIso = trek.updatedAt ? new Date(trek.updatedAt).toISOString() : null;

  // Start independent reads together to avoid server-side request waterfalls.
  const homeSettingsPromise = getCachedOrFetch(
    cacheKeys.homeSettings,
    () => prisma.homePageSettings.findUnique({ where: { id: "home-settings" } }),
    CACHE_TTL.MODERATE
  );

  let similarTreksPromise: Promise<any[]> = Promise.resolve([]);
  const rawSimilarIds = (trek as any).similarTrekIds;
  if (rawSimilarIds) {
    try {
      const ids = JSON.parse(rawSimilarIds);
      if (Array.isArray(ids) && ids.length > 0) {
        similarTreksPromise = getCachedOrFetch(
          // v2: rows carry the tier prices for the card's price range.
          `treks:similar:v2:${trek.id}`,
          () => prisma.trek.findMany({
            where: { id: { in: ids }, status: "published" },
            select: trekCardSelect,
          }),
          CACHE_TTL.MODERATE
        );
      }
    } catch {}
  }

  const [homeSettingsForContact, similarTreks, pageContent, legalSlugs] = await Promise.all([
    homeSettingsPromise,
    similarTreksPromise,
    // For the review profiles (Tripadvisor, Google) linked from Guest Reviews.
    getPageContent().catch(() => null),
    // Whether the terms are published, for the Offer's return-policy link.
    getPublishedLegalSlugs().catch(() => [] as string[]),
  ]);
  const profiles = reviewProfiles(pageContent);

  // One price, the lowest the trip is sold at — the "From $…" the page shows
  // everywhere else — so a search result can print a price beside "In stock".
  const offers = {
    "@type": "Offer",
    price: offerPrice,
    priceCurrency: "USD",
    validFrom: validity.validFrom,
    priceValidUntil: validity.priceValidUntil,
    availability: "https://schema.org/InStock",
    url: `${SITE_URL}/${catSlug}/${slug}`,
    seller: {
      "@id": `${SITE_URL}/#organization`,
    },
    // Nothing is posted, so no charge and no transit (see tripShippingDetails).
    shippingDetails: tripShippingDetails(),
    // Cancellations and refunds are in the terms; linked only while that page
    // is published.
    ...(legalSlugs.includes(TERMS_SLUG) ? { hasMerchantReturnPolicy: tripReturnPolicy() } : {}),
  };
  const contactHeading = (homeSettingsForContact as any)?.contactHeading || "Ready for Your Himalayan Adventure?";
  const contactDescription = (homeSettingsForContact as any)?.contactDescription || null;
  const contactInfoCards: { title: string; description: string }[] = (homeSettingsForContact as any)?.contactInfoCards
    ? JSON.parse((homeSettingsForContact as any).contactInfoCards)
    : [];

  const difficultyColorMap: Record<string, { badge: string; dot: string }> = {
    easy: { badge: "bg-[#EEF3E8] text-[#4C6B45]", dot: "bg-[#6B8E5F]" },
    moderate: { badge: "bg-[#FBF0DE] text-[#9A6A1F]", dot: "bg-[#DB8A3A]" },
    challenging: { badge: "bg-[#FBE7DD] text-[#A24E2E]", dot: "bg-[#C25B36]" },
    difficult: { badge: "bg-[#F8DEDE] text-[#9C3939]", dot: "bg-[#B23F3F]" },
    extreme: { badge: "bg-[#EBE1F2] text-[#6B4C8A]", dot: "bg-[#7E5AA3]" },
  };

  return (
    <GalleryProvider>
      {/* Open Graph: a trip is a product with a price, not an article. React
          lifts these <meta> tags into <head>; generateMetadata leaves og:type
          out so that this is the only one. */}
      <meta property="og:type" content="product" />
      {offerPrice > 0 && <meta property="product:price:amount" content={String(offerPrice)} />}
      {offerPrice > 0 && <meta property="product:price:currency" content="USD" />}
      <meta property="product:availability" content="in stock" />

      {/* Product schema for Google — uses refined Product type */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd({
            "@context": "https://schema.org",
            "@type": "Product",
            "@id": `${SITE_URL}/${catSlug}/${slug}#product`,
            name: trek.title,
            description: trek.metaDescription || trek.overview?.replace(/<[^>]*>/g, "").slice(0, 300),
            image: [
              ...(trek.heroImage
                ? [`https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/image/upload/${trek.heroImage}`]
                : []),
              ...(trek.galleryImages || []).map(
                (g: any) => `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/image/upload/${g.imageId}`
              ),
            ],
            category: trek.category?.name || undefined,
            brand: {
              "@type": "Brand",
              name: "Mardi Treks",
            },
            provider: {
              "@id": `${SITE_URL}/#organization`,
            },
            offers,
            ...(avgRating > 0
              ? {
                  aggregateRating: {
                    "@type": "AggregateRating",
                    ratingValue: avgRating.toFixed(1),
                    reviewCount: reviews.filter((r: any) => r.approved).length,
                    bestRating: "5",
                  },
                }
              : {}),
            ...(reviews.filter((r: any) => r.approved).length > 0
              ? {
                  review: reviews
                    .filter((r: any) => r.approved)
                    .slice(0, 10)
                    .map((r: any) => ({
                      "@type": "Review",
                      author: { "@type": "Person", name: r.author },
                      reviewRating: {
                        "@type": "Rating",
                        ratingValue: r.rating,
                        bestRating: "5",
                      },
                      reviewBody: r.text?.slice(0, 500),
                      datePublished: r.createdAt || undefined,
                    })),
                }
              : {}),
          }),
        }}
      />

      {/* BreadcrumbList schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
              { "@type": "ListItem", position: 2, name: trek.category?.name || "Treks", item: `${SITE_URL}/${catSlug}` },
              { "@type": "ListItem", position: 3, name: trek.title, item: `${SITE_URL}/${catSlug}/${slug}` },
            ],
          }),
        }}
      />

      {/* WebPage schema: carries the last-updated date for search engines
          without printing it on the page. */}
      {updatedIso && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd({
              "@context": "https://schema.org",
              "@type": "WebPage",
              "@id": `${SITE_URL}/${catSlug}/${slug}#webpage`,
              url: `${SITE_URL}/${catSlug}/${slug}`,
              name: trek.title,
              dateModified: updatedIso,
              mainEntity: { "@id": `${SITE_URL}/${catSlug}/${slug}#trip` },
            }),
          }}
        />
      )}

      {/* TouristTrip schema for rich itinerary data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd({
            "@context": "https://schema.org",
            "@type": "TouristTrip",
            "@id": `${SITE_URL}/${catSlug}/${slug}#trip`,
            name: trek.title,
            description: trek.metaDescription || trek.overview?.replace(/<[^>]*>/g, "").slice(0, 200),
            url: `${SITE_URL}/${catSlug}/${slug}`,
            provider: {
              "@id": `${SITE_URL}/#organization`,
            },
            // Trip length as an ISO 8601 duration — the single most useful
            // property on a TouristTrip and the one that was missing, so "how
            // many days is X" queries had nothing structured to match against.
            ...(trek.duration ? { duration: `P${trek.duration}D` } : {}),
            offers,
            // schema.org has no "Itinerary" type: TouristTrip.itinerary takes
            // an ItemList (or a Place), so each day is a positioned ListItem.
            ...(itinerary.length > 0
              ? {
                  itinerary: {
                    "@type": "ItemList",
                    numberOfItems: itinerary.length,
                    itemListElement: itinerary.map((day: any) => ({
                      "@type": "ListItem",
                      position: day.dayNumber,
                      name: `Day ${day.dayNumber}: ${day.title}`,
                      description: day.description?.replace(/<[^>]*>/g, "").slice(0, 200),
                    })),
                  },
                }
              : {}),
          }),
        }}
      />

      {/* FAQPage schema for SEO */}
      {allFaqs.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: allFaqs.map((faq) => ({
                "@type": "Question",
                name: faq.question,
                acceptedAnswer: {
                  "@type": "Answer",
                  // In full: the markup has to say what the page says.
                  text: faq.answer,
                },
              })),
            }),
          }}
        />
      )}

      {/* Reading progress along the top edge */}
      <ScrollProgress />

      {/* The tour's name above the photo in the admin PDF export, which shows
          the hero photo alone (lib/page-pdf.ts). */}
      <p aria-hidden="true" className="hidden pb-6 text-center font-serif text-5xl leading-tight pdf:block" style={{ color: "var(--color-secondary)" }}>
        {trek.title}
      </p>

      {/* ================================================================
          HERO SECTION — Full-screen parallax with search
      ================================================================ */}
      <section id="hero" className="relative flex h-screen w-full items-center overflow-hidden pdf:aspect-video pdf:h-auto">
        {/* Background image with a slow push-in */}
        <KenBurns zoom="in">
          {trek.heroImage ? (
            <HeroPhoto
              src={`https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/image/upload/c_fill,w_1920,q_auto,f_auto/${trek.heroImage}`}
              publicId={trek.heroImage}
              alt={`${trek.title} in Nepal`}
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-secondary-dark via-primary-dark/30 to-gray-900" />
          )}
        </KenBurns>
        {/* Dark overlay */}
        <div
          className="absolute inset-0"
          style={{ background: "rgba(70, 55, 40, 0.45)", mixBlendMode: "multiply" as any }}
          data-pdf-hide=""
        />

        {/* Hero content — aligned with layout max-width */}
        <div className="relative z-10 w-full" data-pdf-hide="">
          <div className="mx-auto max-w-screen-2xl px-3 sm:px-4 lg:px-6">
            <Stagger style={{ maxWidth: "800px" }}>
              <StaggerItem from="left">
                <Link
                  href={`/${catSlug}`}
                  className="group mb-6 inline-flex items-center gap-1.5 text-sm font-medium"
                  style={{ color: "rgba(255,255,255,0.7)" }}
                >
                  <span className="transition-transform group-hover:-translate-x-1">←</span> Back to {trek.category?.name || "All"}
                </Link>
              </StaggerItem>
              <StaggerItem
                as="h1"
                className="font-serif text-5xl leading-tight sm:text-6xl md:text-7xl"
                style={{ color: "#ffffff", marginBottom: heroFacts ? "1rem" : "1.5rem" }}
              >
                {trek.title}
              </StaggerItem>
              {/* Length, route and grade under the name: the first things a
                  searcher checks, before the facts box below the fold. */}
              {heroFacts && (
                <StaggerItem
                  as="p"
                  className="mb-4 text-sm font-semibold uppercase tracking-wider sm:text-base"
                  style={{ color: "rgba(255,255,255,0.85)" }}
                >
                  {heroFacts}
                </StaggerItem>
              )}
              <StaggerItem
                as="p"
                className="mb-6 text-lg sm:text-xl"
                style={{ color: "#e0e0e0" }}
              >
                {/* The hand-written one-line summary, rather than the overview cut off mid-sentence. */}
                {trek.metaDescription || seoDescription(trek.overview, "A journey through the heart of the Himalayas.", 150)}
              </StaggerItem>

              {/* Breadcrumbs */}
              <StaggerItem as="nav" className="mb-6 flex items-center gap-2 text-sm" style={{ color: "rgba(255,255,255,0.6)" }}>
                <Link href="/" className="transition-colors hover:text-white">Home</Link>
                <span>/</span>
                <Link href={`/${catSlug}`} className="transition-colors hover:text-white">{trek.category?.name || "All"}</Link>
                <span>/</span>
                <span style={{ color: "#ffffff" }}>{trek.title}</span>
              </StaggerItem>

              {/* Search bar with autocomplete — like the homepage */}
              <StaggerItem className="relative z-10" style={{ maxWidth: "420px" }}>
                <SearchBar />
              </StaggerItem>
            </Stagger>
          </div>
        </div>
      </section>

      {/* ================================================================
          CONTENT WRAPPER
      ================================================================ */}
      <div className="mx-auto max-w-screen-2xl px-3 sm:px-4 lg:px-6 py-8 pb-24 pdf:px-0! pdf:pb-0!">
        {/* In the PDF export the sidebar is left out, so the main column takes the full width. */}
        <div className="grid gap-12 lg:grid-cols-3 pdf:block">
          {/* ── MAIN CONTENT ── */}
          <div className="min-w-0 flex flex-col space-y-0 lg:col-span-2">
            {/* Sections rendered in saved order */}
            {(() => {
              const sectionMap: Record<string, () => React.ReactNode> = {};
              sectionMap["overview"] = () => <section id="overview" className="py-10 sm:py-12">
  <Reveal
    as="h2"
    className="mb-10 text-3xl font-bold sm:text-4xl"
    style={{ color: "var(--color-secondary)" }}
  >
    Trip Overview
  </Reveal>

  {/* Single unified stats grid */}
  <Stagger
    data-pdf-hide=""
    gap={0.06}
    className="mb-8 grid grid-cols-1 divide-y rounded-3xl border sm:grid-cols-3 sm:divide-x sm:divide-y-0 [&>*:nth-child(4)]:sm:border-t [&>*:nth-child(5)]:sm:border-t [&>*:nth-child(6)]:sm:border-t"
    style={{
      backgroundColor: "var(--color-surface-alt)",
      borderColor: "var(--color-border)",
    }}
  >
    <StaggerItem className="flex items-center gap-4 p-6" style={{ borderColor: "var(--color-border)" }}>
      <Clock className="h-6 w-6 shrink-0" style={{ color: "var(--color-primary)" }} />
      <div>
        <span
          className="block text-xs font-semibold uppercase tracking-wider"
          style={{ color: "var(--color-primary)" }}
        >
          Duration
        </span>
        <span className="text-xl font-bold" style={{ color: "var(--color-secondary)" }}>
          {trek.duration} Days
        </span>
      </div>
    </StaggerItem>

    <StaggerItem className="flex items-center gap-4 p-6" style={{ borderColor: "var(--color-border)" }}>
      <Gauge className="h-6 w-6 shrink-0" style={{ color: "var(--color-primary)" }} />
      <div>
        <span
          className="block text-xs font-semibold uppercase tracking-wider"
          style={{ color: "var(--color-primary)" }}
        >
          Difficulty
        </span>
        <span className="text-xl font-bold" style={{ color: "var(--color-secondary)" }}>
          {trek.difficulty.charAt(0).toUpperCase() + trek.difficulty.slice(1)}
        </span>
      </div>
    </StaggerItem>

    <StaggerItem className="flex items-center gap-4 p-6" style={{ borderColor: "var(--color-border)" }}>
      <Mountain className="h-6 w-6 shrink-0" style={{ color: "var(--color-primary)" }} />
      <div>
        <span
          className="block text-xs font-semibold uppercase tracking-wider"
          style={{ color: "var(--color-primary)" }}
        >
          Max Altitude
        </span>
        <span className="text-xl font-bold" style={{ color: "var(--color-secondary)" }}>
          {maxAltitude > 0 ? (
            <>
              {maxAltitude.toLocaleString("en-US")} m
              <span className="ml-1.5 text-sm font-medium" style={{ color: "var(--color-text-muted)" }}>
                / {feet(maxAltitude)}
              </span>
            </>
          ) : (
            "\u2014"
          )}
        </span>
      </div>
    </StaggerItem>

    <StaggerItem className="flex items-center gap-4 p-6" style={{ borderColor: "var(--color-border)" }}>
      <Calendar className="h-6 w-6 shrink-0" style={{ color: "var(--color-primary)" }} />
      <div>
        <span
          className="block text-xs font-semibold uppercase tracking-wider"
          style={{ color: "var(--color-primary)" }}
        >
          Best Time
        </span>
        <span className="text-xl font-bold" style={{ color: "var(--color-secondary)" }}>
          {trek.bestTime || "\u2014"}
        </span>
      </div>
    </StaggerItem>

    <StaggerItem className="flex items-center gap-4 p-6" style={{ borderColor: "var(--color-border)" }}>
      <Users className="h-6 w-6 shrink-0" style={{ color: "var(--color-primary)" }} />
      <div>
        <span
          className="block text-xs font-semibold uppercase tracking-wider"
          style={{ color: "var(--color-primary)" }}
        >
          Group Size
        </span>
        <span className="text-xl font-bold" style={{ color: "var(--color-secondary)" }}>
          {trek.maxGroupSize > 0 ? `Up to ${trek.maxGroupSize} people` : "\u2014"}
        </span>
      </div>
    </StaggerItem>

    {/* Start and end, not the price: the price is in the summary below, the
        price table and the booking box, and a fourth copy here was one too many. */}
    <StaggerItem className="flex items-center gap-4 p-6" style={{ borderColor: "var(--color-border)" }}>
      <Flag className="h-6 w-6 shrink-0" style={{ color: "var(--color-primary)" }} />
      <div>
        <span
          className="block text-xs font-semibold uppercase tracking-wider"
          style={{ color: "var(--color-primary)" }}
        >
          Start / End
        </span>
        <span className="text-xl font-bold" style={{ color: "var(--color-secondary)" }}>
          {trek.subtitle || "\u2014"}
        </span>
      </div>
    </StaggerItem>

  </Stagger>

  {/* The written description opens the page: it is the part no other trip
      shares. The summary and the inclusions note, which every trip words the
      same way, follow it. */}
  {story && (
    <Reveal
      className="rich-text w-full text-base leading-relaxed"
      style={{ color: "var(--color-text)" }}
      dangerouslySetInnerHTML={{ __html: story }}
    />
  )}
  <Reveal className="rich-text w-full text-base leading-relaxed [&_p:last-child]:mb-0" style={{ color: "var(--color-text)" }}>
    <p>{lead}</p>
    {overview.inclusions && <div dangerouslySetInnerHTML={{ __html: overview.inclusions }} />}
  </Reveal>
              </section>;
              sectionMap["itinerary"] = () => itinerary.length > 0 ? <section id="itinerary" className="py-10 sm:py-12">
    <Reveal
      as="h2"
      className="mb-2 text-2xl font-bold sm:text-3xl"
      style={{ color: "var(--color-secondary)" }}
    >
      {itineraryHeading}
    </Reveal>
    {sectionData.itinerary?.description && (
      <Reveal as="p" delay={0.06} className="mb-10 text-sm" style={{ color: "var(--color-text-muted)" }}>
        {sectionData.itinerary.description}
      </Reveal>
    )}

    <div className="relative">
      {/* connecting line running behind the day markers — draws down the route */}
      <Reveal
        from="draw"
        duration={1.4}
        className="absolute left-[19px] top-2 bottom-2 w-px origin-top"
        style={{ backgroundColor: "var(--color-border)" }}
        aria-hidden="true"
        data-pdf-hide=""
      />

      <div className="space-y-3">
        {itinerary.map((day: any, index: number) => (
          <Reveal key={day.id ?? day.dayNumber} delay={Math.min(index, 5) * 0.04}>
          <Disclosure
            defaultOpen={index === 0}
            // In the PDF export each day is plain text: no card, marker or chevron.
            className="group relative rounded-2xl border border-border bg-surface transition-colors data-[state=open]:border-primary/30 pdf:rounded-none pdf:border-0! pdf:bg-transparent!"
            summaryClassName="flex cursor-pointer list-none items-start gap-4 rounded-2xl px-4 py-4 marker:content-none [&::-webkit-details-marker]:hidden pdf:px-0! pdf:pt-2! pdf:pb-1!"
            summary={<>
              {/* day marker */}
              <span
                data-pdf-hide=""
                className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-sm font-bold tabular-nums"
                style={{
                  backgroundColor: "var(--color-surface)",
                  borderColor: "var(--color-border)",
                  color: "var(--color-text-muted)",
                }}
              >
                <span className="group-data-[state=open]:hidden">{day.dayNumber}</span>
                <span
                  className="hidden h-2.5 w-2.5 rounded-full group-data-[state=open]:block"
                  style={{ backgroundColor: "var(--color-primary)" }}
                />
              </span>

              <div className="flex-1 min-w-0 pt-1.5">
                <div className="flex items-center justify-between gap-3">
                  {/* Reads "Day 1: Title" on one line in the PDF export. */}
                  <div className="min-w-0">
                    <span
                      className="text-[11px] font-semibold uppercase tracking-wide pdf:text-lg pdf:font-bold pdf:normal-case pdf:tracking-normal"
                      style={{ color: "var(--color-primary)" }}
                    >
                      Day {day.dayNumber}
                      <span className="hidden pdf:inline">:</span>
                    </span>
                    <h3
                      className="text-base font-semibold leading-snug pdf:ml-1.5 pdf:inline pdf:text-lg pdf:font-bold"
                      style={{ color: "var(--color-foreground)" }}
                    >
                      {day.title}
                    </h3>
                  </div>
                  <ChevronDown
                    data-pdf-hide=""
                    className="mt-1 h-4 w-4 shrink-0 transition-transform duration-300 group-data-[state=open]:rotate-180"
                    style={{ color: "var(--color-text-muted)" }}
                  />
                </div>
              </div>
            </>}
          >
            <div
              className="ml-14 mr-4 mb-5 border-t pt-4 pdf:mx-0! pdf:border-t-0! pdf:pt-1!"
              style={{ borderColor: "var(--color-border)" }}
            >
              {day.description ? (
                <div className="rich-text text-sm leading-relaxed" style={{ color: "var(--color-text)" }} dangerouslySetInnerHTML={{ __html: linkedHtml.get(day) ?? day.description }} />
              ) : (
                <p className="text-sm leading-relaxed" style={{ color: "var(--color-text-muted)" }}>No description available</p>
              )}
              {(day.elevation || day.accommodation) && (
                <div
                  className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs"
                  style={{ color: "var(--color-text-muted)" }}
                >
                  {day.elevation && (
                    <span className="flex items-center gap-1.5">
                      <span
                        className="h-1 w-1 rounded-full"
                        style={{ backgroundColor: "var(--color-primary-light)" }}
                      />
                      Elevation: {withFeet(day.elevation)}
                    </span>
                  )}
                  {day.accommodation && (
                    <span className="flex items-center gap-1.5">
                      <span
                        className="h-1 w-1 rounded-full"
                        style={{ backgroundColor: "var(--color-primary-light)" }}
                      />
                      Accommodation: {day.accommodation}
                    </span>
                  )}
                </div>
              )}
            </div>
          </Disclosure>
          </Reveal>
        ))}
      </div>
    </div>
  </section> : null;
              sectionMap["altitude"] = () => itinerary.length > 0 ? <section id="altitude" className="py-10 sm:py-12"><AltitudeProfile itinerary={altitudeDays(itinerary)} /></section> : null;
sectionMap["inEx"] = () => {
  const hasInclusions = Array.isArray(inclusions) ? inclusions.length > 0 : (typeof inclusions === "string" && inclusions.trim().length > 0);
  const hasExclusions = Array.isArray(exclusions) ? exclusions.length > 0 : (typeof exclusions === "string" && exclusions.trim().length > 0);
  return (hasInclusions || hasExclusions) ? <section id="inEx" className="py-10 sm:py-12">
    <Reveal className="mb-12">
      <h2
        className="mb-3 text-2xl font-bold tracking-tight sm:text-3xl"
        style={{ color: "var(--color-secondary)" }}
      >
        {sectionData.inEx?.heading || "Inclusions & Exclusions"}
      </h2>
      {sectionData.inEx?.description && (
        <p className="text-sm leading-relaxed" style={{ color: "var(--color-text-muted)" }}>
          {sectionData.inEx.description}
        </p>
      )}
    </Reveal>

    <div className="space-y-8">
      {hasInclusions && (
        <Reveal
          className="rounded-3xl border p-7 transition-shadow duration-300 hover:shadow-lg sm:p-9 pdf:rounded-none pdf:border-0! pdf:bg-transparent! pdf:p-0!"
          style={{
            backgroundColor: "var(--color-surface-alt)",
            borderColor: "var(--color-border)",
          }}
        >
          <div className="mb-7 flex items-center gap-3 pdf:mb-3!">
            <span
              data-pdf-hide=""
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
              style={{ backgroundColor: "color-mix(in srgb, var(--color-success) 15%, transparent)" }}
            >
              <Check className="h-4 w-4" strokeWidth={2.5} style={{ color: "var(--color-success)" }} />
            </span>
            <h3 className="text-base font-bold tracking-tight sm:text-lg" style={{ color: "var(--color-secondary)" }}>
              What&apos;s Included
            </h3>
          </div>

          {Array.isArray(inclusions) ? (
            <Stagger as="ul" gap={0.04} className="space-y-1">
              {inclusions.map((item, i) => (
                <StaggerItem
                  as="li"
                  from="left"
                  distance={12}
                  key={i}
                  className="group/item flex items-start gap-3.5 rounded-xl px-3 py-3.5 transition-colors duration-200 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] pdf:px-0! pdf:py-1.5!"
                >
                  <span
                    className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-transform duration-200 group-hover/item:scale-110 pdf:bg-transparent!"
                    style={{ backgroundColor: "color-mix(in srgb, var(--color-success) 12%, transparent)" }}
                  >
                    <Check className="h-3 w-3" strokeWidth={3} style={{ color: "var(--color-success)" }} />
                  </span>
                  <span className="text-sm leading-relaxed" style={{ color: "var(--color-text)" }}>
                    {item}
                  </span>
                </StaggerItem>
              ))}
            </Stagger>
          ) : (
            <div
              className="text-sm leading-relaxed [&_ul]:space-y-3.5 [&_ul]:list-none [&_li]:relative [&_li]:pl-6 [&_li]:before:content-['✓'] [&_li]:before:absolute [&_li]:before:left-0 [&_li]:before:text-emerald-500 [&_li]:before:font-bold"
              style={{ color: "var(--color-text)" }}
              dangerouslySetInnerHTML={{ __html: inclusions }}
            />
          )}
        </Reveal>
      )}

      {hasExclusions && (
        <Reveal
          className="rounded-3xl border p-7 transition-shadow duration-300 hover:shadow-lg sm:p-9 pdf:rounded-none pdf:border-0! pdf:bg-transparent! pdf:p-0!"
          style={{
            backgroundColor: "var(--color-surface-alt)",
            borderColor: "var(--color-border)",
          }}
        >
          <div className="mb-7 flex items-center gap-3 pdf:mb-3!">
            <span
              data-pdf-hide=""
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
              style={{ backgroundColor: "color-mix(in srgb, var(--color-error) 15%, transparent)" }}
            >
              <XIcon className="h-4 w-4" strokeWidth={2.5} style={{ color: "var(--color-error)" }} />
            </span>
            <h3 className="text-base font-bold tracking-tight sm:text-lg" style={{ color: "var(--color-secondary)" }}>
              What&apos;s Excluded
            </h3>
          </div>

          {Array.isArray(exclusions) ? (
            <Stagger as="ul" gap={0.04} className="space-y-1">
              {exclusions.map((item, i) => (
                <StaggerItem
                  as="li"
                  from="left"
                  distance={12}
                  key={i}
                  className="group/item flex items-start gap-3.5 rounded-xl px-3 py-3.5 transition-colors duration-200 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] pdf:px-0! pdf:py-1.5!"
                >
                  <span
                    className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-transform duration-200 group-hover/item:scale-110 pdf:bg-transparent!"
                    style={{ backgroundColor: "color-mix(in srgb, var(--color-error) 12%, transparent)" }}
                  >
                    <XIcon className="h-3 w-3" strokeWidth={3} style={{ color: "var(--color-error)" }} />
                  </span>
                  <span className="text-sm leading-relaxed" style={{ color: "var(--color-text)" }}>
                    {item}
                  </span>
                </StaggerItem>
              ))}
            </Stagger>
          ) : (
            <div
              className="text-sm leading-relaxed [&_ul]:space-y-3.5 [&_ul]:list-none [&_li]:relative [&_li]:pl-6 [&_li]:before:content-['✗'] [&_li]:before:absolute [&_li]:before:left-0 [&_li]:before:text-red-400 [&_li]:before:font-bold"
              style={{ color: "var(--color-text)" }}
              dangerouslySetInnerHTML={{ __html: exclusions }}
            />
          )}
        </Reveal>
      )}
    </div>
  </section> : null;
};
             sectionMap["pricing"] = () => pricingTiers.length > 0 ? <section id="pricing" className="py-10 sm:py-12">
  <Reveal as="h2" className="mb-2 text-2xl font-bold" style={{ color: "var(--color-secondary)" }}>{pricingHeading}</Reveal>
  <Reveal as="p" delay={0.06} className="mb-8 text-sm" style={{ color: "var(--color-text-muted)" }}>{sectionData.pricing?.description || "Per-person pricing based on group size."}</Reveal>
  {/* In the PDF export this is a plain table: square, with ruled columns. */}
  <Stagger gap={0.06} className="overflow-hidden rounded-2xl border pdf:rounded-none" style={{ borderColor: "var(--color-border)" }}>
    {/* A plain table: the booking box beside it is the one place to book, so
        the rows no longer carry a "Book Now" button each. */}
    <div className="hidden sm:grid sm:grid-cols-[1fr_auto] pdf:grid-cols-[1fr_220px]!" style={{ backgroundColor: "var(--color-surface-alt)" }}>
      <span className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider pdf:border-r pdf:border-border pdf:py-2.5 pdf:text-sm pdf:normal-case pdf:tracking-normal" style={{ color: "var(--color-secondary)" }}>Group Size</span>
      <span className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider pdf:py-2.5 pdf:text-sm pdf:normal-case pdf:tracking-normal" style={{ color: "var(--color-secondary)" }}>Price Per Person</span>
    </div>
    {pricingTiers.map((tier: any, i: number) => (
      <StaggerItem key={i} from="left" distance={16} className="flex flex-col gap-2 border-t px-5 py-4 sm:grid sm:grid-cols-[1fr_auto] sm:items-center sm:gap-0 pdf:grid-cols-[1fr_220px]! pdf:items-stretch! pdf:p-0!" style={{ borderColor: "var(--color-border)" }}>
        <div className="flex items-center justify-between sm:block pdf:border-r pdf:border-border pdf:px-5 pdf:py-2.5">
          <span className="flex items-center gap-1.5 text-sm sm:gap-1.5" style={{ color: "var(--color-text)" }}>
            <Users className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--color-primary)" }} data-pdf-hide="" />
            {tierLabel(tier.groupSize)} pax
          </span>
          {/* Show price inline on mobile, move to own cell on desktop */}
          <span className="text-right text-sm sm:hidden" style={{ color: "var(--color-text-muted)" }}>
            <span className="font-semibold" style={{ color: "var(--color-primary)" }}>
              ${tier.pricePerPerson.toLocaleString()}
            </span>
          </span>
        </div>
        <div className="flex items-center justify-end sm:px-5 pdf:py-2.5">
          <span className="hidden whitespace-nowrap text-right text-sm sm:block" style={{ color: "var(--color-text-muted)" }}>
            <span className="font-semibold" style={{ color: "var(--color-primary)" }}>
              ${tier.pricePerPerson.toLocaleString()}
            </span>
          </span>
        </div>
      </StaggerItem>
    ))}
  </Stagger>
</section> : null;
sectionMap["fixedDepartures"] = () => (fixedDepartureDays.length > 0 || customStartDates.length > 0) ? (
  <section id="fixedDepartures" className="py-10 sm:py-12" data-pdf-hide="">
    <FixDepartureTable
      treks={[{
        id: trek.id,
        title: trek.title,
        slug: trek.slug,
        categorySlug: catSlug,
        heroImage: trek.heroImage,
        minPrice,
        pricingTiers,
        weekdays: fixedDepartureDays,
        customDates: customStartDates,
      }]}
      showSortFilter
      upcomingMonths={6}
      heading={sectionData.fixedDepartures?.heading || "Fixed Departures"}
      description={sectionData.fixedDepartures?.description}
    />
  </section>
) : null;
sectionMap["addons"] = () => addons.length > 0 ? <section id="addons" className="py-10 sm:py-12">
  <Reveal as="h2" className="mb-2 text-2xl font-bold" style={{ color: "var(--color-secondary)" }}>{sectionData.addons?.heading || "Add-ons"}</Reveal>
  <Reveal as="p" delay={0.06} className="mb-8 text-sm" style={{ color: "var(--color-text-muted)" }}>{sectionData.addons?.description || "Optional extras to enhance your experience."}</Reveal>
  {/* In the PDF export this is a plain table, like Pricing above. From sm up
      the header and every row share the table's columns (subgrid), so each
      column starts at the same place in every row, header included. */}
  <Stagger gap={0.06} className="overflow-hidden rounded-2xl border sm:grid sm:grid-cols-[1fr_1.5fr_auto] pdf:grid-cols-[170px_1fr_150px]! pdf:rounded-none" style={{ borderColor: "var(--color-border)" }}>
    <div className="hidden sm:col-span-3 sm:grid sm:grid-cols-subgrid" style={{ backgroundColor: "var(--color-surface-alt)" }}>
      <span className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider pdf:border-r pdf:border-border pdf:py-2.5 pdf:text-sm pdf:normal-case pdf:tracking-normal" style={{ color: "var(--color-secondary)" }}>Add-on</span>
      <span className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider pdf:border-r pdf:border-border pdf:py-2.5 pdf:text-sm pdf:normal-case pdf:tracking-normal" style={{ color: "var(--color-secondary)" }}>Description</span>
      <span className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider pdf:py-2.5 pdf:text-sm pdf:normal-case pdf:tracking-normal" style={{ color: "var(--color-secondary)" }}>Price</span>
    </div>
    {/* From sm up a row has no side padding of its own: each cell has the
        header's px-5, so a title that wraps onto a second line keeps its
        left edge. */}
    {addons.map((addon: any, i: number) => (
      <StaggerItem key={i} from="left" distance={16} className="flex flex-col gap-1.5 border-t px-5 py-4 sm:col-span-3 sm:grid sm:grid-cols-subgrid sm:items-center sm:gap-0 sm:px-0 pdf:items-stretch! pdf:p-0!" style={{ borderColor: "var(--color-border)" }}>
        <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1 sm:block sm:self-start sm:px-5 sm:pt-1 pdf:self-stretch! pdf:border-r pdf:border-border pdf:py-2.5!">
          <span className="text-sm font-semibold" style={{ color: "var(--color-secondary)" }}>{addon.title}</span>
          {/* Mobile: price shown inline after title */}
          <span className="text-right text-sm sm:hidden" style={{ color: "var(--color-text-muted)" }}>
            <span className="font-bold" style={{ color: "var(--color-primary)" }}>
              ${addon.pricePerUnit?.toLocaleString()}
            </span>
            <span className="font-normal" style={{ color: "var(--color-text-muted)" }}> / {addon.unit || "person"}</span>
          </span>
        </div>
        {/* Description column */}
        <div className="sm:px-5 pdf:border-r pdf:border-border pdf:py-2.5">
          <span className="text-sm pdf:block" style={{ color: "var(--color-text-muted)" }}>{addon.description || "\u2014"}</span>
        </div>
        {/* Price column (desktop only) */}
        <div className="flex items-start justify-end whitespace-nowrap sm:px-5 pdf:py-2.5">
          <span className="hidden text-right text-sm sm:block" style={{ color: "var(--color-text-muted)" }}>
            <span className="font-bold" style={{ color: "var(--color-primary)" }}>
              ${addon.pricePerUnit?.toLocaleString()}
            </span>
            <span className="font-normal" style={{ color: "var(--color-text-muted)" }}> / {addon.unit || "person"}</span>
          </span>
        </div>
      </StaggerItem>
    ))}
  </Stagger>
</section> : null;
// The route map is the photo uploaded in the admin's Route Map section; with
// none, the section (and its tab in the section nav) is left out.
sectionMap["map"] = () => trek.staticMapImage ? <section id="map" className="py-10 sm:py-12">
  <Reveal className="mb-6">
    <h2 className="mb-2 text-2xl font-bold" style={{ color: "var(--color-secondary)" }}>{mapHeading}</h2>
    {sectionData.map?.description && (
      <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>{sectionData.map.description}</p>
    )}
  </Reveal>

  <Reveal from="scale" className="overflow-hidden rounded-3xl border" style={{ borderColor: "var(--color-border)" }}>
    <RouteMapImage image={trek.staticMapImage} alt={`${tripName} route map`} />
  </Reveal>
</section> : null;
sectionMap["faqs"] = () => allFaqs.length > 0 ? (
  <FAQAccordion
    items={allFaqs}
    heading={sectionData.faqs?.heading || "Frequently Asked Questions"}
    description={sectionData.faqs?.description}
    id="faqs"
    contained={false}
    className="py-10 sm:py-12"
  />
) : null;

sectionMap["reviews"] = () => {
  const approvedReviews = reviews.filter((r: any) => r.approved);
  const ratingCounts = [5, 4, 3, 2, 1].map(
    (star) => approvedReviews.filter((r: any) => r.rating === star).length
  );
  const maxCount = Math.max(...ratingCounts, 1);

  return <section id="reviews" className="py-10 sm:py-12" data-pdf-hide="">
    <Reveal as="h2" className="mb-6 text-2xl font-bold" style={{ color: "var(--color-secondary)" }}>Guest Reviews</Reveal>
    {/* Only reviews guests wrote themselves are shown (and marked up): no
        placeholder stars or counts while a trip has none. */}
    {approvedReviews.length === 0 && (
      <p className="mb-6 text-sm leading-relaxed" style={{ color: "var(--color-text-muted)" }}>
        {profiles.length > 0
          ? `No reviews of ${nameInSentence(trek.title)} on this site yet. Read what travellers say about Mardi Treks on ${profileNames(profiles)}, and if you travelled on this trip with us, you can write the first review below; every review is checked before it is published.`
          : `No reviews of ${nameInSentence(trek.title)} yet. If you travelled on it with us, you can write the first one below; every review is checked before it is published.`}
      </p>
    )}
    {approvedReviews.length === 0 && <ReviewProfileLinks profiles={profiles} className="mb-8" />}

    {avgRating > 0 && (
      <Reveal
        className="mb-8 grid grid-cols-1 gap-8 rounded-3xl border p-8 sm:grid-cols-[auto_1fr] sm:items-center"
        style={{ backgroundColor: "var(--color-surface-alt)", borderColor: "var(--color-border)" }}
      >
        <div className="flex flex-col items-center gap-2 sm:items-start sm:border-r sm:pr-8" style={{ borderColor: "var(--color-border)" }}>
          <CountUp
            value={avgRating.toFixed(1)}
            className="text-5xl font-bold leading-none tabular-nums text-secondary"
          />
          <div className="flex">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className="h-4 w-4"
                style={{
                  fill: i < Math.round(avgRating) ? "var(--color-warning)" : "var(--color-border)",
                  color: i < Math.round(avgRating) ? "var(--color-warning)" : "var(--color-border)",
                }}
              />
            ))}
          </div>
          <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>
            {approvedReviews.length} reviews
          </span>
        </div>

        <div className="space-y-1.5">
          {ratingCounts.map((count, idx) => {
            const star = 5 - idx;
            const pct = (count / maxCount) * 100;
            return (
              <div key={star} className="flex items-center gap-3">
                <span className="w-3 shrink-0 text-xs font-medium" style={{ color: "var(--color-text-muted)" }}>{star}</span>
                <Star className="h-3 w-3 shrink-0" style={{ fill: "var(--color-warning)", color: "var(--color-warning)" }} />
                <div className="h-1.5 flex-1 overflow-hidden rounded-full" style={{ backgroundColor: "var(--color-border)" }}>
                  <Reveal
                    from="grow"
                    duration={0.9}
                    delay={0.15 + idx * 0.08}
                    className="h-full origin-left rounded-full"
                    style={{ width: `${pct}%`, backgroundColor: "var(--color-warning)" }}
                  />
                </div>
                <span className="w-6 shrink-0 text-right text-xs" style={{ color: "var(--color-text-muted)" }}>{count}</span>
              </div>
            );
          })}
        </div>
      </Reveal>
    )}

    {approvedReviews.length > 0 && (
      <ReviewCarousel
        reviews={approvedReviews.map(({ id, author, rating, heading, text }: any) => ({ id, author, rating, heading, text }))}
        variant="bare"
      />
    )}
    {approvedReviews.length > 0 && <ReviewProfileLinks profiles={profiles} className="mt-6" />}

    <Reveal className="mt-8">
      <ReviewForm trekId={trek.id} />
    </Reveal>
  </section>;
};
sectionMap["gallery"] = () => trek.galleryImages?.length > 0 ? <div data-pdf-hide=""><GallerySection
                images={trek.galleryImages}
                heading={sectionData.gallery?.heading || "Gallery"}
                description={sectionData.gallery?.description}
                trekTitle={trek.title}
                className="py-10 sm:py-12"
              /></div> : null;

              // Add custom sections to the map (they have unique IDs from admin)
              for (const cs of customSections) {
                if (cs.id) {
                  sectionMap[cs.id] = () => (
                    <Reveal
                      as="section"
                      className="py-8 sm:py-10"
                      // The blog links section is left out of the PDF export.
                      data-pdf-hide={cs.data?.heading === GUIDES_HEADING ? "" : undefined}
                    >
                      <h2 className="mb-4 text-2xl font-bold" style={{ color: "var(--color-secondary)" }}>{cs.data?.heading || "Custom Section"}</h2>
                      {cs.data?.content && <div className="rich-text text-base leading-relaxed" style={{ color: "var(--color-text)" }} dangerouslySetInnerHTML={{ __html: linkedHtml.get(cs) ?? cs.data.content }} />}
                    </Reveal>
                  );
                }
              }

              // Build ordered sections list
              const ordered: React.ReactNode[] = [];
              const rendered = new Set<string>();

              // 1. Render sections in saved order (includes custom sections)
              for (const id of sectionOrderList) {
                if (sectionMap[id]) {
                  const node = sectionMap[id]();
                  if (node) {
                    ordered.push(<React.Fragment key={id}>{node}<hr className="border-t border-slate-200" /></React.Fragment>);
                    rendered.add(id);
                  }
                }
              }

              // 2. Render any remaining sections not in saved order
              for (const [id, renderFn] of Object.entries(sectionMap)) {
                if (!rendered.has(id)) {
                  const node = renderFn();
                  if (node) {
                    ordered.push(<React.Fragment key={id}>{node}<hr className="border-t border-slate-200" /></React.Fragment>);
                    rendered.add(id);
                  }
                }
              }

              // Ensure altitude section always comes right after the map section
              const mapIdx = ordered.findIndex((item) => (item as any)?.key === "map");
              const altIdx = ordered.findIndex((item) => (item as any)?.key === "altitude");
              if (mapIdx !== -1 && altIdx !== -1 && altIdx !== mapIdx + 1) {
                // Remove altitude from its current position
                const [altFragment] = ordered.splice(altIdx, 1);
                // Recalculate map index (may have shifted if altitude was before map)
                const newMapIdx = ordered.findIndex((item) => (item as any)?.key === "map");
                // Insert altitude right after map
                ordered.splice(newMapIdx + 1, 0, altFragment);
              }

              // 3. Render any custom sections without IDs (edge case)
              let customIdx = 0;
              for (const cs of customSections) {
                if (cs.id && rendered.has(cs.id)) continue;
                ordered.push(<React.Fragment key={cs.id || `custom-${customIdx++}`}>
                  <Reveal as="section" className="py-8 sm:py-10">
                    <h2 className="mb-4 text-2xl font-bold" style={{ color: "var(--color-secondary)" }}>{cs.data?.heading || "Custom Section"}</h2>
                    {cs.data?.content && <div className="rich-text text-base leading-relaxed" style={{ color: "var(--color-text)" }} dangerouslySetInnerHTML={{ __html: linkedHtml.get(cs) ?? cs.data.content }} />}
                  </Reveal>
                  <hr className="border-t border-slate-200" />
                </React.Fragment>);
              }

              return ordered;
            })()}

            {/* Contact section — always present at the end of main content */}
            <div id="contact" className="[&>section]:!px-0 [&>section>div]:!px-0" data-pdf-hide="">
              <ContactFormSection
                heading={contactHeading}
                description={contactDescription}
                infoCards={contactInfoCards}
                className="py-10 sm:py-12"
              />
            </div>

            {/* Similar Treks section — shows treks selected by admin */}
            {similarTreks.length > 0 && (
              <section id="similar-treks" className="py-10 sm:py-12" data-pdf-keep="">
                <Reveal className="mb-12 max-w-2xl pdf:mb-6">
                  <h2 className="mb-3 text-2xl font-bold tracking-tight sm:text-3xl" style={{ color: "var(--color-secondary)" }}>
                    Similar Treks
                  </h2>
                  <p className="text-sm leading-relaxed" style={{ color: "var(--color-text-muted)" }}>
                    You might also like these treks
                  </p>
                </Reveal>
                <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                  {similarTreks.map((st, i) => (
                    <Reveal key={st.id} delay={(i % 3) * 0.08} className="h-full">
                      <TrekCard
                        trek={st}
                        href={`/${st.category?.slug || catSlug}/${st.slug}`}
                      />
                    </Reveal>
                  ))}
                </div>
              </section>
            )}
          </div>
          {/* ── SIDEBAR ── One booking box for every screen: on mobile the
              grid is a single column and the box moves above the content
              (order-first); from lg it is the sticky right-hand column. It used
              to be rendered twice, once per layout, which put two booking
              widgets and two sets of prices into every trip page's HTML. */}
          <div className="order-first min-w-0 lg:order-none lg:col-span-1" data-pdf-hide="">
            <div className="space-y-6 lg:sticky lg:top-24">
              <Reveal from="right">
              <PricingCalculator
                trekSlug={trek.slug}
                basePrice={trek.price}
                duration={trek.duration}
                pricingTiers={pricingTiers}
                addons={addons}
                maxGroupSize={trek.maxGroupSize}
              />
              </Reveal>
            </div>
          </div>
        </div>
      </div>

      {/* Scroll to #itinerary / #reviews / #map etc. on load (App Router hash nav fix) */}
      <ScrollToHash />

      <SectionNav
        slug={slug}
        hasItinerary={itinerary.length > 0}
        hasInclusions={inclusions.length > 0 || exclusions.length > 0}
        hasPricing={pricingTiers.length > 0}
        hasFaqs={allFaqs.length > 0}
        hasFixedDepartures={fixedDepartureDays.length > 0 || customStartDates.length > 0}
        hasGallery={(trek.galleryImages?.length ?? 0) > 0}
        hasMap={!!trek.staticMapImage}
        sectionOrder={sectionOrderList}
      />

      <SharePdfButton {...pdfLetterhead({ fileName: `${slug}.pdf`, title: trek.title, website: SITE_URL })} />

    </GalleryProvider>
  );
}
