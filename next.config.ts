import type { NextConfig } from "next";
import { withPayload } from "@payloadcms/next/withPayload";

const isDevelopment = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    return [
      {
        source: "/contact-us",
        destination: "/contact",
        permanent: true,
      },
      {
        // llms.txt is the convention's filename; the old singular copy was
        // folded into it.
        source: "/llm.txt",
        destination: "/llms.txt",
        permanent: true,
      },
      {
        // Region pages were removed on 13 December 2026; their old URLs
        // (/treks/annapurna-region and the like) go to the full trek list.
        // No trip slug ends in "-region".
        source: "/treks/:region([a-z0-9-]+-region)",
        destination: "/treks",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "base-uri 'self'",
              "object-src 'none'",
              "frame-ancestors 'none'",
              "form-action 'self'",
              `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ""} https://js.stripe.com https://va.vercel-scripts.com`,
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob: https://res.cloudinary.com https://s3.amazonaws.com",
              "font-src 'self' data:",
              "worker-src 'self' blob:",
              // res.cloudinary.com: the admin PDF export fetches page images to embed them.
              "connect-src 'self' https://res.cloudinary.com https://*.upstash.io https://*.prisma.io https://*.sentry.io https://api.stripe.com https://s3.amazonaws.com",
              "frame-src https://js.stripe.com https://hooks.stripe.com https://www.google.com",
              "upgrade-insecure-requests",
            ].join("; "),
          },
        ],
      },
    ];
  },
  images: {
    // AVIF first: a trip page's hero (its LCP element) is 28 KB as AVIF
    // against 79 KB as WebP at the same visual quality on a phone. Browsers
    // without AVIF get WebP. Each format is encoded once per size and cached.
    formats: ["image/avif", "image/webp"],
    // 60: hero photos (components/layout/HeroPhoto.tsx).
    qualities: [60, 75],
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com", pathname: "/**" },
    ],
  },
  experimental: {
    globalNotFound: true,
    serverActions: { bodySizeLimit: "2mb" },
    // 147 prerendered pages all read from a Supabase pooler on the other side
    // of the planet from the build machine. A single transient connection blip
    // otherwise aborts the whole export ("Export encountered an error on ...,
    // exiting the build"), throwing away every page already generated. Retry
    // the individual page instead of failing the build on the first hiccup.
    staticGenerationRetryCount: 1,
  },
};

const payloadConfig = withPayload(nextConfig);

/**
 * Payload asks browsers for their colour scheme on every route (Critical-CH),
 * which makes Chrome drop the first response of a visit and request the page
 * again. Only its own admin panel reads the hint, so only /cms asks for it.
 */
const config: NextConfig = {
  ...payloadConfig,
  async headers() {
    const rules = (await payloadConfig.headers?.()) ?? [];
    return rules.map((rule) =>
      rule.headers.some(({ key }) => key === "Critical-CH") ? { ...rule, source: "/cms/:path*" } : rule
    );
  },
};

export default config;
