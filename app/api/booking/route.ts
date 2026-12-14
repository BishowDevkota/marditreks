import { NextRequest, NextResponse } from "next/server";
import { after } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createBookingSchema } from "@/lib/validations";
import { bookingRateLimit, checkRateLimit } from "@/lib/rate-limit";
import { sendBookingNotification, sendBookingReceivedEmail } from "@/lib/email";
import { getPriceForGroupSize } from "@/lib/pricing";
import { getClientIp, hasTrustedOrigin, rateLimitIdentifier } from "@/lib/request-security";
import { invalidateCachePattern, cacheKeys } from "@/lib/redis";

export async function POST(request: NextRequest) {
  try {
    if (!hasTrustedOrigin(request)) {
      return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
    }
    // Rate limiting by IP
    const ip = getClientIp(request);
    const rateCheck = await checkRateLimit(bookingRateLimit, rateLimitIdentifier(ip));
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

    // Validate input with Zod
    const validated = createBookingSchema.safeParse(body);
    if (!validated.success) {
      return NextResponse.json(
        {
          error: "Invalid booking data",
          details: validated.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const {
      trekSlug,
      startDate,
      groupSize,
      addons,
      specialRequests,
      travelers,
    } = validated.data;

    // Validate start date is not in the past
    const parsedDate = new Date(startDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (parsedDate < today) {
      return NextResponse.json(
        { error: "Start date cannot be in the past" },
        { status: 400 }
      );
    }

    // Fetch the actual trek to validate against trek-specific constraints
    // ⚠️ SECURITY: Price and duration are loaded from the server-side trek record,
    // NOT from the client request. This prevents price-tampering attacks.
    // Only trips on sale can be booked: a retired trip keeps its row (and its
    // old prices) for the record, not for new bookings.
    const trek = await prisma.trek.findUnique({
      where: { slug: trekSlug, status: "published" },
      select: {
        id: true,
        title: true,
        price: true,
        duration: true,
        maxGroupSize: true,
        pricingTiers: { orderBy: { groupSize: "asc" } },
        addons: true,
      },
    });
    if (!trek) {
      return NextResponse.json(
        { error: "Trek not found" },
        { status: 404 }
      );
    }

    // Use server-side price and duration — NEVER trust client values.
    // trek.price is only the base/headline rate; a trek with pricing tiers
    // charges per group size, which is what the calculator and the booking page
    // quote. Charging trek.price here silently wrote a different total to the
    // database than the customer agreed to on screen.
    const serverTrekPrice = trek.price;
    const serverTrekDuration = trek.duration;
    const serverTrekTitle = trek.title;

    // Validate group size doesn't exceed max group size — derive from pricing tiers
    // to keep in sync with the UI calculator and the admin-configured tiers.
    const effectiveMaxGroupSize = trek.pricingTiers?.length
      ? Math.max(
          ...trek.pricingTiers.map((t) => {
            const parts = t.groupSize.match(/(\d+)\s*-\s*(\d+)/);
            if (parts) return parseInt(parts[2]);
            const single = t.groupSize.match(/(\d+)/);
            return single ? parseInt(single[1]) : 0;
          })
        )
      : trek.maxGroupSize;
    if (groupSize > effectiveMaxGroupSize) {
      return NextResponse.json(
        {
          error: `Maximum ${effectiveMaxGroupSize} travelers allowed for this trek`,
        },
        { status: 400 }
      );
    }

    // Validate addon prices against server-side addon records
    const serverAddons: Array<{ title: string; pricePerUnit: number }> = (() => {
      try {
        return trek.addons ? JSON.parse(trek.addons) : [];
      } catch {
        return [];
      }
    })();

    const addonsTotal = (addons || []).reduce((sum: number, a: any) => {
      const serverAddon = serverAddons.find(
        (sa) => sa.title === a.title && sa.pricePerUnit === a.pricePerUnit
      );
      if (!serverAddon) {
        throw new Error(`Invalid add-on: "${a.title}" does not match server records`);
      }
      return sum + a.qty * serverAddon.pricePerUnit;
    }, 0);

    const pricePerPerson = getPriceForGroupSize(
      trek.pricingTiers,
      groupSize,
      serverTrekPrice
    );
    const totalPrice = pricePerPerson * groupSize + addonsTotal;

    // Check availability (Prisma read, could also check Payload CMS date)
    // Check TrekAvailability table
    const availability = await prisma.trekAvailability.findUnique({
      where: {
        trekSlug_startDate: {
          trekSlug,
          startDate: new Date(startDate),
        },
      },
    });

    if (availability) {
      const seatsAvailable = availability.seatsTotal - availability.seatsBooked;
      if (seatsAvailable < groupSize) {
        return NextResponse.json(
          {
            error: `Only ${seatsAvailable} seat(s) available for this date`,
          },
          { status: 409 }
        );
      }
    }

    // Visitors have no accounts: every booking is a guest booking, identified
    // by the lead traveller's details and linked to a CRM contact below.
    const booking = await prisma.$transaction(async (tx) => {
      const leadTraveler = travelers[0];

      // Create the booking
      const newBooking = await tx.booking.create({
        data: {
          userId: null,
          trekSlug,
          trekTitle: serverTrekTitle,
          trekPrice: pricePerPerson,
          trekDuration: serverTrekDuration,
          startDate: new Date(startDate),
          groupSize,
          totalPrice,
          addons: addons && addons.length > 0 ? JSON.stringify(addons) : null,
          specialRequests: specialRequests || null,
          status: "PENDING_REVIEW",
          travelerDetails: {
            create: travelers.map((t) => ({
              fullName: t.fullName,
              email: t.email,
              phone: t.phone,
              nationality: t.nationality,
              emergencyContact: t.emergencyContact || null,
              age: t.age || null,
            })),
          },
        },
        include: {
          travelerDetails: true,
        },
      });

      // Update or create availability counter
      if (availability) {
        await tx.trekAvailability.update({
          where: { id: availability.id },
          data: {
            seatsBooked: availability.seatsBooked + groupSize,
          },
        });
      }

      await tx.crmContact.create({
        data: {
          name: leadTraveler.fullName,
          email: leadTraveler.email,
          phone: leadTraveler.phone,
          country: leadTraveler.nationality,
          source: "guest_booking",
          type: "customer",
          status: "active",
          lastContactedAt: new Date(),
        },
      });

      return newBooking;
    });

    // Send email notification without holding up the response. `after()` is
    // what makes that safe: a bare floating promise is not guaranteed to run to
    // completion, because the serverless function can be frozen or torn down
    // the moment the response is sent — so the SMTP send could be started
    // and then abandoned, and the booking alert would never reach the inbox.
    after(async () => {
      const customer = {
        name: travelers[0].fullName,
        email: travelers[0].email,
      };
      if (customer) {
        const adminNotification = sendBookingNotification({
          customerName: customer.name || "Unknown",
          customerEmail: customer.email,
          trekTitle: serverTrekTitle,
          startDate,
          travelers: travelers.map((t) => ({
            fullName: t.fullName,
            email: t.email,
            phone: t.phone,
            nationality: t.nationality,
            emergencyContact: t.emergencyContact,
            age: t.age,
          })),
          groupSize,
          totalPrice,
          addons: addons || [],
          specialRequests,
        }).catch((err) => console.error("Failed to send admin booking email:", err));
        const customerConfirmation = sendBookingReceivedEmail({
          name: customer.name || "there",
          email: customer.email,
          trekTitle: serverTrekTitle,
          startDate,
          bookingId: booking.id,
        }).catch((err) => console.error("Failed to send customer booking email:", err));
        await Promise.allSettled([adminNotification, customerConfirmation]);
      }
    });

    // Invalidate homepage stats cache since booking counts changed
    await invalidateCachePattern(cacheKeys.pattern.home);

    return NextResponse.json(
      {
        booking: {
          id: booking.id,
          status: booking.status,
          totalPrice: booking.totalPrice,
          startDate: booking.startDate,
          groupSize: booking.groupSize,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Booking error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// GET — fetch booking(s) for the current user
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const bookingId = searchParams.get("id");

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Single booking by ID (for payment page)
    if (bookingId) {
      const booking = await prisma.booking.findUnique({
        where: { id: bookingId },
        select: {
          id: true,
          trekTitle: true,
          trekPrice: true,
          totalPrice: true,
          startDate: true,
          groupSize: true,
          status: true,
          userId: true,
          addons: true,
          specialRequests: true,
          travelerDetails: {
            select: { fullName: true, email: true, phone: true, nationality: true, emergencyContact: true, age: true },
          },
          payment: { select: { status: true, method: true, amount: true } },
        },
      });

      if (!booking) {
        return NextResponse.json({ error: "Booking not found" }, { status: 404 });
      }

      if (booking.userId !== session.user.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
      }

      return NextResponse.json({ booking });
    }

    // All bookings for the current user (dashboard)
    const bookings = await prisma.booking.findMany({
      where: { userId: session.user.id },
      include: { payment: true },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ bookings });
  } catch (error) {
    console.error("Booking GET error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
