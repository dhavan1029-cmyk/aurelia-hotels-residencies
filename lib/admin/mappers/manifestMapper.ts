import type { Prisma } from '@/app/generated/prisma/client';
import type { BookedDateRange } from '@/lib/utils/availability';
import { computeCategoryBookedRanges } from '@/lib/utils/availability';
import type {
    ManualReservationSanctuaryOption,
    ManualReservationCategoryOption,
    ManualReservationRoomOption,
    ManualReservationExperienceOption,
    ManualReservationDiningOption,
    ManualReservationDailySlot,
} from '@/components/admin/dashboard/manual-reservation/ManualReservationAllocationSection';

// ============================================================================
// PRISMA PAYLOAD TYPE
// ============================================================================

export type SanctuaryWithAccommodationsAndUnits = Prisma.SanctuaryGetPayload<{
    select: {
        id: true;
        name: true;
        code: true;
        accommodations: {
            select: {
                id: true;
                name: true;
                basePriceNightly: true;
                currency: true;
                roomUnits: {
                    select: {
                        id: true;
                        unitCode: true;
                        status: true;
                        bookings: {
                            where: {
                                status: {
                                    notIn: ['CANCELLED', 'NO_SHOW'];
                                };
                            };
                            select: {
                                checkInDate: true;
                                checkOutDate: true;
                            };
                        };
                    };
                };
            };
        };
        experiences: {
            select: {
                id: true;
                title: true;
                pricePerPerson: true;
                currency: true;
                maxPartySize: true;
                operatingDays: true;
                dailySlots: true;
                bookings: {
                    where: {
                        booking: {
                            status: {
                                notIn: ['CANCELLED', 'NO_SHOW'];
                            };
                        };
                    };
                    select: {
                        scheduledDate: true;
                        scheduledTime: true;
                    };
                };
            };
        };
        diningVenues: {
            select: {
                id: true;
                name: true;
                tastingMenuPrice: true;
                currency: true;
                maxPartySize: true;
                operatingDays: true;
                dailySlots: true;
                bookings: {
                    where: {
                        booking: {
                            status: {
                                notIn: ['CANCELLED', 'NO_SHOW'];
                            };
                        };
                    };
                    select: {
                        scheduledDate: true;
                        scheduledTime: true;
                    };
                };
            };
        };
    };
}>;

// ============================================================================
// HELPERS
// ============================================================================

function formatHousekeepingStatus(status: string): string {
    return status
        .split('_')
        .map(function (word) {
            return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
        })
        .join(' ');
}

function toIsoDate(date: Date): string {
    return date.toISOString().slice(0, 10);
}

