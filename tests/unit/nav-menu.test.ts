import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/redis", () => ({ cacheKeys: {}, CACHE_TTL: {}, getCachedOrFetch: vi.fn() }));

import { buildNavMenu, parseDropdownTreks } from "@/lib/nav-menu";

const categories = [{ slug: "treks" }, { slug: "tours" }];
const trek = (id: string) => ({ id, title: `Trek ${id}`, slug: `trek-${id}` });

describe("buildNavMenu", () => {
  it("lists each category's chosen trips in the order they were chosen", () => {
    const menu = buildNavMenu(categories, { treks: ["c", "a", "b"] }, [trek("a"), trek("b"), trek("c")]);
    expect(menu.treks.map((t) => t.slug)).toEqual(["trek-c", "trek-a", "trek-b"]);
  });

  it("skips trips that are gone or unpublished and leaves out categories with nothing chosen", () => {
    const menu = buildNavMenu(categories, { treks: ["a", "gone"], tours: [] }, [trek("a")]);
    expect(menu).toEqual({ treks: [{ id: "a", title: "Trek a", slug: "trek-a" }] });
  });
});

describe("parseDropdownTreks", () => {
  it("reads the saved lists and survives bad data", () => {
    expect(parseDropdownTreks('{"treks":["a"],"x":1}')).toEqual({ treks: ["a"] });
    expect(parseDropdownTreks("[]")).toEqual({});
    expect(parseDropdownTreks("not json")).toEqual({});
    expect(parseDropdownTreks(null)).toEqual({});
  });
});
