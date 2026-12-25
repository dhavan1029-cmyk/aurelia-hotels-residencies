import { notFound } from 'next/navigation';
import { Prisma } from '@/app/generated/prisma/client';
import { prisma } from '@/lib/config/prisma';
import {
    computeCategoryBookedRanges,
    type BookedDateRange,
} from '@/lib/utils/availability';
import {
    AccommodationDetailsPage,
    type AccommodationWithSanctuaryPayload,
} from '@/components/pages/hotel/AccommodationDetails';

export interface AccommodationDetailsPageProps {
    params: Promise<{ slug: string }>;
    searchParams: Promise<{
        checkIn?: string;
        checkInDate?: string;
        checkOut?: string;
        checkOutDate?: string;
        nights?: string;
        nightsCount?: string;
        guests?: string;
        guestsCount?: string;
        adults?: string;
    }>;
}

function parseISODate(iso: string): Date {
    const [year, month, day] = iso.split('-').map(Number);
    return new Date(year, month - 1, day);
}

function calculateNights(startIso: string, endIso: string): number {
    if (!startIso || !endIso || !startIso.includes('-') || !endIso.includes('-')) {
        return 0;
    }
    try {
        const start = parseISODate(startIso);
        const end = parseISODate(endIso);
        const diffTime = end.getTime() - start.getTime();
        const nights = Math.round(diffTime / (1000 * 60 * 60 * 24));
        return Math.max(1, nights);
    } catch {
        return 0;
    }
}

async function resolveBookingParams(
    rawSearchParams: Promise<{
        checkIn?: string;
        checkInDate?: string;
        checkOut?: string;
        checkOutDate?: string;
        nights?: string;
        nightsCount?: string;
        guestsCount?: string;
        adults?: string;
    }>
) {
    const resolved = await rawSearchParams;

    const checkInDate = resolved.checkInDate || resolved.checkIn || '';
    const checkOutDate = resolved.checkOutDate || resolved.checkOut || '';

    const rawGuests = resolved.guestsCount || resolved.adults;
    const guestsCount = rawGuests && !isNaN(Number(rawGuests)) ? Math.max(1, Number(rawGuests)) : 2;

    let nightsCount = 5;
    if (checkInDate && checkOutDate) {
        const computed = calculateNights(checkInDate, checkOutDate);
        if (computed > 0) {
            nightsCount = computed;
        }
    } else {
        const rawNights = resolved.nightsCount || resolved.nights;
        if (rawNights && !isNaN(Number(rawNights))) {
            nightsCount = Math.max(1, Number(rawNights));
        }
    }

    return {
        checkInDate: checkInDate || undefined,
        checkOutDate: checkOutDate || undefined,
        nightsCount,
        guestsCount,
    };
}

export default async function AccommodationDetails({
    params,
    searchParams,
}: AccommodationDetailsPageProps) {
    const { slug } = await params;

    if (!slug) {
        notFound();
    }

    const [bookingParams, accommodation]: [
        Awaited<ReturnType<typeof resolveBookingParams>>,
        AccommodationWithSanctuaryPayload | null,
    ] = await Promise.all([
        resolveBookingParams(searchParams),
        prisma.accommodationCategory.findUnique({
            where: { slug },
            include: {
                roomUnits: true,
                sanctuary: {
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                        code: true,
                        arrivalGuide: true,
                        accommodations: {
                            include: {
                                roomUnits: true,
                            },
                        },
                    },
                },
            },
        }),
    ]);

    if (!accommodation) {
        notFound();
    }

    const [activeUnitsCount, activeBookings] = await Promise.all([
        prisma.roomUnit.count({
            where: {
                accommodationId: accommodation.id,
                maintenanceFlag: false,
            },
        }),
        prisma.booking.findMany({
            where: {
                accommodationId: accommodation.id,
                bookingType: 'ACCOMMODATION',
                status: { in: ['CONFIRMED', 'CHECKED_IN', 'GUARANTEED'] },
                checkOutDate: { gte: new Date() },
            },
            select: {
                checkInDate: true,
                checkOutDate: true,
            },
        }),
    ]);

    const bookedRanges: BookedDateRange[] = computeCategoryBookedRanges(
        activeUnitsCount,
        activeBookings
    );

    return (
        <AccommodationDetailsPage
            accommodation={accommodation}
            bookingParams={bookingParams}
            bookedRanges={bookedRanges}
        />
    );
}