function extract24HourTime(slot: { time?: string; label: string }): string {
    const source = slot.time || slot.label;
    const match = source.toUpperCase().match(/(\d{1,2}):(\d{2})(?:\s*(AM|PM))?/);
    if (!match) return '';

    let hours = Number(match[1]);
    const minutes = match[2];
    const period = match[3];

    if (period === 'PM' && hours < 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;

    return `${String(hours).padStart(2, '0')}:${minutes}`;
}

function formatTimeInTimeZone(date: Date, timeZone: string = 'Europe/Rome'): string {
    return new Intl.DateTimeFormat('en-GB', {
        timeZone,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
    }).format(date);
}

function computeSlotAvailability(
    dailySlots: ManualReservationDailySlot[],
    lineItems: { scheduledDate: Date | null; scheduledTime: Date | null }[],
    timeZone: string = 'Europe/Rome'
): {
    slotBookingsByDate: Record<string, Record<string, number>>;
    fullyBookedDates: string[];
} {
    const slotBookingsByDate: Record<string, Record<string, number>> = {};

    for (const item of lineItems) {
        if (!item.scheduledDate || !item.scheduledTime) continue;
        const dateIso = item.scheduledDate.toISOString().slice(0, 10);
        const sanctuaryTimeKey = formatTimeInTimeZone(item.scheduledTime, timeZone);
        const utcTimeKey = item.scheduledTime.toISOString().slice(11, 16);

        const matchedSlot = dailySlots.find((slot) => {
            const slot24 = extract24HourTime(slot);
            return (
                slot24 === sanctuaryTimeKey ||
                slot24 === utcTimeKey ||
                slot.id === utcTimeKey
            );
        });
        const slotKey = matchedSlot ? matchedSlot.id : sanctuaryTimeKey;

        if (!slotBookingsByDate[dateIso]) {
            slotBookingsByDate[dateIso] = {};
        }
        slotBookingsByDate[dateIso][slotKey] =
            (slotBookingsByDate[dateIso][slotKey] || 0) + 1;
    }

    const fullyBookedDates: string[] = [];
    if (dailySlots.length > 0) {
        for (const [dateIso, counts] of Object.entries(slotBookingsByDate)) {
            const allFull = dailySlots.every((slot) => {
                const capacity = slot.maxCapacity ?? slot.maxBookings ?? 1;
                return (counts[slot.id] || 0) >= capacity;
            });
            if (allFull) {
                fullyBookedDates.push(dateIso);
            }
        }
    }

    return { slotBookingsByDate, fullyBookedDates };
}

// ============================================================================
// MAPPERS
// ============================================================================

export function mapRoomUnitToManualOption(
    unit: SanctuaryWithAccommodationsAndUnits['accommodations'][number]['roomUnits'][number]
): ManualReservationRoomOption {
    const bookedRanges: BookedDateRange[] = unit.bookings.map(function (b) {
        return {
            checkIn: toIsoDate(b.checkInDate),
            checkOut: toIsoDate(b.checkOutDate),
        };
    });

    return {
        id: unit.id,
        unitCode: unit.unitCode,
        housekeepingStatus: formatHousekeepingStatus(unit.status),
        bookedRanges,
    };
}

export function mapCategoryToManualOption(
    category: SanctuaryWithAccommodationsAndUnits['accommodations'][number]
): ManualReservationCategoryOption {
    const allCategoryBookings = category.roomUnits.flatMap(function (unit) {
        return unit.bookings;
    });

    const categoryBookedRanges = computeCategoryBookedRanges(
        category.roomUnits.length,
        allCategoryBookings
    );

    return {
        id: category.id,
        name: category.name,
        basePriceNightly: category.basePriceNightly,
        currency: category.currency,
        roomUnits: category.roomUnits.map(mapRoomUnitToManualOption),
        bookedRanges: categoryBookedRanges,
    };
}

export function mapExperienceToManualOption(
    experience: SanctuaryWithAccommodationsAndUnits['experiences'][number]
): ManualReservationExperienceOption {
    const dailySlots = Array.isArray(experience.dailySlots)
        ? (experience.dailySlots as unknown as ManualReservationDailySlot[])
        : [];
    const { slotBookingsByDate, fullyBookedDates } = computeSlotAvailability(
        dailySlots,
        experience.bookings
    );

    return {
        id: experience.id,
        title: experience.title,
        pricePerPerson: experience.pricePerPerson,
        currency: experience.currency,
        maxPartySize: experience.maxPartySize,
        operatingDays: Array.isArray(experience.operatingDays)
            ? (experience.operatingDays as number[])
            : undefined,
        dailySlots,
        slotBookingsByDate,
        fullyBookedDates,
    };
}

export function mapDiningToManualOption(
    venue: SanctuaryWithAccommodationsAndUnits['diningVenues'][number]
): ManualReservationDiningOption {
    const dailySlots = Array.isArray(venue.dailySlots)
        ? (venue.dailySlots as unknown as ManualReservationDailySlot[])
        : [];
    const { slotBookingsByDate, fullyBookedDates } = computeSlotAvailability(
        dailySlots,
        venue.bookings
    );

    return {
        id: venue.id,
        name: venue.name,
        tastingMenuPrice: venue.tastingMenuPrice,
        currency: venue.currency,
        maxPartySize: venue.maxPartySize,
        operatingDays: Array.isArray(venue.operatingDays)
            ? (venue.operatingDays as number[])
            : undefined,
        dailySlots,
        slotBookingsByDate,
        fullyBookedDates,
    };
}


export function mapSanctuariesToManualReservationOptions(
    sanctuaries: SanctuaryWithAccommodationsAndUnits[]
): ManualReservationSanctuaryOption[] {
    return sanctuaries.map(function (sanctuary) {
        return {
            id: sanctuary.id,
            name: sanctuary.name,
            code: sanctuary.code,
            categories: sanctuary.accommodations.map(mapCategoryToManualOption),
            experiences: sanctuary.experiences.map(mapExperienceToManualOption),
            diningVenues: sanctuary.diningVenues.map(mapDiningToManualOption),
        };
    });
}

export default mapSanctuariesToManualReservationOptions;
