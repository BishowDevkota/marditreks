import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { reviewSchema } from "@/lib/validations";
import { apiRateLimit, checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, hasTrustedOrigin, rateLimitIdentifier } from "@/lib/request-security";
import { invalidateCachePattern, cacheKeys } from "@/lib/redis";

export async function POST(request: NextRequest) {
  try {
    if (!hasTrustedOrigin(request)) {
      return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
    }
    // Rate limiting by IP
    const ip = getClientIp(request);
    const rateCheck = await checkRateLimit(apiRateLimit, rateLimitIdentifier(ip));
    if (!rateCheck.success) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        {
          status: 429,
          headers: {
            "Retry-After": String(rateCheck.reset),
            "X-RateLimit-Remaining": String(rateCheck.remaining),
          },
        }
      );
    }

    const body = await request.json();

    // Validate with Zod
    const validated = reviewSchema.safeParse(body);
    if (!validated.success) {
      return NextResponse.json(
        {
          error: "Invalid review data",
          details: validated.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { trekId, author, rating, heading, text } = validated.data;

    // Verify the trek exists
    const trek = await prisma.trek.findUnique({ where: { id: trekId }, select: { id: true } });
    if (!trek) {
      return NextResponse.json({ error: "Trek not found" }, { status: 404 });
    }

    // Visitors review without an account; nothing is shown until an admin
    // approves it in Admin -> Reviews.
    const review = await prisma.trekReview.create({
      data: {
        trekId,
        author,
        rating,
        heading,
        text,
        approved: false,
      },
    });

    // Invalidate homepage cache so review stats update
    await invalidateCachePattern(cacheKeys.pattern.home);

    return NextResponse.json({ success: true, review }, { status: 201 });
  } catch (error) {
    console.error("Review submission error:", error);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
