import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { SITE_URL, seoImageUrl } from "@/lib/seo";
import { articleModified } from "@/lib/article-dates";

const baseUrl = SITE_URL;

// Regenerated at least hourly; trek and blog saves also revalidate it at once.
// Without this the sitemap was a build-time snapshot: anything published after
// a deploy — or written straight to the database by the content scripts —
// never reached it, and the live file listed one blog post while six were
// published.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, treks, blogPosts, homeSettings, pageSettings, pages, teamMembers, authors] = await Promise.all([
    prisma.category.findMany({
      where: { status: "published" },
      select: { slug: true, heroImage: true, updatedAt: true },
    }),
    prisma.trek.findMany({
      where: { status: "published" },
      select: {
        slug: true,
        category: { select: { slug: true } },
        heroImage: true,
        updatedAt: true,
      },
    }),
    prisma.blogPost.findMany({
      where: { status: "published" },
      select: { slug: true, heroImage: true, ogImage: true, publishedDate: true, updatedAt: true },
    }),
    prisma.homePageSettings.findUnique({
      where: { id: "home-settings" },
      select: { heroImage: true },
    }),
    prisma.siteSetting.findUnique({
      where: { id: "site-settings" },
      select: { pageContent: true },
    }),
    prisma.page.findMany({
      where: { status: "published" },
      select: { slug: true, updatedAt: true, heroImage: true, ogImage: true },
    }),
    prisma.teamMember.findMany({
      where: { status: "published" },
      select: { slug: true, image: true, updatedAt: true },
    }),
    // Only authors who actually have a published post. An author page with no
    // articles is a thin, near-empty page — indexable, but not worth asking
    // Google to crawl, and a sitemap full of them dilutes the good URLs.
    prisma.author.findMany({
      where: { blogPosts: { some: { status: "published" } } },
      select: { slug: true, avatar: true, updatedAt: true },
    }),
  ]);

  const pageContent = (() => {
    try {
      return pageSettings?.pageContent ? JSON.parse(pageSettings.pageContent) : null;
    } catch {
      return null;
    }
  })();
  // A page's date is when its own content last changed. The settings rows are
  // saved as a whole, so their dates moved on every page whenever any one of
  // them — or the footer — was edited; a page with no date of its own says
  // nothing, which Google prefers to a date it learns to ignore.
  const sectionDate = (section: string): Date | undefined => {
    const date = new Date(pageContent?.[section]?.contentUpdatedAt ?? "");
    return Number.isNaN(date.getTime()) ? undefined : date;
  };
  const latest = (dates: (Date | undefined)[]): Date | undefined => {
    const times = dates.filter((date): date is Date => !!date).map((date) => date.getTime());
    return times.length > 0 ? new Date(Math.max(...times)) : undefined;
  };
  // An article's date moves only with a real edit (lib/article-dates.ts).
  const postDate = (post: { publishedDate: Date; updatedAt: Date }) => {
    const iso = articleModified(post.publishedDate, post.updatedAt);
    return iso ? new Date(iso) : undefined;
  };
  const blogDate = latest([sectionDate("blog"), ...blogPosts.map(postDate)]);

  // Static pages
  const staticRoutes = [
    {
      url: baseUrl,
      lastModified: sectionDate("home"),
      changeFrequency: "weekly" as const,
      priority: 1.0,
      images: [seoImageUrl(homeSettings?.heroImage || pageContent?.home?.hero?.backgroundImage)].filter(Boolean) as string[],
    },
    {
      url: `${baseUrl}/blog`,
      lastModified: blogDate,
      changeFrequency: "weekly" as const,
      priority: 0.7,
      images: [seoImageUrl(pageContent?.blog?.hero?.backgroundImage)].filter(Boolean) as string[],
    },
    {
      url: `${baseUrl}/about`,
      lastModified: sectionDate("about"),
      changeFrequency: "monthly" as const,
      priority: 0.5,
      images: [seoImageUrl(pageContent?.about?.hero?.backgroundImage)].filter(Boolean) as string[],
    },
    {
      url: `${baseUrl}/contact`,
      // The page prints the footer's contact details too, so either one
      // changing changes the page.
      lastModified: latest([sectionDate("contact"), sectionDate("footer")]),
      changeFrequency: "monthly" as const,
      priority: 0.5,
      images: [seoImageUrl(pageContent?.contact?.hero?.backgroundImage)].filter(Boolean) as string[],
    },
  ];

  // Category listing pages (e.g., /treks, /tour, /climbing)
  const categoryRoutes = categories.map((cat) => ({
    url: `${baseUrl}/${cat.slug}`,
    lastModified: cat.updatedAt,
    changeFrequency: "weekly" as const,
    priority: 0.9,
    images: [seoImageUrl(cat.heroImage)].filter(Boolean) as string[],
  }));

  // Product detail pages (e.g., /treks/everest-base-camp). The per-trek
  // /fix-departure pages are left out on purpose: they are noindex (each one
  // repeats its product page's departure table), and a sitemap should list
  // only URLs meant for the index.
  const trekRoutes = treks.map((trek) => ({
    url: `${baseUrl}/${trek.category?.slug || "treks"}/${trek.slug}`,
    lastModified: trek.updatedAt,
    changeFrequency: "weekly" as const,
    priority: 0.8,
    images: [seoImageUrl(trek.heroImage)].filter(Boolean) as string[],
  }));

  // Blog routes
  const blogRoutes = blogPosts.map((post) => ({
    url: `${baseUrl}/blog/${post.slug}`,
    lastModified: postDate(post),
    changeFrequency: "monthly" as const,
    priority: 0.6,
    images: [seoImageUrl(post.ogImage || post.heroImage)].filter(Boolean) as string[],
  }));

  const reservedSlugs = new Set([
    "about", "contact", "blog", "search", "admin", "dashboard", "api", "author", "book", "payment",
  ]);
  const categorySlugs = new Set(categories.map((category) => category.slug));
  const pageRoutes = pages
    .filter((page) => !reservedSlugs.has(page.slug) && !categorySlugs.has(page.slug))
    .map((page) => ({
      url: `${baseUrl}/${page.slug}`,
      lastModified: page.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.6,
      images: [seoImageUrl(page.ogImage || page.heroImage)].filter(Boolean) as string[],
    }));

  // Team bios (/about/team/[slug]) and author archives (/author/[slug]) are
  // public, indexable pages rendered by real routes, but nothing here listed
  // them — so they were discoverable only by internal link. Both carry E-E-A-T
  // signals (named people behind the trips and the articles), which is exactly
  // the kind of page worth surfacing to Google explicitly.
  const teamRoutes = teamMembers.map((member) => ({
    url: `${baseUrl}/about/team/${member.slug}`,
    lastModified: member.updatedAt,
    changeFrequency: "monthly" as const,
    priority: 0.4,
    images: [seoImageUrl(member.image)].filter(Boolean) as string[],
  }));

  const authorRoutes = authors.map((author) => ({
    url: `${baseUrl}/author/${author.slug}`,
    lastModified: author.updatedAt,
    changeFrequency: "monthly" as const,
    priority: 0.4,
    images: [seoImageUrl(author.avatar)].filter(Boolean) as string[],
  }));

  return [
    ...staticRoutes,
    ...categoryRoutes,
    ...trekRoutes,
    ...blogRoutes,
    ...pageRoutes,
    ...teamRoutes,
    ...authorRoutes,
  ];
}
