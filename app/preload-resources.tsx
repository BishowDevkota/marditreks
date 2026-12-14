"use client";

import ReactDOM from "react-dom";

/**
 * Preconnects to third-party origins critical for page load performance:
 * the browser begins the DNS lookup and TCP/TLS handshake for Cloudinary
 * before the first image is discovered. No `crossOrigin`: <img> requests are
 * not CORS requests, and a connection opened for those is not shared with them.
 * Mapbox is deliberately connected only when a map is opened, avoiding
 * third-party connection work on pages and devices that never use it.
 */
export function PreloadResources() {
  ReactDOM.preconnect("https://res.cloudinary.com");

  return null;
}
