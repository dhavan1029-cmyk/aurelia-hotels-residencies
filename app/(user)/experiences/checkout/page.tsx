import React from 'react';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/config/prisma';
import { getAuthenticatedUser } from '@/lib/hotel/actions/auth';
import { ExperienceCheckoutPage } from '@/components/pages/hotel/ExperienceCheckoutPage';
import type { ActiveStayFolioInfo } from '@/components/hotel/experiences/checkout/ExperienceCheckoutHeader';
import type {
    DepartureSlotOption,
    ExperienceProvisionOption,
    TableSeatingOption,
} from '@/components/hotel/experiences/checkout/ExperienceSchedulingForm';
import { getCurrencySymbol } from '@/lib/data/currencyCatalog';

interface ExperienceCheckoutRouteProps {
    searchParams: Promise<{
        experience?: string;
        venue?: string;
        dining?: string;
        sanctuary?: string;
        slot?: string;
        date?: string;
        guests?: string;
    }>;
}

interface RawDailySlot {
    id: string;
    label: string;
    maxCapacity: number;
}

interface RawOptionalAddOn {
    id: string;
    title: string;
    description: string;
    price: number;
}

function parseSlotTime24h(label: string): { time: string; timeDisplay: string } {
    const match = label.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
    if (!match) {
        return { time: '09:00', timeDisplay: '09:00 AM' };
    }
    let hours = parseInt(match[1], 10);
    const minutes = match[2];
    const period = match[3].toUpperCase();

    if (period === 'PM' && hours < 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;

    return {
        time: `${String(hours).padStart(2, '0')}:${minutes}`,
        timeDisplay: `${match[1].padStart(2, '0')}:${minutes} ${period}`,
    };
}

export default async function ExperienceCheckoutRoute({
    searchParams,
}: ExperienceCheckoutRouteProps) {
    const params = await searchParams;
    const experienceSlug = params.experience;
    const venueSlug = params.venue || params.dining;
    const sanctuarySlug = params.sanctuary || 'sanctuary-positano';

    // 1. Resolve Authenticated User & Profile
    const user = await getAuthenticatedUser();

    // 2. Query Target Item from Database: Either Experience OR Dining Venue
    let experienceRecord: any = null;
    let diningRecord: any = null;

    if (venueSlug) {
        diningRecord = await prisma.diningVenue.findFirst({
            where: { slug: venueSlug },
            include: { sanctuary: true },
        });
    }

    if (!diningRecord && experienceSlug) {
        experienceRecord = await prisma.experience.findFirst({
            where: {
                OR: [{ slug: experienceSlug }, { id: experienceSlug }],
            },
            include: { sanctuary: true },
        });
    }

    if (!experienceRecord && !diningRecord) {
        notFound();
    }

    const isDining = Boolean(diningRecord);
    const activeItem = isDining ? diningRecord : experienceRecord!;
    const sanctuaryName = activeItem.sanctuary?.name || '';
    const resolvedSanctuarySlug = activeItem.sanctuary?.slug || sanctuarySlug;

    // 3. Resolve Patron Display Name Safely (No Mock Name Fallback)
    let patronDisplayName = '';
    let patronPhone = '';
    let patronEmail = '';

    if (user) {
        patronEmail = user.email || '';
        patronPhone = (user as any).phoneNumber || (user as any).profile?.directPhone || '';

        const honorific = user.title;
        const firstName = user.firstName || '';
        const lastName = user.lastName || '';
        const fullName = `${firstName} ${lastName}`.trim();

        patronDisplayName = honorific && fullName
            ? `${honorific} ${fullName}`.trim()
            : fullName;
    }

    // 4. Detect All Eligible Stay Folios at This Sanctuary for Authenticated Patron
    let eligibleStays: ActiveStayFolioInfo[] = [];

    if (user) {
        const stayBookings = await prisma.booking.findMany({
            where: {
                userId: user.id,
                sanctuaryId: activeItem.sanctuaryId,
                bookingType: 'ACCOMMODATION',
                status: { in: ['CONFIRMED', 'CHECKED_IN', 'GUARANTEED'] },
            },
            orderBy: { checkInDate: 'asc' },
            include: {
                roomUnit: true,
                accommodationCategory: true,
            },
        });

        let discountPercent = 10;
        let tierLabel = 'SOVEREIGN EXPLORER';

        if (user.sovereignTier === 'IMPERIAL_HONORARY') {
            discountPercent = 20;
            tierLabel = 'PATRON IMPERIAL FELLOW';
        } else if (
            user.sovereignKeyNumber === 'SOVEREIGN_KEY' ||
            user.sovereignTier === 'SOVEREIGN_KEY'
        ) {
            discountPercent = 15;
            tierLabel = 'PATRON SOVEREIGN KEY';
        }

        eligibleStays = stayBookings.map(function (stayBooking) {
            const suiteName = stayBooking.accommodationCategory?.name || '';
            const roomNum = stayBooking.roomUnit?.unitCode || '';
            const checkInIso = stayBooking.checkInDate.toISOString().slice(0, 10);
            const checkOutIso = stayBooking.checkOutDate.toISOString().slice(0, 10);

            return {
                folioNumber: stayBooking.bookingReference,
                patronName: patronDisplayName,
                suiteTitle: `${suiteName} ${roomNum}`.trim(),
                roomUnitNumber: roomNum,
                membershipTierLabel: tierLabel,
                courtesyDiscountPercent: discountPercent,
                checkInDateDisplay: stayBooking.checkInDate
                    ? new Date(stayBooking.checkInDate).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                      })
                    : undefined,
                checkOutDateDisplay: stayBooking.checkOutDate
                    ? new Date(stayBooking.checkOutDate).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                      })
                    : undefined,
                checkInIso,
                checkOutIso,
            };
        });
    }

    const activeStay = eligibleStays[0] || null;

    // 5. Parse DB-Driven Daily Slots & Operating Days
    const rawSlots: RawDailySlot[] = Array.isArray(activeItem.dailySlots)
        ? (activeItem.dailySlots as RawDailySlot[])
        : [];

    const operatingDays: number[] = Array.isArray(activeItem.operatingDays)
        ? activeItem.operatingDays.map(Number)
        : [0, 1, 2, 3, 4, 5, 6];

    // 6. Query Existing Active Bookings for Slot Capacity & Fully Booked Dates
    const todayStart = new Date();
    todayStart.setUTCHours(0, 0, 0, 0);

    const existingLineItems = await prisma.bookingLineItem.findMany({
        where: {
            ...(isDining
                ? { itemType: 'DINING_RESERVATION', title: diningRecord.name }
                : { experienceId: experienceRecord.id }),
            scheduledDate: { gte: todayStart },
            booking: {
                status: { in: ['CONFIRMED', 'CHECKED_IN', 'GUARANTEED'] },
            },
        },
        select: {
            scheduledDate: true,
            scheduledTime: true,
            description: true,
        },
    });

    // Map: dateIso -> slotId -> bookedCount
    const dateSlotCounts: Record<string, Record<string, number>> = {};

    for (const item of existingLineItems) {
        if (!item.scheduledDate) continue;
        const dateIso = item.scheduledDate.toISOString().slice(0, 10);
        if (!dateSlotCounts[dateIso]) {
            dateSlotCounts[dateIso] = {};
        }

        for (const slot of rawSlots) {
            const { timeDisplay } = parseSlotTime24h(slot.label);
            const matchesDescription =
                item.description?.includes(slot.label) ||
                item.description?.includes(timeDisplay);

            if (matchesDescription) {
                dateSlotCounts[dateIso][slot.id] =
                    (dateSlotCounts[dateIso][slot.id] || 0) + 1;
            }
        }
    }

    const fullyBookedDates: string[] = [];
    if (rawSlots.length > 0) {
        for (const [dateIso, counts] of Object.entries(dateSlotCounts)) {
            const allFull = rawSlots.every(function (slot) {
                return (counts[slot.id] || 0) >= (slot.maxCapacity || 1);
            });
            if (allFull) {
                fullyBookedDates.push(dateIso);
            }
        }
    }

    const selectedDateIso =
        params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date)
            ? params.date
            : activeStay?.checkInIso || todayStart.toISOString().slice(0, 10);

    const selectedDateCounts = dateSlotCounts[selectedDateIso] || {};

    const departureSlots: DepartureSlotOption[] = rawSlots.map(function (slot) {
        const { time, timeDisplay } = parseSlotTime24h(slot.label);
        const bookedCount = selectedDateCounts[slot.id] || 0;
        const maxCapacity = slot.maxCapacity || 1;

        return {
            id: slot.id,
            label: slot.label,
            time,
            timeDisplay,
            description: isDining
                ? `${diningRecord.name} • ${sanctuaryName}`
                : `${activeItem.title} • ${sanctuaryName}`,
            maxCapacity,
            bookedCount,
            isFull: bookedCount >= maxCapacity,
        };
    });

    // 7. Parse DB-Driven Optional Add-Ons (Empty array if null)
    const rawAddOns: RawOptionalAddOn[] = Array.isArray(activeItem.optionalAddOns)
        ? (activeItem.optionalAddOns as RawOptionalAddOn[])
        : [];

    const provisions: ExperienceProvisionOption[] = rawAddOns.map(function (addon) {
        return {
            id: addon.id,
            title: addon.title,
            description: addon.description,
            price: Number(addon.price) || 0,
        };
    });

    // 8. Extract Media Asset & Seating Options Safely
    const mediaObj = (activeItem.mediaData as Record<string, string> | null) || {};
    const heroImage =
        mediaObj.heroImage || mediaObj.imageUrl || mediaObj.cardImage || '';

    const parsedSeatingOptions: TableSeatingOption[] | undefined =
        isDining && Array.isArray(diningRecord?.seatingOptions)
            ? (diningRecord.seatingOptions as TableSeatingOption[])
            : undefined;

    const durationHours = isDining
        ? 2
        : Math.max(1, Math.round((experienceRecord?.durationMinutes || 120) / 60));

    const maxPartySize = isDining
        ? diningRecord.maxPartySize
        : experienceRecord?.maxPartySize;

    return (
        <ExperienceCheckoutPage
            bookingType={isDining ? 'DINING_RESERVATION' : 'EXPERIENCE'}
            sanctuarySlug={resolvedSanctuarySlug}
            sanctuaryName={sanctuaryName}
            patronDisplayName={patronDisplayName}
            michelinStars={isDining ? diningRecord.michelinStars : null}
            diningVenueName={isDining ? diningRecord.name : undefined}
            diningDetails={
                isDining
                    ? {
                          venueName: diningRecord.name,
                          cuisineType: diningRecord.cuisineType,
                          dressCode: diningRecord.dressCode || '',
                          michelinStars: diningRecord.michelinStars,
                      }
                    : undefined
            }
            experience={{
                id: activeItem.id,
                slug: activeItem.slug || activeItem.id,
                title: isDining ? activeItem.name : activeItem.title,
                category: isDining
                    ? `${activeItem.cuisineType.toUpperCase()} • MICHELIN DINING`
                    : activeItem.category || '',
                sanctuarySlug: resolvedSanctuarySlug,
                seatingOptions: parsedSeatingOptions,
                priceFrom: isDining
                    ? diningRecord.tastingMenuPrice || 0
                    : experienceRecord?.pricePerPerson || 0,
                imageUrl: heroImage,
                durationLabel: `${durationHours} HOURS`,
                vesselBerth: isDining
                    ? `${activeItem.name} • ${sanctuaryName}`
                    : `${sanctuaryName} • Private Concierge`,
                commanderName: isDining
                    ? 'Head Sommelier'
                    : 'Sanctuary Liaison',
                currency: getCurrencySymbol(activeItem.currency || 'EUR'),
                maxPartySize,
            }}
            activeStay={activeStay}
            eligibleStays={eligibleStays}
            departureSlots={departureSlots}
            slotBookingsByDate={dateSlotCounts}
            provisions={provisions}
            operatingDays={operatingDays}
            fullyBookedDates={fullyBookedDates}
            initialUser={
                user
                    ? {
                          name: patronDisplayName,
                          email: patronEmail,
                          phone: patronPhone,
                          countryIso: user.phoneCountryIso,
                      }
                    : null
            }
        />
    );
}