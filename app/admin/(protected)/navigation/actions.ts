"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath, updateTag } from "next/cache";
import { auth } from "@/lib/auth";
import { invalidateCache, cacheKeys, nextCacheTag } from "@/lib/redis";
import { deleteFile } from "@/lib/cloudinary";

export async function updateNavigationSettings(formData: FormData) {
  const session = await auth();
  if (!session || (session.user as any).role !== "admin") throw new Error("Unauthorized");

  const navigation = JSON.parse((formData.get("navigation") as string) || "[]");
  const categoryDropdownTreks = JSON.parse((formData.get("categoryDropdownTreks") as string) || "{}");
  const logo = (formData.get("logo") as string) || null;
  const previousLogo = (formData.get("previousLogo") as string) || null;

  const topBarContent = (formData.get("topBarContent") as string) || null;

  // If the logo changed, delete the old one from Cloudinary
  if (previousLogo && previousLogo !== logo) {
    try {
      await deleteFile(previousLogo);
    } catch (err) {
      console.error("Failed to delete old logo from Cloudinary:", err);
    }
  }

  await prisma.siteSetting.upsert({
    where: { id: "site-settings" },
    update: {
      logo,
      topBarContent,
      navigation: navigation.length > 0 ? JSON.stringify(navigation) : null,
      categoryDropdownTreks: Object.keys(categoryDropdownTreks).length > 0
        ? JSON.stringify(categoryDropdownTreks)
        : null,
    },
    create: {
      id: "site-settings",
      siteName: "Mardi Treks",
      logo,
      topBarContent,
      navigation: navigation.length > 0 ? JSON.stringify(navigation) : null,
      categoryDropdownTreks: Object.keys(categoryDropdownTreks).length > 0
        ? JSON.stringify(categoryDropdownTreks)
        : null,
    },
  });

  // Drop the layout caches this save invalidates so the root layout refetches
  // them. Do NOT write the new values in directly: the root layout reads the
  // whole site-settings row (siteName, contact details, socialLinks, …) and
  // seeding the key with only the fields edited here would serve a truncated
  // row until the TTL expired. Invalidate only these two keys — NOT the full
  // layout:* pattern, which would also evict the untouched categories cache.
  await invalidateCache(cacheKeys.siteSettings);
  await invalidateCache(cacheKeys.dropdownTreks);
  updateTag(nextCacheTag(cacheKeys.siteSettings));
  updateTag(nextCacheTag(cacheKeys.dropdownTreks));

  // Categories themselves didn't change, so skip category:* invalidation.
  revalidatePath("/", "layout");
  revalidatePath("/admin/navigation");
}

