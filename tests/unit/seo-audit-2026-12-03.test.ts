import { describe, expect, it } from "vitest";
import { linkAuthorities } from "@/lib/authority-links";
import { articleModified } from "@/lib/article-dates";
import { publishedLicences } from "@/lib/licences";

describe("linkAuthorities", () => {
  it("links the first mention of each body only", () => {
    const html = "<p>The Department of Tourism sets the fee. The Department of Tourism also issues permits.</p>";
    const out = linkAuthorities(html);
    expect(out.match(/<a /g)).toHaveLength(1);
    expect(out).toContain('<a href="https://tourism.gov.np/" target="_blank" rel="noopener noreferrer">Department of Tourism</a> sets');
  });

  it("never links inside headings or existing links", () => {
    const html = '<h2>Nepal Tourism Board rules</h2><p><a href="/x">Nepal Tourism Board</a> and the Nepal Tourism Board office.</p>';
    const out = linkAuthorities(html);
    expect(out).toContain("<h2>Nepal Tourism Board rules</h2>");
    expect(out).toContain('<a href="/x">Nepal Tourism Board</a>');
    expect(out).toContain('the <a href="https://ntb.gov.np/" target="_blank" rel="noopener noreferrer">Nepal Tourism Board</a> office');
  });

  it("prefers the full name and falls back to the abbreviation", () => {
    expect(linkAuthorities("<p>Ask whether they are TAAN members.</p>")).toContain('href="https://www.taan.org.np/"');
    const both = linkAuthorities("<p>TAAN, the Trekking Agencies&#39; Association of Nepal, says so.</p>");
    expect(both).toContain(">Trekking Agencies&#39; Association of Nepal</a>");
    expect(both.match(/<a /g)).toHaveLength(1);
  });

  it("leaves a body the article already links to alone", () => {
    const html = '<p><a href="https://www.taan.org.np/">TAAN</a> and TAAN again.</p>';
    expect(linkAuthorities(html)).toBe(html);
  });
});

describe("articleModified", () => {
  it("reports the publication date for a save within a day of publishing", () => {
    expect(articleModified("2026-11-01T10:00:00Z", "2026-11-01T10:00:30Z")).toBe("2026-11-01T10:00:00.000Z");
  });
  it("reports the edit when it came more than a day later", () => {
    expect(articleModified("2026-11-01T10:00:00Z", "2026-11-05T09:00:00Z")).toBe("2026-11-05T09:00:00.000Z");
  });
});

describe("publishedLicences", () => {
  it("lists only the numbers that are filled in, in order", () => {
    const out = publishedLicences({ taanMembership: " 1234 ", companyRegistration: "", tourismLicence: "T-9" });
    expect(out.map((l) => [l.label, l.value])).toEqual([
      ["Tourism Licence No.", "T-9"],
      ["TAAN Member No.", "1234"],
    ]);
  });
  it("is empty for missing data", () => {
    expect(publishedLicences(undefined)).toEqual([]);
  });
});

