import { CalendarDays } from "lucide-react";
import { PageHero } from "@/components/layout/PageHero";
import BlogSidebar from "@/components/blog/BlogSidebar";
import { Reveal } from "@/components/motion";
import { SITE_URL, serializeJsonLd } from "@/lib/seo";
import { sanitizeRichText } from "@/lib/sanitize";
import { demoteH1, injectHeadingIds, sectionContents } from "@/lib/headings";
import type { PageContent } from "@/lib/page-content";

type CmsPageData = {
  title: string;
  slug: string;
  content: string;
  heroImage: string | null;
  heroDescription: string | null;
  metaDescription: string | null;
  /** A Date from the database, or its ISO string when the page came from the cache. */
  updatedAt: Date | string;
};

/**
 * The hero photo for a page the admin has given none: the About page's, else
 * Contact's or the blog's — the site's own hero photos — so every page opens on
 * a photo like the rest of the site. Read at render, never stored on the page,
 * so the admin's page form never owns (or deletes) another page's image.
 */
export function fallbackHeroImage(pageContent: PageContent | null): string | null {
  for (const section of ["about", "contact", "blog"]) {
    const image = pageContent?.[section]?.hero?.backgroundImage;
    if (typeof image === "string" && image.trim()) return image.trim();
  }
  return null;
}

/**
 * A page from Admin → Pages: the same hero as About and Contact, then the text
 * with its contents beside it, like a blog article — the panel on the right on
 * desktop, above the text on phones. Pages with fewer than two sections have no
 * contents to list, so their text runs centred instead.
 */
export function CmsPage({
  page,
  heroImage,
  showUpdated = false,
}: {
  page: CmsPageData;
  /** The page's own hero image, or the fallback (fallbackHeroImage). */
  heroImage: string | null;
  /** Print the date it last changed — for the legal pages, where it matters. */
  showUpdated?: boolean;
}) {
  const body = sanitizeRichText(demoteH1(page.content));
  const contents = sectionContents(body);
  const hasContents = contents.length >= 2;
  const url = `${SITE_URL}/${page.slug}`;
  const description = page.metaDescription || page.heroDescription;
  const updated = new Date(page.updatedAt);
  const updatedLabel = updated.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Kathmandu",
  });

  return (
    <>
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
                  { "@type": "ListItem", position: 2, name: page.title, item: url },
                ],
              },
              {
                "@type": "WebPage",
                "@id": `${url}#page`,
                url,
                name: page.title,
                ...(description ? { description } : {}),
                dateModified: updated.toISOString(),
                isPartOf: { "@id": `${SITE_URL}/#website` },
                publisher: { "@id": `${SITE_URL}/#organization` },
              },
            ],
          }),
        }}
      />

      <PageHero
        heading={page.title}
        description={page.heroDescription}
        backgroundImage={heroImage}
        breadcrumbLabel={page.title}
      />

      <div className="mx-auto max-w-7xl px-3 py-10 pb-24 sm:px-4 sm:py-12 lg:px-6">
        {/* Reversed below lg, so the contents come before the text on phones
            and sit in the right-hand column on desktop. */}
        <div className={hasContents ? "flex flex-col-reverse gap-8 lg:grid lg:grid-cols-3 lg:gap-12" : "mx-auto max-w-3xl"}>
          <div className="min-w-0 lg:col-span-2">
            {showUpdated && (
              <p className="mb-8 inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-1.5 text-xs font-medium text-text-muted">
                <CalendarDays className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Last updated <time dateTime={updated.toISOString()}>{updatedLabel}</time>
              </p>
            )}
            <Reveal
              as="article"
              className="rich-text page-content"
              dangerouslySetInnerHTML={{ __html: injectHeadingIds(body) }}
            />
          </div>

          {hasContents && (
            <div className="lg:col-span-1">
              <div className="lg:sticky lg:top-24">
                <BlogSidebar tocItems={contents} />
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
