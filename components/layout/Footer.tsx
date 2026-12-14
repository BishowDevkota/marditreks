import React from "react";
import { CLOUDINARY_CLOUD_NAME } from "@/lib/cloudinary-url";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCachedOrFetch, cacheKeys, CACHE_TTL } from "@/lib/redis";
import {
  Mail,
  MapPin,
  Mountain,
  Phone,
  MessageCircle,
  ChevronRight,
} from "lucide-react";
import { Reveal, Stagger, StaggerItem } from "@/components/motion";
import { publishedLicences } from "@/lib/licences";
import { LEGAL_PAGES, getPublishedLegalSlugs } from "@/lib/legal-pages";
import { getNavCategories, getNavMenu, type NavMenu } from "@/lib/nav-menu";

const CLOUDINARY_BASE = `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/image/upload/`;

/**
 * Build a Cloudinary URL with auto-format & auto-quality.
 * If the source is already a full URL it's returned as-is.
 * @param src  Cloudinary public ID
 * @param w    Optional max-width (px) — avoids serving oversized raster images
 */
function imgSrc(src?: string, w?: number): string {
  const normalizedSrc = src?.trim();
  if (!normalizedSrc) return "";
  if (
    normalizedSrc.startsWith("http://") ||
    normalizedSrc.startsWith("https://") ||
    normalizedSrc.startsWith("/") ||
    normalizedSrc.startsWith("data:")
  ) {
    return normalizedSrc;
  }
  const transforms = `f_auto,q_auto${w ? `,w_${w}` : ""}`;
  return `${CLOUDINARY_BASE}${transforms}/${normalizedSrc}`;
}

function SocialIcon({ platform }: { platform: string }) {
  const className = "h-4 w-4";
  if (platform === "facebook")
    return (
      <svg className={className} viewBox="0 0 24 24" fill="currentColor">
        <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
      </svg>
    );
  if (platform === "instagram")
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="2" y="2" width="20" height="20" rx="5" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none" />
      </svg>
    );
  if (platform === "youtube")
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="2" y="5" width="20" height="14" rx="3" />
        <path d="M10 9l5 3-5 3z" fill="currentColor" stroke="none" />
      </svg>
    );
  return <span className="text-xs font-bold">𝕏</span>;
}

