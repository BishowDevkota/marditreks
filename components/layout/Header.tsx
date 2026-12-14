"use client";

import { CLOUDINARY_CLOUD_NAME } from "@/lib/cloudinary-url";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useRef, useEffect, useCallback } from "react";
import { Mountain, Menu, X, ChevronDown, Search } from "lucide-react";
import { AnimatePresence } from "framer-motion";
import { Collapse } from "@/components/motion";
import type { NavMenu, NavMenuTrek } from "@/lib/nav-menu";
import { HeaderMegaMenu } from "./HeaderMegaMenu";

/** Width of the dropdown panel (px): one trip per line. */
const MEGA_WIDTH = 340;

interface CategoryNav {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
}

/** The dropdowns' trips, fetched once per visit (app/api/nav-menu). */
let menuRequest: Promise<NavMenu> | null = null;
function loadNavMenu(): Promise<NavMenu> {
  // v2: a flat list of trips per category. The response is cached by browsers
  // and the CDN, so the version keeps a copy grouped by region from coming back.
  menuRequest ??= fetch("/api/nav-menu?v=2")
    .then((res) => {
      if (!res.ok) throw new Error(`Menu request failed: ${res.status}`);
      return res.json() as Promise<NavMenu>;
    })
    .catch((err) => {
      // Let the next hover or tap try again.
      menuRequest = null;
      throw err;
    });
  return menuRequest;
}

