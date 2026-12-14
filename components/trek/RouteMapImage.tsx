"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Maximize2, Minimize2 } from "lucide-react";
import { CLOUDINARY_CLOUD_NAME } from "@/lib/cloudinary-url";

/** A map photo stored as a bare Cloudinary public ID or a full URL. */
export function routeMapImageSrc(image: string): string {
  return /^https?:\/\//i.test(image)
    ? image
    : `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/image/upload/f_auto,q_auto/${image}`;
}

/**
 * The size of the generated route maps (an A4 page: map, legend and altitude
 * chart). It only reserves space while the image loads; an uploaded map of
 * another shape is still shown whole, at its own proportions.
 */
const MAP_WIDTH = 1654;
const MAP_HEIGHT = 2339;

/**
 * The trip's route map: the image uploaded in the admin's Route Map section,
 * shown whole at full width; the button opens it full screen.
 */
export function RouteMapImage({ image, alt }: { image: string; alt: string }) {
  const [expanded, setExpanded] = useState(false);

  // Full screen: lock the page behind it, and let Escape close it.
  useEffect(() => {
    if (!expanded) return;
    const html = document.documentElement;
    const body = document.body;
    const prev = { html: html.style.overflow, body: body.style.overflow };
    html.style.setProperty("overflow", "hidden", "important");
    body.style.setProperty("overflow", "hidden", "important");
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setExpanded(false);
    window.addEventListener("keydown", onKey);
    return () => {
      html.style.overflow = prev.html;
      body.style.overflow = prev.body;
      window.removeEventListener("keydown", onKey);
    };
  }, [expanded]);

  return (
    <div className={expanded ? "fixed inset-0 z-[70] bg-black/85 p-3 sm:p-6" : "relative"}>
      <div className={`relative overflow-hidden bg-surface ${expanded ? "h-full w-full rounded-xl" : ""}`}>
        <Image
          src={routeMapImageSrc(image)}
          alt={alt}
          width={MAP_WIDTH}
          height={MAP_HEIGHT}
          sizes={expanded ? "100vw" : "(max-width: 1024px) 100vw, 900px"}
          className={expanded ? "h-full w-full object-contain" : "block h-auto w-full"}
        />
      </div>
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className={`absolute z-10 rounded-lg bg-white/90 p-2 shadow-md backdrop-blur-sm transition-colors hover:bg-white ${
          expanded ? "right-5 top-5 sm:right-8 sm:top-8" : "right-3 top-3"
        }`}
        aria-label={expanded ? "Close full-screen map" : "View map full screen"}
        data-pdf-hide=""
      >
        {expanded ? <Minimize2 className="h-4 w-4 text-slate-700" /> : <Maximize2 className="h-4 w-4 text-slate-700" />}
      </button>
    </div>
  );
}
