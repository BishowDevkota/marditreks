import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { prisma } from "@/lib/prisma";
import { getCachedOrFetch, cacheKeys, CACHE_TTL } from "@/lib/redis";
import { GreenCompassHero } from "@/components/home/GreenCompassHero";
import { FeaturedTreksSection } from "@/components/home/FeaturedTreksSection";
import { TopRatedTreks } from "@/components/home/TopRatedTreks";
import { WhyChooseUs } from "@/components/home/WhyChooseUs";
import { LatestBlogPosts } from "@/components/home/LatestBlogPosts";
import { AboutUsSection } from "@/components/home/AboutUsSection";
import { BelowFold } from "@/components/layout/BelowFold";
import { FAQAccordion } from "@/components/ui/FAQAccordion";
import { OG_LOCALE, SITE_NAME, SITE_URL, brandedTitle, ogImages, seoDescription, seoImageUrl, serializeJsonLd } from "@/lib/seo";
import { getPageContent, requirePageSection } from "@/lib/page-content";
import { reviewProfiles } from "@/lib/review-profiles";
import { heroInterval, resolveHeroSlides } from "@/lib/hero-slides";
import { ReviewProfilesSection } from "@/components/trek/ReviewProfiles";

const ReviewCarousel = dynamic(
  () => import("@/components/home/ReviewCarousel").then((m) => ({ default: m.ReviewCarousel })),
  {
    loading: () => <div className="min-h-[520px] bg-background sm:min-h-[580px]" aria-hidden="true" />,
  }
);

const ContactFormSection = dynamic(
  () => import("@/components/home/ContactFormSection").then((m) => ({ default: m.ContactFormSection })),
  {
    loading: () => <div className="min-h-[900px] bg-background sm:min-h-[760px] lg:min-h-[620px]" aria-hidden="true" />,
  }
);

// Home content is cached for 1 day and refreshed on-demand after CMS edits (revalidatePath)
export const revalidate = 86400;

export async function generateMetadata(): Promise<Metadata> {
  const [pageContent, settings] = await Promise.all([
    getPageContent(),
    getCachedOrFetch(
      cacheKeys.homeMetadata,
      () => prisma.homePageSettings.findUnique({
        where: { id: "home-settings" },
        select: { heroImage: true },
      }),
      CACHE_TTL.MODERATE
    ),
  ]);
  const home = requirePageSection<any>(pageContent, "home");
  const homeSeo: { title?: string; description?: string; keywords?: string } = home.seo || {};
  const seoTitle = homeSeo.title?.trim() || "Mardi Himal Trek & Nepal Trekking Tours";
  const socialTitle = brandedTitle(seoTitle).absolute;
  const seoDescriptionText = seoDescription(
    homeSeo.description,
    "Plan a guided Mardi Himal Trek from Pokhara and explore Nepal's Annapurna region with trusted local experts."
  );
  const heroImage = seoImageUrl(settings?.heroImage || home.hero?.backgroundImage);
  return {
    title: { absolute: socialTitle },
    description: seoDescriptionText,
    alternates: { canonical: SITE_URL },
    openGraph: {
      title: socialTitle,
      description: seoDescriptionText,
      url: SITE_URL,
      siteName: SITE_NAME,
      locale: OG_LOCALE,
      type: "website",
      images: ogImages(heroImage, SITE_NAME),
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description: seoDescriptionText,
      images: heroImage ? [heroImage] : undefined,
    },
  };
}