/** "https://www.instagram.com/marditreks/" → "@marditreks". */
function instagramHandle(url: string): string {
  const name = url.replace(/[?#].*$/, "").replace(/\/+$/, "").split("/").pop();
  return name ? `@${name}` : "Instagram";
}

/** A logo or award in the footer; `href` is its live profile or registration page. */
type BadgeItem = { name: string; src: string; href?: string };

/** Links a badge to the page that proves it, once the admin has given one. */
function BadgeLink({ item, className, style, children }: { item: BadgeItem; className: string; style?: React.CSSProperties; children: React.ReactNode }) {
  return item.href && /^https?:\/\//i.test(item.href) ? (
    <a href={item.href} target="_blank" rel="noopener noreferrer" className={className} style={style}>
      {children}
    </a>
  ) : (
    <div className={className} style={style}>
      {children}
    </div>
  );
}

export async function Footer() {
  // Started first so it runs alongside the reads below.
  const legalSlugsPromise = getPublishedLegalSlugs().catch(() => [] as string[]);
  // The header's menu, already cached: the footer offers the same trips.
  const navPromise = Promise.all([getNavCategories(), getNavMenu()]).catch(
    (): [Awaited<ReturnType<typeof getNavCategories>>, NavMenu] => [[], {}]
  );
  const latestBlogs = await getCachedOrFetch(
    cacheKeys.footerLatestBlogs,
    () => prisma.blogPost.findMany({
      where: { status: "published" },
      orderBy: { publishedDate: "desc" },
      take: 4,
      select: { title: true, slug: true },
    }),
    CACHE_TTL.YEARLY
  );

  const settings = await getCachedOrFetch(
    cacheKeys.footerSettings,
    () => prisma.siteSetting.findUnique({
      where: { id: "site-settings" },
      select: { pageContent: true, logo: true },
    }),
    CACHE_TTL.YEARLY
  );
  const siteLogo = settings?.logo || "";
  let footer: any = {};
  if (settings?.pageContent) {
    try {
      footer = JSON.parse(settings.pageContent).footer || {};
    } catch {}
  }

  const email = footer.email || "info@marditreks.com";
  const phone = footer.phone || "+977 9864379436";
  const address = footer.address || "Lakeside, Pokhara, Nepal";
  const socialLinks = footer.socialLinks && footer.socialLinks.length > 0 ? footer.socialLinks : [];
  const instagramUrl: string | undefined = socialLinks.find((link: any) => link.platform === "instagram" && link.url)?.url;
  const copyright = footer.copyright || `© ${new Date().getFullYear()} Mardi Treks. All rights reserved.`;

  // The two lines above the partner logos, written in Admin → Page Manager →
  // Footer. Left empty, nothing is shown in their place.
  const trustedBadge: string = typeof footer.trustedBadge === "string" ? footer.trustedBadge.trim() : "";
  const associatedHeading: string = typeof footer.associatedHeading === "string" ? footer.associatedHeading.trim() : "";
  const partners: BadgeItem[] = footer.partners || [];
  const companyHeading: string = footer.companyHeading || "Company";
  const activitiesHeading: string = footer.activitiesHeading || "Activities";
  // What the site sells: with a single category, its menu trips and a link to
  // all of them; with several, one link per category. Never a fixed list,
  // which pointed at /tours, /climbing and /activities after they were gone.
  const [navCategories, navMenu] = await navPromise;
  const onlyCategory = navCategories.length === 1 ? navCategories[0] : null;
  const activityLinks: { label: string; href: string }[] = onlyCategory
    ? [
        ...(navMenu[onlyCategory.slug] ?? []).map((trek) => ({ label: trek.title, href: `/${onlyCategory.slug}/${trek.slug}` })),
        { label: `All ${onlyCategory.name}`, href: `/${onlyCategory.slug}` },
      ]
    : navCategories.map((category) => ({ label: category.name, href: `/${category.slug}` }));
  const companyLinks: { label: string; href: string }[] = footer.companyLinks || [];
  const recommendedLabel: string = footer.recommendedLabel || "Recommended On:";
  const recommendedOn: BadgeItem[] = footer.recommendedOn || [];
  const followUsLabel: string = footer.followUsLabel || "Follow Us On:";
  const card1Title: string = footer.card1Title || "Mardi Treks";
  const card2Title: string = footer.card2Title || "Speak with a Representative";
  const representative: { name?: string; title?: string; avatar?: string; phone?: string; whatsapp?: string } = footer.representative || {};
  const card3Title: string = footer.card3Title || "Recognitions";
  // Only badges with an image: an empty card would read as a missing award.
  const recognitions: BadgeItem[] = (footer.recognitions || []).filter((badge: BadgeItem) => Boolean(imgSrc(badge.src, 400)));
  // The admin's own links (Page Manager → Footer), then the published legal
  // pages, unless the admin has already listed them.
  const adminBottomLinks: { label: string; href: string }[] = footer.bottomLinks || [];
  const legalSlugs = await legalSlugsPromise;
  const listed = new Set(adminBottomLinks.map((link) => String(link.href || "").replace(/\/+$/, "")));
  const bottomLinks = [
    ...adminBottomLinks,
    ...LEGAL_PAGES.filter((page) => legalSlugs.includes(page.slug) && !listed.has(`/${page.slug}`)).map((page) => ({
      label: page.label,
      href: `/${page.slug}`,
    })),
  ];
  const licences = publishedLicences(footer.licences);

  return (
    <footer
      className="below-fold relative mt-12"
      style={{ "--tall": "2140px", "--wide": "1350px" } as React.CSSProperties}
      data-pdf-hide=""
    >
      {/* ── Partners Strip ── Left out when the admin has given it neither
          labels nor partners, rather than leaving an empty band. */}
      {(trustedBadge || associatedHeading || partners.length > 0) && (
      <div className="bg-background py-14 text-center sm:py-16">
        {(trustedBadge || associatedHeading) && (
          <Stagger className="mb-8">
            {trustedBadge && (
              <StaggerItem
                as="span"
                className="mb-2 inline-block text-[11px] font-bold uppercase tracking-[0.28em]"
                style={{ color: "var(--color-primary)" }}
              >
                {trustedBadge}
              </StaggerItem>
            )}
            {/* The footer's top heading: an h2, so it follows any page's outline.
                Never rendered empty: an empty heading reads as an untitled section. */}
            {associatedHeading && (
              <StaggerItem as="h2" className="text-xl font-bold text-foreground">
                {associatedHeading}
              </StaggerItem>
            )}
          </Stagger>
        )}
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-5 px-4">
          {partners.map((partner, i) => {
            const partnerSrc = imgSrc(partner.src, 112);

            return (
              <Reveal key={partner.name} from="scale" delay={i * 0.05}>
                <BadgeLink
                  item={partner}
                  className={`group flex h-20 items-center justify-center rounded-2xl border border-border bg-surface p-3 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md ${
                    partnerSrc ? "w-20 grayscale hover:grayscale-0" : "max-w-[170px] px-4"
                  }`}
                  style={{ borderColor: "var(--color-border)" }}
                >
                  {partnerSrc ? (
                    <img
                      src={partnerSrc}
                      alt={partner.name}
                      width={56}
                      height={56}
                      loading="lazy"
                      decoding="async"
                      className="h-14 w-14 object-contain transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    // No logo uploaded for this accreditation yet — name it rather
                    // than dropping the badge from the strip entirely.
                    <span className="text-center text-xs font-semibold leading-tight text-foreground">
                      {partner.name}
                    </span>
                  )}
                </BadgeLink>
              </Reveal>
            );
          })}
        </div>
      </div>
      )}

      {/* ── Mountain Banner SVG ── */}
      <Reveal
        from="none"
        duration={1.1}
        className="pointer-events-none h-[clamp(120px,14.2vw,272px)] overflow-hidden"
        aria-hidden="true"
      >
        <img
          src="/images/footer/footer-illustrator.svg"
          alt=""
          role="presentation"
          width={1920}
          height={272}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover object-bottom"
        />
      </Reveal>

      {/* ── Footer Main ── */}
      <div
        className="relative overflow-hidden"
        // The primary green is dark enough for text on white; on this dark green
        // its accents take the vivid brand green instead.
        style={{ backgroundColor: "var(--color-footer)", "--color-primary": "var(--color-brand)" } as React.CSSProperties}
      >
        <div className="relative mx-auto max-w-7xl px-5 pb-8 pt-14 text-center sm:px-8 sm:text-left lg:px-10 lg:pt-20">
          {/* 2×2 on mobile, 4 columns on desktop */}
          <Stagger className="grid grid-cols-2 gap-x-5 gap-y-10 text-left sm:gap-x-10 sm:gap-y-12 lg:grid-cols-[1.3fr_1fr_1fr_1.2fr]">
            {/* Brand */}
            <StaggerItem className="min-w-0">
              <Link
                href="/"
                className="mb-5 inline-flex items-center gap-3"
                style={{ color: "var(--color-footer-text)" }}
              >
                {siteLogo ? (
                  <img
                    src={imgSrc(siteLogo, 384)}
                    alt="Mardi Treks"
                    width={240}
                    height={160}
                    loading="lazy"
                    decoding="async"
                    className="h-auto max-h-24 w-auto max-w-full object-contain sm:max-h-32 sm:max-w-[320px]"
                  />
                ) : (
                  <span className="inline-flex items-center gap-2 text-base font-bold sm:gap-3 sm:text-xl">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full shadow-lg sm:h-11 sm:w-11"
                      style={{
                        backgroundColor: "var(--color-footer-text)",
                        color: "var(--color-primary)",
                      }}
                    >
                      <Mountain className="h-5 w-5 sm:h-6 sm:w-6" />
                    </span>
                    <span className="leading-tight">
                      Mardi Treks
                      <small
                        className="block text-[10px] font-semibold uppercase tracking-[0.22em]"
                        style={{ color: "var(--color-primary-light)" }}
                      >
                        Trekking &amp; Travel
                      </small>
                    </span>
                  </span>
                )}
              </Link>
            </StaggerItem>

            {/* Activities */}
            <StaggerItem className="min-w-0">
              <h3
                className="relative mb-6 inline-block text-sm font-bold uppercase tracking-[0.16em]"
                style={{ color: "var(--color-footer-text)" }}
              >
                {activitiesHeading}
                <span
                  className="absolute -bottom-2 left-0 h-[2px] w-6 rounded-full"
                  style={{ backgroundColor: "var(--color-primary)" }}
                />
              </h3>
              <ul className="space-y-3.5 pt-1">
                {activityLinks.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="group inline-flex items-center gap-2 text-sm transition-colors hover:text-[var(--color-primary-light)]"
                      style={{ color: "rgba(255,255,255,0.65)" }}
                    >
                      <ChevronRight
                        className="h-3 w-3 transition-transform group-hover:translate-x-1"
                        style={{ color: "var(--color-primary)" }}
                      />
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </StaggerItem>

            {/* Company */}
            <StaggerItem className="min-w-0">
              <h3
                className="relative mb-6 inline-block text-sm font-bold uppercase tracking-[0.16em]"
                style={{ color: "var(--color-footer-text)" }}
              >
                {companyHeading}
                <span
                  className="absolute -bottom-2 left-0 h-[2px] w-6 rounded-full"
                  style={{ backgroundColor: "var(--color-primary)" }}
                />
              </h3>
              <ul className="space-y-3.5 pt-1">
                {companyLinks.map((item: any) => (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      className="group inline-flex items-center gap-2 text-sm transition-colors hover:text-[var(--color-primary-light)]"
                      style={{ color: "rgba(255,255,255,0.65)" }}
                    >
                      <ChevronRight
                        className="h-3 w-3 transition-transform group-hover:translate-x-1"
                        style={{ color: "var(--color-primary)" }}
                      />
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </StaggerItem>

            {/* Latest Blogs */}
            <StaggerItem className="min-w-0">
              <h3
                className="relative mb-6 inline-block text-sm font-bold uppercase tracking-[0.16em]"
                style={{ color: "var(--color-footer-text)" }}
              >
                Latest Blogs
                <span
                  className="absolute -bottom-2 left-0 h-[2px] w-6 rounded-full"
                  style={{ backgroundColor: "var(--color-primary)" }}
                />
              </h3>
              <ul className="space-y-3.5 pt-1">
                {latestBlogs.map((post) => (
                  <li key={post.slug}>
                    <Link
                      href={`/blog/${post.slug}`}
                      className="group inline-flex items-start gap-2 text-sm transition-colors hover:text-[var(--color-primary-light)]"
                      style={{ color: "rgba(255,255,255,0.65)" }}
                    >
                      <ChevronRight
                        className="mt-0.5 h-3 w-3 shrink-0 transition-transform group-hover:translate-x-1"
                        style={{ color: "var(--color-primary)" }}
                      />
                      <span className="line-clamp-2">{post.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </StaggerItem>
          </Stagger>

          {/* ── Recommended / Social Row ── */}
          <Reveal
            className="mt-12 flex flex-col items-center justify-center gap-6 border-t pt-6 sm:flex-row sm:flex-wrap sm:justify-between sm:gap-4"
            style={{ borderColor: "rgba(255,255,255,0.1)" }}
          >
            <div className="flex flex-col items-center gap-3 sm:flex-row sm:flex-wrap">
              <span
                className="text-xs font-semibold uppercase tracking-wide"
                style={{ color: "var(--color-footer-text)" }}
              >
                {recommendedLabel}
              </span>
              <div className="flex items-center gap-4">
                {recommendedOn.map((item) => {
                  const logoSrc = imgSrc(item.src, 150);

                  return (
                    <BadgeLink
                      key={item.name}
                      item={item}
                      className={`flex h-10 items-center justify-center rounded-md px-3 opacity-70 transition-all duration-300 hover:opacity-100 ${
                        logoSrc ? "grayscale hover:grayscale-0" : ""
                      }`}
                      style={{ backgroundColor: "rgba(255,255,255,0.06)" }}
                    >
                      {logoSrc ? (
                        <img
                          src={logoSrc}
                          alt={item.name}
                          width={150}
                          height={48}
                          loading="lazy"
                          decoding="async"
                          className="h-6 w-auto object-contain"
                        />
                      ) : (
                        <span
                          className="whitespace-nowrap text-xs font-semibold"
                          style={{ color: "var(--color-footer-text)" }}
                        >
                          {item.name}
                        </span>
                      )}
                    </BadgeLink>
                  );
                })}
              </div>
            </div>
            {socialLinks.length > 0 && (
              <div className="flex flex-col items-center gap-3 sm:flex-row sm:flex-wrap">
                <span
                  className="text-xs font-semibold uppercase tracking-wide"
                  style={{ color: "var(--color-footer-text)" }}
                >
                  {followUsLabel}
                </span>
                <div className="flex items-center gap-2">
                  {socialLinks
                    .filter((link: any) => link.url)
                    .slice(0, 4)
                    .map((link: any, index: number) => (
                      <a
                        key={index}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Mardi Treks on ${link.platform}`}
                        className="flex h-8 w-8 items-center justify-center rounded-full transition-all hover:-translate-y-0.5 hover:bg-primary"
                        style={{
                          backgroundColor: "rgba(255,255,255,0.08)",
                          color: "var(--color-footer-text)",
                        }}
                      >
                        <SocialIcon platform={link.platform} />
                      </a>
                    ))}
                </div>
              </div>
            )}
          </Reveal>

          {/* ── Info Cards ── */}
          <Stagger className={`mt-8 grid gap-5 sm:grid-cols-2 ${recognitions.length ? "lg:grid-cols-3" : ""}`}>
            {/* Card 1 — Contact Info */}
            <StaggerItem className="h-full">
              <div
                className="group flex h-full flex-col items-stretch rounded-2xl p-6 text-left transition-all duration-300 hover:-translate-y-1"
                style={{
                  backgroundColor: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.08)",
                }}
              >
                <h4
                  className="mb-4 text-sm font-bold"
                  style={{ color: "var(--color-footer-text)" }}
                >
                  {card1Title}
                </h4>
                {/* Spread over the card's height, which the tallest card in the row sets. */}
                <div className="flex flex-1 flex-col justify-between gap-3.5">
                  <div className="flex items-center gap-3 text-sm" style={{ color: "rgba(255,255,255,0.65)" }}>
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
                      style={{ backgroundColor: "rgba(255,255,255,0.08)" }}
                    >
                      <MapPin className="h-3.5 w-3.5" style={{ color: "var(--color-primary)" }} />
                    </span>
                    <span className="min-w-0 break-words">{address}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm" style={{ color: "rgba(255,255,255,0.65)" }}>
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
                      style={{ backgroundColor: "rgba(255,255,255,0.08)" }}
                    >
                      <Mail className="h-3.5 w-3.5" style={{ color: "var(--color-primary)" }} />
                    </span>
                    <span className="min-w-0 break-words">{email}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm" style={{ color: "rgba(255,255,255,0.65)" }}>
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
                      style={{ backgroundColor: "rgba(255,255,255,0.08)" }}
                    >
                      <Phone className="h-3.5 w-3.5" style={{ color: "var(--color-primary)" }} />
                    </span>
                    <span className="min-w-0 break-words">{phone}</span>
                  </div>
                  {instagramUrl && (
                    <a
                      href={instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${instagramHandle(instagramUrl)} on Instagram`}
                      className="flex items-center gap-3 text-sm text-white/65 transition-colors hover:text-[var(--color-primary-light)]"
                    >
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
                        style={{ backgroundColor: "rgba(255,255,255,0.08)", color: "var(--color-primary)" }}
                      >
                        <SocialIcon platform="instagram" />
                      </span>
                      <span className="min-w-0 break-words">{instagramHandle(instagramUrl)}</span>
                    </a>
                  )}
                </div>
              </div>
            </StaggerItem>

            {/* Card 2 — Representative */}
            <StaggerItem className="h-full">
              <div
                className="group flex h-full flex-col rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1"
                style={{
                  backgroundColor: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.08)",
                }}
                itemScope
                itemType="https://schema.org/Person"
              >
                <h4
                  className="mb-4 text-sm font-bold"
                  style={{ color: "var(--color-footer-text)" }}
                >
                  {card2Title}
                </h4>
                <meta itemProp="name" content={representative.name || "Bishow Devkota"} />
                <meta itemProp="jobTitle" content={representative.title || "Trip Consultant"} />
                {representative.phone && <meta itemProp="telephone" content={representative.phone} />}
                <div className="flex flex-1 flex-col items-center justify-center gap-3 py-2 text-center">
                  <div
                    className="h-16 w-16 overflow-hidden rounded-full shadow-md"
                    style={{ border: "2px solid var(--color-primary)" }}
                  >
                    <img
                      src={imgSrc(representative.avatar, 128) || "https://placehold.co/128x128/D97757/ffffff?text=AS&font=montserrat"}
                      alt={representative.name || "Representative"}
                      width={64}
                      height={64}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div>
                    <div className="text-sm font-semibold" style={{ color: "var(--color-footer-text)" }}>
                      {representative.name || "Representative"}
                    </div>
                    <div className="text-xs" style={{ color: "rgba(255,255,255,0.65)" }}>
                      {representative.title || ""}
                    </div>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <a
                    href={`tel:${representative.phone || phone}`}
                    className="flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition-colors hover:bg-primary"
                    style={{
                      backgroundColor: "rgba(255,255,255,0.08)",
                      color: "var(--color-footer-text)",
                    }}
                  >
                    <Phone className="h-3.5 w-3.5" />
                    Call
                  </a>
                  <a
                    href={`https://wa.me/${representative.whatsapp || "977"}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 rounded-full bg-primary py-2 text-xs font-semibold transition-colors"
                    style={{ color: "var(--color-footer-text)" }}
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Chat
                  </a>
                </div>
              </div>
            </StaggerItem>

            {/* Card 3 — Recognitions, when there are any */}
            {recognitions.length > 0 && (
            <StaggerItem className="h-full">
              <div
                className="flex h-full flex-col rounded-2xl p-6"
                style={{
                  backgroundColor: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.08)",
                }}
              >
                <h4
                  className="mb-4 text-sm font-bold"
                  style={{ color: "var(--color-footer-text)" }}
                >
                  {card3Title}
                </h4>
                <div className="flex flex-1 gap-4">
                  {recognitions.map((badge) => {
                    const badgeSrc = imgSrc(badge.src, 400);

                    return (
                      <BadgeLink
                        key={badge.src}
                        item={badge}
                        className="relative min-h-40 flex-1 overflow-hidden rounded-lg shadow-md"
                        style={{ border: "1px solid rgba(255,255,255,0.12)" }}
                      >
                        <img
                          src={badgeSrc}
                          alt={badge.name}
                          width={400}
                          height={400}
                          loading="lazy"
                          decoding="async"
                          className="absolute inset-0 h-full w-full object-contain p-3"
                        />
                      </BadgeLink>
                    );
                  })}
                </div>
              </div>
            </StaggerItem>
            )}
          </Stagger>

          {/* ── Bottom Bar ── */}
          <Reveal
            from="none"
            className="mt-8 flex flex-col items-center gap-4 border-t pt-5 text-center text-xs sm:flex-row sm:justify-between sm:text-left"
            style={{ borderColor: "rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.65)" }}
          >
            <div className="flex flex-col gap-1.5">
              <span>{copyright}</span>
              {/* Registration and licence numbers, once entered in the admin. */}
              {licences.length > 0 && (
                <span>
                  {licences.map((licence, i) => (
                    <React.Fragment key={licence.key}>
                      {i > 0 && " · "}
                      <span title={licence.issuer}>
                        {licence.label} {licence.value}
                      </span>
                    </React.Fragment>
                  ))}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-5 sm:justify-end">
              {bottomLinks.map((link: any, i: number) => (
                <React.Fragment key={i}>
                  {i > 0 && <span className="h-1 w-1 rounded-full" style={{ backgroundColor: "rgba(255,255,255,0.2)" }} />}
                  <Link
                    href={link.href}
                    className="transition-colors hover:text-[var(--color-primary-light)]"
                    style={{ color: "inherit" }}
                  >
                    {link.label}
                  </Link>
                </React.Fragment>
              ))}
            </div>
          </Reveal>
        </div>
      </div>

     
    </footer>
  );
}