export function Header({
  categories,
  siteLogo,
  navigation,
  menuCategories,
  topBarContent,
}: {
  categories?: CategoryNav[];
  siteLogo?: string | null;
  navigation?: { label: string; href: string }[];
  /** Slugs of the categories whose nav item opens a dropdown. */
  menuCategories?: string[];
  topBarContent?: string | null;
}) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [hoveredDropdown, setHoveredDropdown] = useState<string | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const pathname = usePathname();
  // Root of the sticky header — used to anchor the mega menu panel
  // and to move focus between the nav trigger and the panel.
  const headerRef = useRef<HTMLDivElement | null>(null);
  // Measured placement for the mega menu: under the open item's trigger,
  // never reaching the auth actions (right).
  const navRef = useRef<HTMLElement | null>(null);
  const authRef = useRef<HTMLDivElement | null>(null);
  const [megaBox, setMegaBox] = useState<{ left: number; width: number } | null>(null);
  // The dropdowns' trips: null until someone reaches for the menu.
  const [menu, setMenu] = useState<NavMenu | null>(null);
  const [menuFailed, setMenuFailed] = useState(false);
  const loadMenu = useCallback(() => {
    loadNavMenu().then(
      (loaded) => {
        setMenu(loaded);
        setMenuFailed(false);
      },
      () => setMenuFailed(true)
    );
  }, []);
  // Scroll tracking with hysteresis + rAF throttling.
  // Wide gap (30px to leave the top, 100px to re-enter) means a scroll
  // position hovering anywhere in between can't cause rapid toggling.
  // rAF coalesces bursts of scroll events into one state check per frame.
  const tickingRef = useRef(false);

  useEffect(() => {
    function evaluate() {
      const y = window.scrollY;
      setIsScrolled((prev) => (prev ? y > 30 : y > 100));
      tickingRef.current = false;
    }
    function handleScroll() {
      if (!tickingRef.current) {
        tickingRef.current = true;
        requestAnimationFrame(evaluate);
      }
    }
    window.addEventListener("scroll", handleScroll, { passive: true });
    evaluate();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close dropdown when hovering away
  const dropdownTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function handleDropdownEnter(href: string) {
    if (dropdownTimeoutRef.current) clearTimeout(dropdownTimeoutRef.current);
    if (!menu) loadMenu();
    setHoveredDropdown(href);
  }

  function handleDropdownLeave() {
    dropdownTimeoutRef.current = setTimeout(() => {
      setHoveredDropdown(null);
    }, 150);
  }

  // Close the mega menu and return keyboard focus to the nav trigger for
  // `href` (used by the Escape key inside the mega menu panel).
  function closeMegaMenuAndFocusTrigger(href: string) {
    setHoveredDropdown(null);
    requestAnimationFrame(() => {
      headerRef.current
        ?.querySelector<HTMLElement>(`[data-mega-trigger][data-href="${CSS.escape(href)}"]`)
        ?.focus();
    });
  }

  // Place the mega menu: MEGA_WIDTH wide, from the left edge of the open
  // item's trigger (the first nav item before one is open), moved left if it
  // would reach the header actions (search). Coordinates are relative to the
  // sticky header root, which is the panel's containing block.
  const measureMegaBox = useCallback(() => {
    const root = headerRef.current;
    const nav = navRef.current;
    if (!root || !nav) return;
    const rootRect = root.getBoundingClientRect();
    const navRect = nav.getBoundingClientRect();
    const authRect = authRef.current?.getBoundingClientRect();
    const trigger = nav.querySelector<HTMLElement>('[data-mega-trigger][aria-expanded="true"]');
    const gap = 12;
    const rightBound = authRect
      ? authRect.left - rootRect.left - gap
      : navRect.right - rootRect.left;
    const anchor = (trigger ?? nav).getBoundingClientRect().left - rootRect.left;
    const width = MEGA_WIDTH;
    const left = Math.max(0, Math.min(anchor, rightBound - width));
    setMegaBox((prev) =>
      prev && Math.abs(prev.left - left) < 1 && Math.abs(prev.width - width) < 1
        ? prev
        : { left, width }
    );
  }, []);

  // Measured when a dropdown opens (below) and whenever the viewport resizes;
  // not on mount, where it would lay the whole page out mid-hydration.
  useEffect(() => {
    window.addEventListener("resize", measureMegaBox);
    return () => window.removeEventListener("resize", measureMegaBox);
  }, [measureMegaBox]);

  // Re-measure whenever a dropdown opens so the panel is always correctly
  // placed (header height can change between expanded and compact states).
  useEffect(() => {
    if (hoveredDropdown) measureMegaBox();
  }, [hoveredDropdown, measureMegaBox]);

  // While a dropdown is open, re-measure on scroll so the panel width/left
  // track the header as it collapses from expanded (with top bar) to compact.
  // The panel's own transition then animates the change smoothly instead of
  // staying at the stale expanded-header width.
  useEffect(() => {
    if (!hoveredDropdown) return;
    let raf = 0;
    function onScroll() {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measureMegaBox);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, [hoveredDropdown, measureMegaBox]);

  // Close mobile menu on route change
  useEffect(() => {
    const timeout = setTimeout(() => {
      setIsMenuOpen(false);
      setHoveredDropdown(null);
    }, 0);
    return () => clearTimeout(timeout);
  }, [pathname]);

  // Lock background scroll while the mobile drawer is open, and let Escape close it.
  useEffect(() => {
    if (!isMenuOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setIsMenuOpen(false);
    }
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMenuOpen]);

  // Build nav items — always include published categories, merge with saved navigation
  const categoryNavItems = (categories && categories.length > 0
    ? categories.map((cat) => ({ label: cat.name, href: `/${cat.slug}` }))
    : [{ label: "Treks", href: "/treks" }]
  ) as { label: string; href: string }[];

  const extraNavItems = (navigation && navigation.length > 0
    ? navigation.filter((n: { label: string; href: string }) => !n.href.startsWith("/treks") && !categories?.some((c) => `/${c.slug}` === n.href))
    : [
        { label: "Blog", href: "/blog" },
        { label: "About", href: "/about" },
        { label: "Contact", href: "/contact" },
      ]
  ) as { label: string; href: string }[];

  const navItems = [...categoryNavItems, ...extraNavItems];

  function isNavItemActive(href: string): boolean {
    if (!pathname) return false;
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const slugOf = (href: string) => href.replace(/^\//, "");

  function hasMenu(href: string): boolean {
    return menuCategories?.includes(slugOf(href)) ?? false;
  }

  /** The trips in a nav item's dropdown; empty until the menu has loaded. */
  function menuTreks(href: string): NavMenuTrek[] {
    return menu?.[slugOf(href)] ?? [];
  }

  // The "tall, logo spans both rows" layout only ever applies when there IS
  // a top bar to share space with, only on desktop (lg+ where the top bar is
  // shown), and only while at the top of the page. Mobile always gets the
  // normal compact header — even when not scrolled. The width is left to the
  // stylesheet (every expanded style is `lg:`), so the server already sends
  // the header at its final height and nothing below it moves on load.
  const showExpanded = Boolean(topBarContent) && !isScrolled;

  const logoContent = siteLogo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/image/upload/f_auto,q_auto,w_192/${siteLogo}`}
      alt="Mardi Treks"
      width={240}
      height={160}
      decoding="async"
      className={`h-10 max-w-[140px] object-contain transition-all duration-300 ease-out ${
        showExpanded ? "lg:h-24 lg:max-w-[240px]" : ""
      }`}
    />
  ) : (
    <div className={`flex items-center gap-2 font-bold tracking-tight text-primary text-xl transition-all duration-300 ease-out ${showExpanded ? "lg:text-3xl" : ""}`}>
      <Mountain className={`h-7 w-7 transition-all duration-300 ease-out ${showExpanded ? "lg:h-10 lg:w-10" : ""}`} strokeWidth={2.25} />
      <span>Mardi Treks</span>
    </div>
  );

  // Opens the /search page. Leads the auth actions, so it sits on the right:
  // before Login / the account chip on desktop, beside the menu button on mobile.
  const searchLink = (
    <Link
      href="/search"
      title="Search"
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-surface-alt hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 lg:h-9 lg:w-9 lg:rounded-full ${
        isNavItemActive("/search") ? "text-primary" : "text-slate-600"
      }`}
    >
      <Search className="h-5 w-5" aria-hidden="true" />
      <span className="sr-only">Search treks and tours</span>
    </Link>
  );

  // Nav is absolutely centered within its row, independent of how wide the
  // logo or the auth actions are — this is what keeps it dead-center in
  // both the expanded (with top bar) and compact (scrolled) layouts.
  const desktopNav = (
    <nav ref={navRef} className="relative ml-14 hidden items-center gap-1 lg:flex">
      {navItems.map((item) => {
        const hasDropdown = hasMenu(item.href);
        const isHovered = hoveredDropdown === item.href;
        const isActive = isNavItemActive(item.href);

        if (!hasDropdown) {
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`group relative rounded-lg px-3.5 py-2 text-[14.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                isActive ? "text-primary" : "text-slate-600 hover:text-primary"
              }`}
            >
              {item.label}
              <span
                className={`pointer-events-none absolute inset-x-3 bottom-1 h-px bg-primary transition-transform duration-200 ease-out ${
                  isActive ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                }`}
              />
            </Link>
          );
        }

        return (
          <div
            key={item.href}
            className="relative"
            onMouseEnter={() => handleDropdownEnter(item.href)}
            onMouseLeave={handleDropdownLeave}
            onFocus={() => handleDropdownEnter(item.href)}
            onBlur={(e) => {
              // Keep the menu open when focus moves into the mega panel,
              // which lives under the header root rather than under this item.
              if (
                !e.currentTarget.contains(e.relatedTarget as Node) &&
                !headerRef.current?.contains(e.relatedTarget as Node)
              ) {
                handleDropdownLeave();
              }
            }}
          >
            <Link
              href={item.href}
              data-mega-trigger="true"
              data-href={item.href}
              onClick={() => setHoveredDropdown(null)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setHoveredDropdown(null);
                  // Focus the trigger link
                  (e.currentTarget as HTMLElement).focus();
                }
                if (e.key === "ArrowDown" && isHovered) {
                  e.preventDefault();
                  // Focus the first trip in the mega menu
                  headerRef.current
                    ?.querySelector<HTMLElement>("[data-mega-panel] [data-trek-link]")
                    ?.focus();
                }
              }}
              aria-expanded={isHovered}
              aria-haspopup="true"
              className={`group inline-flex items-center gap-1 rounded-lg px-3.5 py-2 text-[14.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                isActive ? "text-primary" : "text-slate-600 hover:text-primary"
              }`}
            >
              {item.label}
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${isHovered ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
              <span
                className={`pointer-events-none absolute inset-x-3 bottom-1 h-px bg-primary transition-transform duration-200 ease-out ${
                  isActive ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                }`}
              />
            </Link>
          </div>
        );
      })}
    </nav>
  );

  // Derive the single mega-menu panel from whichever nav item is hovered.
  // Only items with trips chosen for them get a panel; the rest are plain links.
  const megaItem = navItems.find((n) => n.href === hoveredDropdown) ?? null;
  const megaTreks = megaItem ? menuTreks(megaItem.href) : [];
  const megaOpen = Boolean(megaItem && megaTreks.length > 0);

  const megaMenuPanel = megaItem && megaOpen ? (
    <HeaderMegaMenu
      key="mega-menu"
      label={megaItem.label}
      href={megaItem.href}
      treks={megaTreks}
      onNavigate={() => setHoveredDropdown(null)}
      onEscape={() => closeMegaMenuAndFocusTrigger(megaItem.href)}
      pathname={pathname}
      onMouseEnter={() => handleDropdownEnter(megaItem.href)}
      onMouseLeave={handleDropdownLeave}
      left={megaBox?.left ?? 0}
      width={megaBox?.width ?? MEGA_WIDTH}
    />
  ) : null;

  const authActions = (
    <div ref={authRef} className="ml-auto flex items-center gap-4">
      {searchLink}
    </div>
  );

  const mobileMenuButton = (
    <button
      onClick={() => {
        if (!isMenuOpen) loadMenu();
        setIsMenuOpen(!isMenuOpen);
      }}
      onPointerDown={loadMenu}
      className="ml-1 -mr-2 rounded-lg p-2.5 text-slate-600 transition-colors hover:bg-surface-alt active:bg-surface-alt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 lg:hidden"
      aria-label={isMenuOpen ? "Close menu" : "Open menu"}
      aria-expanded={isMenuOpen}
      aria-controls="mobile-menu"
    >
      <span className="relative block h-6 w-6">
        {([
          [Menu, !isMenuOpen, "rotate-90"],
          [X, isMenuOpen, "-rotate-90"],
        ] as const).map(([Icon, shown, away], i) => (
          <Icon
            key={i}
            className={`absolute inset-0 h-6 w-6 transition duration-200 ${shown ? "" : `${away} scale-60 opacity-0`}`}
            aria-hidden="true"
          />
        ))}
      </span>
    </button>
  );

  return (
    <div
      ref={headerRef}
      // The pointer reaching the header is the first sign the menu is wanted.
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") loadMenu();
      }}
      data-header-root="true"
      // The top bar makes the header taller at the top of the page; the home
      // hero's height takes it into account (--header-h in globals.css).
      data-top-bar={topBarContent ? "" : undefined}
      data-pdf-hide=""
      className={`relative sticky top-0 z-50 border-b transition-all duration-300 ${
        isScrolled
          ? "border-black/5 bg-white/85 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_4px_16px_-4px_rgba(0,0,0,0.08)] backdrop-blur-md"
          : "border-transparent bg-white"
      }`}
    >
      {/* One row: logo, nav, actions. Expanded (lg+), the logo spans a second
          row above it, which holds the top bar. */}
      <div
        className={`relative mx-auto flex max-w-7xl items-center px-4 py-2.5 sm:px-6 lg:px-8 ${
          showExpanded ? "lg:grid lg:grid-cols-[auto_1fr] lg:items-stretch lg:gap-x-6 lg:py-0" : ""
        }`}
      >
        <Link
          href="/"
          // On the home page, prefetching it from itself is a wasted download
          // and parse during page load; elsewhere it prefetches as usual.
          prefetch={pathname === "/" ? false : undefined}
          className={`flex shrink-0 items-center gap-2 focus-visible:outline-none ${showExpanded ? "lg:row-span-2 lg:py-2" : ""}`}
        >
          {logoContent}
        </Link>

        {/* Top bar (announcement content) — hidden on mobile, shown from lg up */}
        {showExpanded && (
          <div className="hidden items-center justify-end border-b border-slate-100 py-1.5 lg:flex">
            <div
              className="flex flex-wrap items-center justify-end gap-x-3 gap-y-0.5 text-[11.5px] leading-relaxed text-text-muted [&_p]:my-0 [&_a]:font-medium [&_a]:text-primary [&_a]:transition-opacity [&_a]:hover:opacity-75"
              dangerouslySetInnerHTML={{ __html: topBarContent || "" }}
            />
          </div>
        )}

        <div className={`relative flex flex-1 items-center ${showExpanded ? "lg:py-3.5" : ""}`}>
          {desktopNav}
          {authActions}
          {mobileMenuButton}
        </div>
      </div>

      {/* Mega menu — full-width panel shown below the header on hover (desktop) */}
      <AnimatePresence>{megaMenuPanel}</AnimatePresence>

      {/* Mobile backdrop — dims the page and closes the drawer on tap */}
      <div
        className={`fixed inset-0 z-[55] bg-slate-900/50 backdrop-blur-[2px] transition-[opacity,visibility] duration-300 lg:hidden ${
          isMenuOpen ? "" : "invisible opacity-0"
        }`}
        onClick={() => setIsMenuOpen(false)}
        aria-hidden="true"
      />

      {/* Mobile Navigation drawer — full-screen overlay, page scroll is locked while open */}
      <div
        id="mobile-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Site navigation"
        inert={!isMenuOpen}
        className={`fixed inset-0 z-[60] flex h-[100dvh] w-screen flex-col overflow-y-auto bg-white transition-[translate,visibility] duration-450 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none lg:hidden ${
          isMenuOpen ? "" : "invisible -translate-y-full"
        }`}
      >
        <div
          className="flex shrink-0 items-center justify-between border-b border-slate-100 px-4 py-3"
          style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))" }}
        >
          <Link href="/" prefetch={pathname === "/" ? false : undefined} onClick={() => setIsMenuOpen(false)} className="flex items-center gap-2 focus-visible:outline-none">
            {siteLogo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/image/upload/f_auto,q_auto,w_192/${siteLogo}`}
                alt="Mardi Treks"
                width={240}
                height={160}
                decoding="async"
                className="h-10 max-w-[140px] object-contain"
              />
            ) : (
              <div className="flex items-center gap-2 text-xl font-bold tracking-tight text-primary">
                <Mountain className="h-7 w-7" strokeWidth={2.25} aria-hidden="true" />
                <span>Mardi Treks</span>
              </div>
            )}
          </Link>
          <button
            onClick={() => setIsMenuOpen(false)}
            className="rounded-full p-2.5 text-slate-500 transition hover:bg-surface-alt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 active:scale-90 active:rotate-90"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav
          aria-label="Mobile"
          className="flex flex-col gap-0.5 px-3 py-3"
          style={{ paddingBottom: "max(1.5rem, calc(env(safe-area-inset-bottom) + 1rem))" }}
        >
          {navItems.map((item, index) => {
            const dropdownTreks = menuTreks(item.href);
            const hasDropdown = hasMenu(item.href);
            const isOpen = hoveredDropdown === `mobile-${item.href}`;
            const isActive = isNavItemActive(item.href);

            return (
              // Rows fade down one after another each time the drawer opens.
              <div
                key={item.href}
                className={`transition-[opacity,translate] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                  isMenuOpen ? "duration-400" : "-translate-y-2.5 opacity-0 duration-100"
                }`}
                style={{ transitionDelay: isMenuOpen ? `${120 + index * 35}ms` : undefined }}
              >
                {hasDropdown ? (
                  <>
                    <div
                      className={`flex items-center justify-between rounded-xl transition-colors ${
                        isActive ? "bg-primary/5" : ""
                      }`}
                    >
                      <Link
                        href={item.href}
                        onClick={() => setIsMenuOpen(false)}
                        className={`flex-1 px-3 py-3.5 text-[15px] font-medium ${isActive ? "text-primary" : "text-slate-700"}`}
                      >
                        {item.label}
                      </Link>
                      <button
                        onClick={() => {
                          if (!isOpen && !menu) loadMenu();
                          setHoveredDropdown(isOpen ? null : `mobile-${item.href}`);
                        }}
                        aria-label={`Toggle ${item.label} submenu`}
                        aria-expanded={isOpen}
                        className="mr-1 rounded-lg p-3 text-slate-500 transition-colors hover:bg-surface-alt active:bg-surface-alt"
                      >
                        <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
                      </button>
                    </div>

                    {/* The category's trips */}
                    <Collapse open={isOpen}>
                      <div>
                        <div className="ml-4 mt-1 space-y-0.5 border-l border-slate-100 py-1 pl-3">
                          {/* Until the trip list loads, a real link rather than a
                              "Loading…" placeholder: the whole category. It is in
                              the server HTML, so search engines find it on every
                              page. */}
                          {!menu && (
                            <>
                              <Link
                                href={item.href}
                                onClick={() => setIsMenuOpen(false)}
                                className="block rounded-lg px-3 py-2.5 text-[14px] font-semibold text-primary transition-colors hover:bg-surface-alt"
                              >
                                All {item.label.toLowerCase()}
                              </Link>
                              {menuFailed && (
                                <p className="px-3 py-2.5 text-[13px] text-slate-500" role="status">
                                  The trip list could not be loaded.
                                </p>
                              )}
                            </>
                          )}
                          {dropdownTreks.map((trek) => {
                            const trekHref = `/${item.href.replace(/^\//, "")}/${trek.slug}`;
                            const isTrekActive = pathname === trekHref;
                            return (
                              <Link
                                key={trek.id}
                                href={trekHref}
                                onClick={() => {
                                  setHoveredDropdown(null);
                                  setIsMenuOpen(false);
                                }}
                                className={`block rounded-lg px-3 py-2.5 text-[14.5px] transition-colors hover:bg-surface-alt hover:text-primary ${
                                  isTrekActive ? "bg-primary/10 font-semibold text-primary" : "text-slate-600"
                                }`}
                              >
                                {trek.title}
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    </Collapse>
                  </>
                ) : (
                  <Link
                    href={item.href}
                    onClick={() => setIsMenuOpen(false)}
                    className={`block rounded-xl px-3 py-3.5 text-[15px] font-medium transition-colors hover:bg-surface-alt hover:text-primary ${
                      isActive ? "bg-primary/5 text-primary" : "text-slate-700"
                    }`}
                  >
                    {item.label}
                  </Link>
                )}
              </div>
            );
          })}

        </nav>
      </div>
    </div>
  );
}