export default async function HomePage() {
  const [settings, pageContent] = await Promise.all([
    getCachedOrFetch(
      cacheKeys.homeSettings,
      () => prisma.homePageSettings.findUnique({
        where: { id: "home-settings" },
      }),
      CACHE_TTL.MODERATE
    ),
    getPageContent(),
  ]);
  const homeContent = requirePageSection<any>(pageContent, "home");
  const homeSeo: { title?: string; description?: string } = homeContent.seo || {};
  const homepageTitle = homeSeo.title?.trim() || "Mardi Himal Trek & Nepal Trekking Tours";
  const homepageDescription = seoDescription(
    homeSeo.description,
    "Plan a guided Mardi Himal Trek from Pokhara and explore Nepal's Annapurna region with trusted local experts."
  );

  const featuredSectionIds: string[] = settings?.featuredSectionTrekIds
    ? JSON.parse(settings.featuredSectionTrekIds)
    : [];

  // Start every independent home-page read together. This removes the
  // cache/DB waterfall that previously delayed the initial response.
  const featuredSectionPromise = featuredSectionIds.length > 0
    ? getCachedOrFetch(
      cacheKeys.featuredSectionTreks,
      () => prisma.trek.findMany({
        where: { id: { in: featuredSectionIds }, status: "published" },
        select: {
          id: true, slug: true, title: true, heroImage: true, difficulty: true,
          duration: true, price: true,
          pricingTiers: { select: { pricePerPerson: true } },
          category: { select: { slug: true } },
          reviews: { where: { approved: true }, select: { rating: true } },
        },
      }),
      CACHE_TTL.MODERATE
    )
    : Promise.resolve([]);
  const searchTreksPromise = getCachedOrFetch(
    cacheKeys.searchTreks,
    () => prisma.trek.findMany({
      where: { status: "published" },
      select: { id: true, title: true, slug: true, heroImage: true, difficulty: true, duration: true, category: { select: { slug: true } } },
      orderBy: { title: "asc" },
    }),
    CACHE_TTL.MODERATE
  );

  // Build hero content for the GreenCompassHero
  // Priority: HomePageSettings table → pageContent JSON (Page Manager form) → fallback undefined
  const pageHero = homeContent.hero || {};
  const heroPrimaryCta = settings?.heroPrimaryCtaLabel
    ? { label: settings.heroPrimaryCtaLabel, href: settings.heroPrimaryCtaHref || "/search" }
    : undefined;
  const heroSecondaryCta = settings?.heroSecondaryCtaLabel
    ? { label: settings.heroSecondaryCtaLabel, href: settings.heroSecondaryCtaHref || "/blog" }
    : undefined;
  // The carousel's photos; content saved before the carousel has one hero image.
  const heroSlides = resolveHeroSlides(pageHero.slides, settings?.heroImage || pageHero.backgroundImage);

  // Fetch latest approved reviews for the carousel
  const latestReviewsPromise = getCachedOrFetch(
    cacheKeys.latestReviews,
    () => prisma.trekReview.findMany({
      // Only trips that are still on sale: a card links to the trip it reviews.
      where: { approved: true, trek: { status: "published" } },
      orderBy: { createdAt: "desc" },
      take: 9,
      include: { trek: { select: { title: true, slug: true, category: { select: { slug: true } } } } },
    }),
    CACHE_TTL.MODERATE
  );

  const [
    featuredSectionTreks,
    allTreksForSearch,
    latestReviews,
  ] = await Promise.all([
    featuredSectionPromise,
    searchTreksPromise,
    latestReviewsPromise,
  ]);

  const profiles = reviewProfiles(pageContent);

  featuredSectionTreks.sort((a, b) => featuredSectionIds.indexOf(a.id) - featuredSectionIds.indexOf(b.id));

  // Section content from settings
  const s = settings as any;
  const featuredTreksHeading = s?.featuredTreksHeading;
  const featuredTreksDescription = s?.featuredTreksDescription;
  const topRatedTreksHeading = s?.topRatedTreksHeading;
  const topRatedTreksDescription = s?.topRatedTreksDescription;
  const reviewsHeading = s?.reviewsHeading;
  const reviewsDescription = s?.reviewsDescription;
  const blogHeading = s?.blogHeading;
  const blogDescription = s?.blogDescription;

  // Contact section
  const contactHeading = s?.contactHeading;
  const contactDescription = s?.contactDescription;
  const contactInfoCards: { title: string; description: string }[] = s?.contactInfoCards
    ? JSON.parse(s.contactInfoCards)
    : [];

  // Why Choose Us
  const whyChooseUsEnabled = s?.whyChooseUsEnabled ?? true;
  const whyChooseUsSubtitle = s?.whyChooseUsSubtitle;
  const whyChooseUsHeading = s?.whyChooseUsHeading;
  const whyChooseUsItems = s?.whyChooseUsItems
    ? JSON.parse(s.whyChooseUsItems)
    : null;
  const whyChooseUsBgImage = s?.whyChooseUsBgImage;

  // About Us / Who We Are section
  // NOTE: this resolution must stay in sync with app/(marketing)/about/page.tsx —
  // both feed the SAME <AboutUsSection /> component, so the selected trek's
  // background image must resolve identically on both pages.
  const homeAboutEnabled = s?.homeAboutEnabled ?? true;
  const homeAboutHeading = s?.homeAboutHeading;
  const homeAboutSubheading = s?.homeAboutSubheading;
  const homeAboutImage =
    s?.homeAboutImage || (pageContent as any)?.home?.aboutUs?.image || pageHero.backgroundImage;
  const homeAboutContent = s?.homeAboutContent
    ? JSON.parse(s.homeAboutContent)
    : null;
  const homeAboutData = (pageContent as any)?.home?.aboutUs || {};
  const homeAboutTrekId = homeAboutData.trekId || "";
  const homeAboutTrek = homeAboutTrekId
    ? (allTreksForSearch as any[]).find((t: any) => t.id === homeAboutTrekId)
    : (allTreksForSearch as any[]).find((t: any) => t.heroImage) || null;
  const homeAboutQuote = homeAboutData.quote || null;
  const homeAboutStats = homeAboutData.stats || null;
  const homeAboutPrimaryCta = homeAboutData.primaryCta || null;
  const homeAboutSecondaryCta = homeAboutData.secondaryCta || null;

  // FAQ section
  const faqEnabled = s?.faqEnabled ?? true;
  const faqHeading = s?.faqHeading;
  const faqDescription = s?.faqDescription;
  const faqItems = s?.faqItems
    ? JSON.parse(s.faqItems)
    : null;
  const resolvedFaqs =
    faqItems && faqItems.length > 0
      ? faqItems
      : [
          {
            question: "How difficult is the Mardi Himal Trek?",
            answer:
              "The Mardi Himal Trek is generally considered a moderate trek. It requires several consecutive days of uphill and downhill walking and reaches high altitude, so good fitness, suitable equipment and a sensible itinerary are important.",
          },
          {
            question: "How many days does the Mardi Himal Trek take?",
            answer:
              "Most Mardi Himal Trek itineraries take between 5 and 9 days, depending on the starting point, walking pace, acclimatization schedule and whether the trip begins in Pokhara or includes travel from Kathmandu.",
          },
          {
            question: "What is the highest point of the Mardi Himal Trek?",
            answer:
              "The full route can reach Mardi Himal Base Camp at approximately 4,500 metres. Some itineraries finish at the upper viewpoint at approximately 4,200 metres.",
          },
          {
            question: "What is the best time for the Mardi Himal Trek?",
            answer:
              "Spring, from March to May, and autumn, from September to November, are the most popular seasons because they usually offer more stable trekking conditions and clearer mountain views.",
          },
          {
            question: "Where does the Mardi Himal Trek start?",
            answer:
              "Mardi Himal itineraries normally start with a road transfer from Pokhara to a trailhead such as Kande, Phedi or nearby villages. The exact route depends on the itinerary selected.",
          },
        ];

  const homepageSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${SITE_URL}/#webpage`,
        url: SITE_URL,
        name: homepageTitle,
        description:
          homepageDescription,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        about: [
          { "@type": "Thing", name: "Mardi Himal Trek" },
          { "@type": "Place", name: "Annapurna Region" },
          { "@type": "City", name: "Pokhara" },
        ],
      },
      ...(faqEnabled
        ? [
            {
              "@type": "FAQPage",
              "@id": `${SITE_URL}/#faq`,
              mainEntity: resolvedFaqs.map(
                (faq: { question: string; answer: string }) => ({
                  "@type": "Question",
                  name: faq.question,
                  acceptedAnswer: { "@type": "Answer", text: faq.answer },
                })
              ),
            },
          ]
        : []),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(homepageSchema) }}
      />
      {/* Hero — the photos from Admin -> Page Manager -> Home, a carousel when there are several */}
      <GreenCompassHero
        title={settings?.heroTitle || pageHero.title || ""}
        titleHighlight={settings?.heroTitleHighlight || pageHero.titleHighlight || ""}
        description={pageHero.description}
        primaryCta={heroPrimaryCta}
        secondaryCta={heroSecondaryCta}
        slides={heroSlides}
        interval={heroInterval(pageHero.interval)}
      />

      {/* Featured Treks */}
      <BelowFold phone={3180} wide={1250}>
        <FeaturedTreksSection
          treks={JSON.parse(JSON.stringify(featuredSectionTreks))}
          heading={featuredTreksHeading}
          description={featuredTreksDescription}
        />
      </BelowFold>

      {/* Why Choose Us */}
      {whyChooseUsEnabled && (
        <BelowFold phone={1000} wide={485}>
          <WhyChooseUs
            subtitle={whyChooseUsSubtitle}
            heading={whyChooseUsHeading}
            items={whyChooseUsItems}
            bgImage={whyChooseUsBgImage}
          />
        </BelowFold>
      )}

      {/* About Us / Who We Are */}
      {homeAboutEnabled !== false && (
        <BelowFold phone={1690} wide={1090}>
          <AboutUsSection
            enabled={homeAboutEnabled}
            heading={homeAboutHeading}
            subheading={homeAboutSubheading}
            image={homeAboutImage}
            content={homeAboutContent}
            trekTitle={homeAboutTrek?.title || null}
            trekHeroImage={homeAboutTrek?.heroImage || null}
            quote={homeAboutQuote}
            stats={homeAboutStats}
            primaryCta={homeAboutPrimaryCta}
            secondaryCta={homeAboutSecondaryCta}
          />
        </BelowFold>
      )}

      {/* Top Rated Treks */}
      <BelowFold phone={1710} wide={750}>
        <TopRatedTreks
          heading={topRatedTreksHeading}
          description={topRatedTreksDescription}
        />
      </BelowFold>

      {/* Reviews: guests' own reviews once there are any; until then, links
          to the company's reviews on Tripadvisor and Google. */}
      {latestReviews.length > 0 ? (
        <BelowFold phone={800} wide={795}>
          <ReviewCarousel
            reviews={JSON.parse(JSON.stringify(latestReviews))}
            heading={reviewsHeading}
            description={reviewsDescription}
          />
        </BelowFold>
      ) : (
        profiles.length > 0 && (
          <BelowFold phone={330} wide={300}>
            <ReviewProfilesSection profiles={profiles} heading={reviewsHeading} />
          </BelowFold>
        )
      )}

      {/* FAQ Section */}
      {faqEnabled !== false && resolvedFaqs?.length > 0 && (
        <BelowFold phone={1620} wide={1440}>
          <FAQAccordion
            heading={faqHeading}
            description={faqDescription}
            items={resolvedFaqs}
            id="home-faqs"
          />
        </BelowFold>
      )}

      {/* Latest Blog Posts */}
      <BelowFold phone={2150} wide={1000}>
        <LatestBlogPosts
          heading={blogHeading}
          description={blogDescription}
        />
      </BelowFold>

      {/* Contact Form */}
      <BelowFold phone={1560} wide={880}>
        <ContactFormSection
          heading={contactHeading}
          description={contactDescription}
          infoCards={contactInfoCards}
        />
      </BelowFold>
    </>
  );
}
