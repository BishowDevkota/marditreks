"use client";

import { useState, useEffect } from "react";
import { ArrowUp, MessageCircle } from "lucide-react";

export function FloatingButtons() {
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [navOffset, setNavOffset] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 400);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Lift the buttons above the SectionNav on small screens (product pages)
  // while the nav is visible. On larger screens the buttons sit at the bottom,
  // alongside the centered section nav. The section nav can mount *after* this
  // component (route change / hydration), so we watch the DOM for it instead of
  // querying once on mount.
  useEffect(() => {
    let sectionNav: HTMLElement | null = null;
    let attrObserver: MutationObserver | null = null;

    const applyOffset = () => {
      if (!sectionNav) {
        setNavOffset(0);
        return;
      }
      // Desktop: keep the buttons on the bottom row, next to the centered nav.
      const isDesktop = window.matchMedia("(min-width: 1024px)").matches;
      const isHidden = sectionNav.dataset.hidden === "true";
      if (isDesktop || isHidden) {
        setNavOffset(0);
      } else {
        setNavOffset(Math.max(navHeight + 16, 88));
      }
    };

    // The nav's height as laid out, reported after layout rather than read
    // (a read during hydration would lay the whole page out there and then).
    let navHeight = 0;
    const sizeObserver = new ResizeObserver(([entry]) => {
      navHeight = entry.borderBoxSize?.[0]?.blockSize ?? entry.contentRect.height;
      applyOffset();
    });

    const watch = (nav: HTMLElement) => {
      attrObserver?.disconnect();
      sizeObserver.disconnect();
      sectionNav = nav;
      attrObserver = new MutationObserver(applyOffset);
      attrObserver.observe(nav, { attributes: true, attributeFilter: ["data-hidden"] });
      sizeObserver.observe(nav);
    };

    // React to the nav being added, removed, or replaced (hydration, route changes)
    const domObserver = new MutationObserver(() => {
      const nav = document.querySelector("nav[data-section-nav]");
      if (nav && nav !== sectionNav) {
        watch(nav as HTMLElement);
      } else if (!nav && sectionNav) {
        attrObserver?.disconnect();
        attrObserver = null;
        sizeObserver.disconnect();
        sectionNav = null;
        setNavOffset(0);
      }
    });
    domObserver.observe(document.body, { childList: true, subtree: true });

    const initial = document.querySelector("nav[data-section-nav]");
    if (initial) watch(initial as HTMLElement);

    const onResize = () => applyOffset();
    window.addEventListener("resize", onResize);

    return () => {
      domObserver.disconnect();
      sizeObserver.disconnect();
      attrObserver?.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div
      className="fixed right-4 bottom-4 z-40 flex flex-col items-center gap-3 transition-all duration-300 sm:right-6 sm:bottom-6"
      style={{ bottom: navOffset > 0 ? `${navOffset}px` : undefined }}
    >
      {/* Scroll to Top */}
      <button
        onClick={scrollToTop}
        aria-label="Scroll to top"
        tabIndex={showScrollTop ? 0 : -1}
        className={`flex h-11 w-11 items-center justify-center rounded-full bg-white text-gray-700 shadow-lg ring-1 ring-gray-200 transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:bg-gray-50 hover:shadow-xl active:scale-90 ${
          showScrollTop ? "" : "pointer-events-none translate-y-3 scale-40 opacity-0"
        }`}
      >
        <ArrowUp className="h-5 w-5" aria-hidden="true" />
      </button>

      {/* WhatsApp — pops in once the page is up, with a brief attention ring */}
      <a
        href="https://wa.me/9779864379436"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        className="arrives relative flex h-11 w-11 animate-[pop-in_0.5s_cubic-bezier(0.22,1,0.36,1)_0.8s_backwards] items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition duration-300 hover:-translate-y-0.5 hover:scale-105 hover:bg-[#22c35e] hover:shadow-xl active:scale-90"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 animate-[ring-out_2.2s_ease-out_1.6s_3] rounded-full bg-[#25D366] opacity-0 motion-reduce:animate-none"
        />
        <MessageCircle className="relative h-5 w-5" aria-hidden="true" />
      </a>
    </div>
  );
}
