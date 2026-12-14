import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCachedOrFetch, cacheKeys, CACHE_TTL } from "@/lib/redis";
import { SITE_URL, OG_LOCALE, brandedTitle, ogImages, seoDescription, seoImageUrl, serializeJsonLd } from "@/lib/seo";
import { CategoryClient } from "./category-client";
import { priceRange } from "@/lib/pricing";
import { isLegalPage } from "@/lib/legal-pages";
import { CmsPage, fallbackHeroImage } from "@/components/pages/CmsPage";
import { getPageContent } from "@/lib/page-content";
import { SearchBar } from "@/components/search/SearchBar";

/** The listing's <h1>, aimed at the search people make; the category name otherwise. */
const CATEGORY_H1: Record<string, string> = {
  treks: "Nepal Trekking Packages",
  tours: "Nepal Tour Packages",
  climbing: "Peak Climbing in Nepal",
  activities: "Adventure Activities in Nepal",
};

// Category listing is cached for 1 day and refreshed on-demand after CMS edits (revalidatePath)
export const revalidate = 86400;

export async function generateStaticParams() {
  return prisma.category.findMany({
    where: { status: "published" },
    select: { slug: true },
  }).then((categories) => categories.map(({ slug }) => ({ category: slug })));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category: slug } = await params;
  const cat = await getCachedOrFetch(
    cacheKeys.categoryBySlug(slug),
    () => prisma.category.findUnique({ where: { slug } }),
    CACHE_TTL.MODERATE
  );
  if (!cat) {
    const page = await getCachedOrFetch(
      cacheKeys.pageBySlug(slug),
      () => prisma.page.findFirst({ where: { slug, status: "published" } }),
      CACHE_TTL.MODERATE
    );
    if (!page) return { title: "Page Not Found" };

    const pageTitle = page.metaTitle || page.title;
    const pageSocialTitle = brandedTitle(pageTitle).absolute;
    const pageDescription = seoDescription(
      page.metaDescription || page.heroDescription,
      `${page.title} from Mardi Treks, your local Nepal trekking and travel company.`
    );
    const pageImage = seoImageUrl(page.ogImage || page.heroImage);
    return {
      title: { absolute: pageSocialTitle },
      description: pageDescription,
      alternates: { canonical: `${SITE_URL}/${page.slug}` },
      openGraph: {
        title: pageSocialTitle,
        description: pageDescription,
        url: `${SITE_URL}/${page.slug}`,
        siteName: "Mardi Treks",
        locale: OG_LOCALE,
        type: "website",
        images: ogImages(pageImage, page.title),
      },
      twitter: {
        card: "summary_large_image",
        title: pageSocialTitle,
        description: pageDescription,
        images: pageImage ? [pageImage] : undefined,
      },
    };
  }

  const title = cat.metaTitle || cat.name;
  const socialTitle = brandedTitle(title).absolute;
  const description = seoDescription(
    cat.metaDescription,
    `Explore ${cat.name.toLowerCase()} in Nepal with carefully planned itineraries, local guides and practical trip details from Mardi Treks.`
  );
  const categoryImage = seoImageUrl(cat.heroImage);
  return {
    title: { absolute: socialTitle },
    description,
    alternates: { canonical: `${SITE_URL}/${slug}` },
    openGraph: {
      title: socialTitle,
      description,
      url: `${SITE_URL}/${slug}`,
      siteName: "Mardi Treks",
      locale: OG_LOCALE,
      type: "website",
      images: ogImages(categoryImage, `${cat.name} in Nepal`),
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: categoryImage ? [categoryImage] : undefined,
    },
  };
}

