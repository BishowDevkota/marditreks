import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { prisma } from "@/lib/prisma";
import { SITE_URL } from "@/lib/seo";
import { readTimeMinutes } from "@/lib/read-time";
import { Search } from "lucide-react";
import { Reveal } from "@/components/motion";
import { SearchBar } from "@/components/search/SearchBar";
import { TrekCard, trekCardSelect } from "@/components/trek/TrekCard";
import { BlogCard } from "@/components/blog/BlogCard";

export const revalidate = 0;

export const metadata: Metadata = {
  title: "Search",
  description: "Search trekking packages and travel articles about Nepal. Find your perfect Himalayan adventure.",
  alternates: { canonical: `${SITE_URL}/search` },
  robots: {
    index: false,
    follow: true,
  },
  openGraph: {
    title: "Search | Mardi Treks",
    description: "Search trekking packages and travel articles about Nepal.",
  },
};

/** Where to go when a search finds nothing, or before one is made. */
const BROWSE_LINKS = [
  { label: "Treks", href: "/treks" },
  { label: "Tours", href: "/tours" },
  { label: "Climbing", href: "/climbing" },
  { label: "Activities", href: "/activities" },
  { label: "Blog", href: "/blog" },
];

function parseTags(tags: string): string[] {
  try {
    const parsed = JSON.parse(tags);
    return Array.isArray(parsed) ? parsed.filter((t): t is string => typeof t === "string") : [];
  } catch {
    return [];
  }
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

/** Title matches above excerpt/tag-only ones, as in the search bar's
 *  suggestions. The sort is stable, so each group keeps the query's order. */
function titleMatchesFirst<T extends { title: string }>(rows: T[], qLower: string): T[] {
  const rank = (row: T) => Number(!row.title.toLowerCase().includes(qLower));
  return rows.sort((a, b) => rank(a) - rank(b));
}

async function search(query: string) {
  const qLower = query.toLowerCase();
  const [trekRows, postRows] = await Promise.all([
    prisma.trek.findMany({
      where: {
        status: "published",
        title: { contains: qLower, mode: "insensitive" },
      },
      // The same fields the trip cards everywhere else are drawn from.
      select: trekCardSelect,
      orderBy: { title: "asc" },
      take: 50,
    }),
    prisma.blogPost.findMany({
      where: {
        status: "published",
        OR: [
          { title: { contains: qLower, mode: "insensitive" } },
          { excerpt: { contains: qLower, mode: "insensitive" } },
          { tags: { contains: qLower, mode: "insensitive" } },
        ],
      },
      select: {
        id: true,
        title: true,
        slug: true,
        excerpt: true,
        heroImage: true,
        tags: true,
        publishedDate: true,
        author: true,
        authorSlug: true,
        // Only to work out the read time the blog cards show.
        content: true,
      },
      orderBy: { publishedDate: "desc" },
      take: 30,
    }),
  ]);
  return {
    treks: titleMatchesFirst(trekRows, qLower),
    articles: titleMatchesFirst(postRows, qLower).map(({ content, ...post }) => ({
      ...post,
      readTime: readTimeMinutes(content),
    })),
  };
}

/** One group of results: a heading with its count, then the cards. */
function ResultSection({ id, heading, count, children }: { id: string; heading: string; count: number; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <div className="mb-6 flex items-baseline justify-between gap-4 border-b border-border pb-3">
        <h2 id={id} className="text-2xl font-bold tracking-tight text-foreground">
          {heading}
        </h2>
        <span className="text-sm text-text-muted">{plural(count, "result")}</span>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </section>
  );
}

/** Before a search, or when one finds nothing: a line of text and where to browse instead. */
function EmptyState({ heading, text }: { heading: string; text: ReactNode }) {
  return (
    <Reveal from="scale" className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
        <Search className="h-6 w-6 text-primary" aria-hidden="true" />
      </span>
      <h2 className="mt-5 text-xl font-bold text-foreground">{heading}</h2>
      <p className="mt-2 text-text-muted">{text}</p>
      <nav aria-label="Browse" className="mt-7 flex flex-wrap justify-center gap-2">
        {BROWSE_LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="rounded-full border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </Reveal>
  );
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = q?.trim() || "";
  const { treks, articles } = query ? await search(query) : { treks: [], articles: [] };
  const total = treks.length + articles.length;

  const summary = !query
    ? "Find treks, tours and travel articles."
    : total > 0
      ? `${[treks.length ? plural(treks.length, "trip") : null, articles.length ? plural(articles.length, "article") : null]
          .filter(Boolean)
          .join(" and ")} found`
      : "Nothing matched your search.";

  return (
    <main className="min-h-screen bg-background">
      <section className="border-b border-border bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {query ? <>Results for &ldquo;{query}&rdquo;</> : "Search"}
          </h1>
          <p className="mt-2 text-text-muted">{summary}</p>
          <div className="mt-6 max-w-2xl">
            {/* Keyed on the query so the box shows the new term after each search. */}
            <SearchBar key={query} initialQuery={query} autoFocus={!query} placeholder="Search treks or articles" />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-14 px-4 py-10 pb-24 sm:px-6 sm:py-14 lg:px-8">
        {treks.length > 0 && (
          <ResultSection id="trip-results" heading="Trips" count={treks.length}>
            {treks.map((trek, i) => (
              <Reveal key={trek.id} delay={(i % 3) * 0.08} className="h-full">
                <TrekCard trek={trek} href={`/${trek.category?.slug || "treks"}/${trek.slug}`} />
              </Reveal>
            ))}
          </ResultSection>
        )}

        {articles.length > 0 && (
          <ResultSection id="article-results" heading="Articles" count={articles.length}>
            {articles.map((post, i) => (
              <Reveal key={post.id} delay={(i % 3) * 0.08} className="h-full">
                <BlogCard
                  slug={post.slug}
                  title={post.title}
                  excerpt={post.excerpt}
                  heroImage={post.heroImage}
                  tags={parseTags(post.tags)}
                  date={post.publishedDate.toISOString().slice(0, 10)}
                  readTime={`${post.readTime} min read`}
                  author={post.author}
                  authorSlug={post.authorSlug}
                />
              </Reveal>
            ))}
          </ResultSection>
        )}

        {total === 0 &&
          (query ? (
            <EmptyState
              heading="No results found"
              text={<>We couldn&apos;t find a trip or article matching &ldquo;{query}&rdquo;. Try another word, or browse:</>}
            />
          ) : (
            <EmptyState heading="What are you looking for?" text="Type a trek or topic above, or browse:" />
          ))}
      </div>
    </main>
  );
}
