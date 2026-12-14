import { describe, expect, it } from "vitest";
import { stampChangedSections } from "@/lib/page-content-dates";

const now = new Date("2026-12-01T10:00:00Z");

describe("stampChangedSections", () => {
  it("dates only the sections that changed", () => {
    const before = {
      home: { heading: "Old", contentUpdatedAt: "2026-01-01T00:00:00.000Z" },
      about: { a: 1, b: { c: 2, d: 3 }, contentUpdatedAt: "2026-02-01T00:00:00.000Z" },
      contact: { heading: "Contact" },
    };
    const after: Record<string, Record<string, unknown>> = {
      home: { heading: "New" },
      about: { b: { d: 3, c: 2 }, a: 1 },
      contact: { heading: "Contact" },
      blog: { heading: "Blog" },
    };
    stampChangedSections(before, after, now);
    expect(after.home.contentUpdatedAt).toBe(now.toISOString());
    expect(after.about.contentUpdatedAt).toBe("2026-02-01T00:00:00.000Z");
    expect(after.contact).not.toHaveProperty("contentUpdatedAt");
    expect(after.blog.contentUpdatedAt).toBe(now.toISOString());
  });
});