export default async function CategoryListingPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category: catSlug } = await params;

  const category = await getCachedOrFetch(
    cacheKeys.categoryBySlug(catSlug),
    () => prisma.category.findUnique({ where: { slug: catSlug } }),
    CACHE_TTL.MODERATE
  );
  if (!category) {
    const page = await getCachedOrFetch(
      cacheKeys.pageBySlug(catSlug),
      () => prisma.page.findFirst({ where: { slug: catSlug, status: "published" } }),
      CACHE_TTL.MODERATE
    );
    if (!page) notFound();
    // Every page from Admin → Pages: the site's hero, then the text with its
    // contents alongside (components/pages/CmsPage.tsx). The legal pages also
    // print the date they last changed.
    const pageContent = page.heroImage ? null : await getPageContent().catch(() => null);
    return (
      <CmsPage
        page={page}
        heroImage={page.heroImage || fallbackHeroImage(pageContent)}
        showUpdated={isLegalPage(page.slug)}
      />
    );
  }

  // Fetch all published treks for this category once — filtering happens
  // client-side in <CategoryClient> so this route never reads searchParams and
  // can be statically revalidated every 1 day (revalidate = 86400).
  const allTreks = await getCachedOrFetch(
    cacheKeys.categoryTreksAll(category.id),
    () => prisma.trek.findMany({
      where: { status: "published", categoryId: category.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        slug: true,
        heroImage: true,
        difficulty: true,
        duration: true,
        price: true,
        pricingTiers: { select: { pricePerPerson: true } },
        reviews: { where: { approved: true }, select: { rating: true } },
      },
    }),
    CACHE_TTL.MODERATE
  );

  const avgRating = (reviews: { rating: number }[]) => {
    if (!reviews.length) return null;
    return reviews.reduce((a, r) => a + r.rating, 0) / reviews.length;
  };

  const treks = allTreks.map((t) => ({
    id: t.id,
    title: t.title,
    slug: t.slug,
    heroImage: t.heroImage,
    difficulty: t.difficulty,
    duration: t.duration,
    price: t.price,
    // Only the top of the range crosses to the client, not every tier.
    maxPrice: priceRange(t.price, t.pricingTiers).max,
    avgRating: (() => {
      const avg = avgRating(t.reviews);
      return avg !== null ? Math.round(avg * 10) / 10 : null;
    })(),
  }));

  const difficultyCounts: Record<string, number> = {};
  for (const t of allTreks) {
    difficultyCounts[t.difficulty] = (difficultyCounts[t.difficulty] || 0) + 1;
  }

  const difficulties = Object.entries(difficultyCounts).map(([value, count]) => ({
    value,
    label: value.charAt(0).toUpperCase() + value.slice(1),
    count,
  }));

  const durations = [
    { value: "1-7", label: "1-7 Days" },
    { value: "8-12", label: "8-12 Days" },
    { value: "13-16", label: "13-16 Days" },
    { value: "17+", label: "17+ Days" },
  ];

  const priceRanges = [
    { value: "0-999", label: "Under $1,000" },
    { value: "1000-1499", label: "$1,000 – $1,499" },
    { value: "1500-1999", label: "$1,500 – $1,999" },
    { value: "2000+", label: "$2,000+" },
  ];

  // The rating filter appears only once some trip has guest reviews to filter by.
  const ratingOptions = treks.some((t) => t.avgRating !== null)
    ? [
        { value: "5", label: "5 stars" },
        { value: "4", label: "4 stars & up" },
        { value: "3", label: "3 stars & up" },
        { value: "2", label: "2 stars & up" },
        { value: "1", label: "1 star & up" },
      ]
    : [];

  const categoryDescription = seoDescription(
    category.metaDescription,
    `Explore ${category.name.toLowerCase()} in Nepal with carefully planned itineraries, local guides and practical trip details from Mardi Treks.`
  );
  const categoryImage = seoImageUrl(category.heroImage);
  const categoryItems = treks.map((trek, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: trek.title,
    url: `${SITE_URL}/${catSlug}/${trek.slug}`,
    ...(trek.heroImage ? { image: seoImageUrl(trek.heroImage) } : {}),
  }));

  return (
    <>
      {/* BreadcrumbList + CollectionPage schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "BreadcrumbList",
                itemListElement: [
                  { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
                  { "@type": "ListItem", position: 2, name: category.name, item: `${SITE_URL}/${catSlug}` },
                ],
              },
              {
                "@type": "CollectionPage",
                "@id": `${SITE_URL}/${catSlug}#collection`,
                name: category.name,
                description: categoryDescription,
                image: categoryImage || undefined,
                mainEntity: { "@id": `${SITE_URL}/${catSlug}#items` },
                isPartOf: { "@id": `${SITE_URL}/#website` },
              },
              {
                "@type": "ItemList",
                "@id": `${SITE_URL}/${catSlug}#items`,
                name: `${category.name} itineraries`,
                numberOfItems: categoryItems.length,
                itemListElement: categoryItems,
              },
            ],
          }),
        }}
      />

      {/* ===== Hero ===== */}
      <section className="border-b border-border bg-background py-14 sm:py-18">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            {CATEGORY_H1[catSlug] || category.name}
          </h1>
          <nav aria-label="Breadcrumb" className="mb-3 mt-6 flex items-center justify-center gap-2 text-sm text-text-muted">
            <Link href="/" className="transition-colors hover:text-primary">Home</Link>
            <span>/</span>
            <span className="text-foreground">{category.name}</span>
          </nav>
          {category.description && (
            <p className="mx-auto mb-7 max-w-3xl text-base leading-relaxed text-text-muted">{category.description}</p>
          )}
          <div className="mx-auto max-w-xl">
            <SearchBar />
          </div>
        </div>
      </section>

      {/* ===== Main Content ===== */}
      <section className="bg-background py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

          <CategoryClient
            catSlug={catSlug}
            treks={treks}
            difficulties={difficulties}
            durations={durations}
            priceRanges={priceRanges}
            ratingOptions={ratingOptions}
          />
        </div>
      </section>
    </>
  );
}
