/**
 * Links an article's first mention of an official body to that body's own site.
 *
 * The guides name the Department of Tourism, the Nepal Tourism Board, TAAN and
 * the NMA as the source of the rules and fees they quote, but as plain text.
 * A link to the source is what a reader checking a fee wants, and it is one of
 * the signals search engines read for trustworthy advice. Done when the page
 * renders, so every article, old and new, gets it without editing.
 *
 * The trip pages pass their overview and custom sections through it too, with
 * one shared set, so a body is linked once per page, not once per section. The
 * protected areas a trip walks through link to the body that manages them
 * (NTNC for the conservation areas) or to their UNESCO World Heritage listing.
 *
 * Only the first mention of each body is linked, never inside an existing
 * link or a heading. The URLs were checked to load over HTTPS in December 2026;
 * IPPG and the Department of Immigration are left out because their sites
 * failed certificate checks then. UNESCO's site answers scripts with a
 * Cloudflare challenge but loads in a browser, and its list URLs are permanent.
 */

type Authority = { url: string; patterns: RegExp[] };

const AUTHORITIES: Authority[] = [
  { url: "https://tourism.gov.np/", patterns: [/\bDepartment of Tourism\b/] },
  { url: "https://ntb.gov.np/", patterns: [/\bNepal Tourism Board\b/] },
  { url: "https://www.taan.org.np/", patterns: [/\bTrekking Agencies(?:'|’|&#39;|&#x27;|&rsquo;) Association of Nepal\b/, /\bTAAN\b/] },
  { url: "https://nepalmountaineering.org/", patterns: [/\bNepal Mountaineering Association\b/, /\bNMA\b/] },
  { url: "https://www.himalayanrescue.org/", patterns: [/\bHimalayan Rescue Association\b/] },
  { url: "https://dnpwc.gov.np/", patterns: [/\bDepartment of National Parks and Wildlife Conservation\b/] },
  { url: "https://www.dhm.gov.np/", patterns: [/\bDepartment of Hydrology and Meteorology\b/] },
  { url: "https://ntnc.org.np/", patterns: [/\bNational Trust for Nature Conservation\b/] },
  { url: "https://ntnc.org.np/project/annapurna-conservation-area-project-acap", patterns: [/\bAnnapurna Conservation Area\b/] },
  { url: "https://ntnc.org.np/project/manaslu-conservation-area-project-mcap", patterns: [/\bManaslu Conservation Area\b/] },
  { url: "https://whc.unesco.org/en/list/120/", patterns: [/\bSagarmatha National Park\b/] },
  { url: "https://whc.unesco.org/en/list/284/", patterns: [/\bChitwan National Park\b/] },
  // The place, not "Lumbini Province" or the cricket team "Lumbini Lions".
  { url: "https://whc.unesco.org/en/list/666/", patterns: [/\bLumbini\b(?!\s+[A-Z])/] },
];

/** Elements whose text is never linked. */
const SKIP = /^(?:a|h[1-6]|code|pre|script|style|button|summary)$/i;

/**
 * `done` holds the bodies already linked on the page: pass one set to every
 * fragment of a page that is rendered in parts.
 */
export function linkAuthorities(html: string, done: Set<string> = new Set()): string {
  if (!html) return html;
  const tokens = html.split(/(<[^>]+>)/);
  const open: string[] = [];
  // Bodies the article already links to somewhere are left as they are.
  for (const a of AUTHORITIES) if (html.includes(`href="${a.url}`) || html.includes(`href="${a.url.replace(/\/$/, "")}"`)) done.add(a.url);

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (!token) continue;
    if (token.startsWith("<")) {
      const tag = token.match(/^<\/?\s*([a-z0-9]+)/i)?.[1]?.toLowerCase();
      if (!tag || token.endsWith("/>")) continue;
      if (token.startsWith("</")) {
        const at = open.lastIndexOf(tag);
        if (at !== -1) open.splice(at);
      } else if (!/^(?:br|img|hr|input|meta|link|source|wbr)$/.test(tag)) {
        open.push(tag);
      }
      continue;
    }
    if (open.some((tag) => SKIP.test(tag))) continue;
    let text = token;
    for (const authority of AUTHORITIES) {
      if (done.has(authority.url)) continue;
      for (const pattern of authority.patterns) {
        const match = pattern.exec(text);
        if (!match) continue;
        const before = text.slice(0, match.index);
        const after = text.slice(match.index + match[0].length);
        const link = `<a href="${authority.url}" target="_blank" rel="noopener noreferrer">${match[0]}</a>`;
        text = `${before}${link}${after}`;
        done.add(authority.url);
        break;
      }
    }
    tokens[i] = text;
  }
  return tokens.join("");
}
