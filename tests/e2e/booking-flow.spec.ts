import { test, expect } from "@playwright/test";

test.describe("Booking Flow", () => {
  test.describe.configure({ mode: "serial" });

  test("can browse home page and navigate to a category listing", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1").first()).toBeVisible();

    // Find and click a category link from navigation or hero
    const categoryLink = page.locator('a[href^="/trek"], a[href^="/tour"], a[href^="/climbing"]').first();
    if (await categoryLink.count() > 0) {
      const href = await categoryLink.getAttribute("href");
      await page.goto(href!);
      await expect(page).toHaveURL(new RegExp(href!));
    }
  });

  test("can view trek detail page if trek exists", async ({ page }) => {
    // Navigate to a category first, then find a trek link
    await page.goto("/treks");
    const trekLink = page.locator('a[href*="/treks/"]').first();
    if (await trekLink.count() > 0) {
      const href = await trekLink.getAttribute("href");
      await page.goto(href!);
      await expect(page).toHaveURL(new RegExp(href!));
      await expect(page.locator("h1")).toBeVisible();
    }
  });

  test("visitors have no sign-in or sign-up pages", async ({ page }) => {
    for (const path of ["/login", "/signup", "/dashboard", "/forgot-password"]) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(404);
    }
  });

  test("/admin sends signed-out visitors to /admin/login", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login$/);
    await expect(page.getByRole("heading", { name: "Admin sign in" })).toBeVisible();
  });

  test("admin login rejects a non-admin account", async ({ page }) => {
    await page.goto("/admin/login");
    await page.fill('input[name="email"]', "not-an-admin@example.com");
    await page.fill('input[name="password"]', "WrongPassword123!");
    await page.getByRole("button", { name: "Sign In" }).click();
    await expect(page.getByRole("alert")).toContainText("Invalid email or password");
    await expect(page).toHaveURL(/\/admin\/login$/);
  });

  test("booking needs no account", async ({ page }) => {
    await page.goto("/book/mardi-himal-trek");
    await expect(page).not.toHaveURL(/login/);
    await expect(page.getByText("No account needed.")).toBeVisible();
  });

  test("SEO: sitemap and robots.txt are accessible", async ({ page }) => {
    await page.goto("/robots.txt");
    await expect(page.locator("body")).toContainText("User-Agent");

    await page.goto("/sitemap.xml");
    await expect(page.locator("body")).toContainText("urlset");
  });
});
