import { describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));
vi.mock("@upstash/redis", () => ({ Redis: class {} }));

const { nextCacheTag } = await import("@/lib/redis");

describe("nextCacheTag", () => {
  it("leaves a normal key's tag as it is", () => {
    expect(nextCacheTag("site:page-content:v3")).toMatch(/:site:page-content:v3$/);
  });

  it("keeps tags for long slug-list keys under Next.js's 256-character limit", () => {
    const slugs = Array.from({ length: 12 }, (_, i) => `a-long-blog-post-slug-number-${i}`);
    const a = nextCacheTag(`blog:cards:${slugs.join(",")}`);
    const b = nextCacheTag(`blog:cards:${slugs.reverse().join(",")}`);

    expect(a.length).toBeLessThanOrEqual(256);
    expect(b.length).toBeLessThanOrEqual(256);
    expect(a).not.toBe(b);
    expect(nextCacheTag(`blog:cards:${slugs.join(",")}`)).toBe(b);
  });
});
