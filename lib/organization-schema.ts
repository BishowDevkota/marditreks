import type { PageContent } from "@/lib/page-content";
import type { getChromeSettings } from "@/lib/nav-menu";
import { DEFAULT_OG_IMAGE, SITE_URL } from "@/lib/seo";
import { publishedLicences, type Licences } from "@/lib/licences";
import { reviewProfiles } from "@/lib/review-profiles";

type ChromeSettings = Awaited<ReturnType<typeof getChromeSettings>>;

/** "Lakeside, Pokhara, Nepal" → street, town and country for a PostalAddress. */
function postalAddress(address: string) {
  const parts = address.split(",").map((part) => part.trim()).filter(Boolean);
  if (parts.length > 1 && /^nepal$/i.test(parts[parts.length - 1])) parts.pop();
  const locality = parts.pop();
  return {
    "@type": "PostalAddress",
    ...(parts.length > 0 ? { streetAddress: parts.join(", ") } : {}),
    ...(locality ? { addressLocality: locality } : {}),
    addressCountry: "NP",
  };
}

/** Placeholder numbers such as "+977-1-4XXXXXX" must never reach structured data. */
function isRealPhone(value?: string | null): value is string {
  return !!value && !/[xX]{3,}/.test(value) && value.replace(/\D/g, "").length >= 7;
}

/** A profile URL — not a bare network homepage like "https://www.facebook.com/". */
function isProfileUrl(url: string): boolean {
  try {
    const { protocol, pathname } = new URL(url);
    return (protocol === "https:" || protocol === "http:") && pathname.replace(/\/+$/, "") !== "";
  } catch {
    return false;
  }
}

/**
 * The company as structured data (Organization / TravelAgency), from the CMS:
 * the global JSON-LD in app/layout.tsx, and the agent discovery manifest
 * (app/.well-known/ard.json) — one source, so the two always agree.
 */
export function buildOrganizationSchema(settingsData: ChromeSettings, pageContent: PageContent | null) {
  const socialUrls: string[] = (() => {
    try {
      const links = JSON.parse(settingsData?.socialLinks || "[]");
      if (!Array.isArray(links)) return [];
      return links
        .map((link) => typeof link?.url === "string" ? link.url.trim() : "")
        .filter((url) => /^https?:\/\//i.test(url));
    } catch {
      return [];
    }
  })();

  const siteName = settingsData?.siteName || "Mardi Treks";
  const siteDescription =
    settingsData?.description ||
    settingsData?.tagline ||
    "Nepal trekking and travel company.";
  const siteUrl = SITE_URL;
  const organizationId = `${siteUrl}/#organization`;

  // The published contact details live in the footer section of the CMS page
  // content; the dedicated site-setting fields win whenever they are filled in.
  // The footer's own phone field is left out on purpose: the number the site
  // actually dials is the representative's.
  const footer = (pageContent?.footer ?? {}) as {
    email?: string;
    address?: string;
    socialLinks?: { url?: string }[];
    representative?: { phone?: string };
    licences?: Licences;
    recognitions?: { href?: string }[];
  };
  // Registration and licence numbers, once entered in the admin.
  const identifiers = publishedLicences(footer.licences).map((licence) => ({
    "@type": "PropertyValue",
    name: licence.label.replace(/ No\.$/, " number"),
    value: licence.value,
    description: licence.issuer,
  }));
  const telephone = [settingsData?.phone, footer.representative?.phone].find(isRealPhone);
  const email = settingsData?.email || footer.email;
  const address = settingsData?.address || footer.address;
  // Social profiles, plus the review listings (Tripadvisor, Google Business
  // Profile) and the award badges' proof pages: all pages about this company.
  const sameAs = [
    ...new Set([
      ...socialUrls,
      ...(footer.socialLinks ?? []).map((link) => link?.url?.trim() ?? ""),
      ...reviewProfiles(pageContent).map((profile) => profile.href),
      ...(footer.recognitions ?? []).map((badge) => badge?.href?.trim() ?? ""),
    ]),
  ].filter(isProfileUrl);

  return {
    "@type": ["Organization", "TravelAgency", "LocalBusiness"],
    "@id": organizationId,
    name: siteName,
    url: siteUrl,
    description: siteDescription,
    // A stable, square, same-origin file generated from the brand mark — what
    // Google's logo guidelines ask for (crawlable, at least 112px).
    logo: { "@type": "ImageObject", url: `${siteUrl}/icon-512.png`, width: 512, height: 512 },
    image: `${siteUrl}${DEFAULT_OG_IMAGE.url}`,
    ...(address ? { address: postalAddress(address) } : {}),
    ...(telephone ? { telephone } : {}),
    ...(email ? { email } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
    ...(identifiers.length > 0 ? { identifier: identifiers } : {}),
    ...((telephone || email)
      ? {
          contactPoint: {
            "@type": "ContactPoint",
            ...(telephone ? { telephone } : {}),
            ...(email ? { email } : {}),
            contactType: "customer service",
            availableLanguage: ["English", "Nepali"],
          },
        }
      : {}),
    areaServed: {
      "@type": "Country",
      name: "Nepal",
    },
    founder: {
      "@type": "Person",
      "@id": `${siteUrl}/about/team/bishow-devkota#person`,
      name: "Bishow Devkota",
      url: `${siteUrl}/about/team/bishow-devkota`,
    },
  };
}
