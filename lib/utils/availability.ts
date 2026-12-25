export interface BookedDateRange {
    checkIn: string;  // YYYY-MM-DD (inclusive)
    checkOut: string; // YYYY-MM-DD (exclusive — turnover day)
}

export function toUtcIsoDate(date: Date): string {
    const y = date.getUTCFullYear();
    const m = String(date.getUTCMonth() + 1).padStart(2, '0');
    const d = String(date.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function addDaysIso(iso: string, days: number): string {
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + days));
    return toUtcIsoDate(dt);
}

/**
 * Computes half-open [checkIn, checkOut) date ranges where ALL active room units
 * of an AccommodationCategory are occupied.
 */
export function computeCategoryBookedRanges(
    totalActiveUnits: number,
    bookings: Array<{ checkInDate: Date; checkOutDate: Date }>
): BookedDateRange[] {
    if (totalActiveUnits <= 0 || bookings.length === 0) {
        return [];
    }

    const dayCounts = new Map<string, number>();

    for (const booking of bookings) {
        const startIso = toUtcIsoDate(booking.checkInDate);
        const endIso = toUtcIsoDate(booking.checkOutDate);

        let cursor = startIso;
        let safety = 0;
        while (cursor < endIso && safety < 365) {
            dayCounts.set(cursor, (dayCounts.get(cursor) || 0) + 1);
            cursor = addDaysIso(cursor, 1);
            safety++;
        }
    }

    const fullyBookedDays = Array.from(dayCounts.entries())
        .filter(function ([, count]) {
            return count >= totalActiveUnits;
        })
        .map(function ([day]) {
            return day;
        })
        .sort();

    if (fullyBookedDays.length === 0) {
        return [];
    }

    const ranges: BookedDateRange[] = [];
    let rangeStart = fullyBookedDays[0];
    let prevDay = fullyBookedDays[0];

    for (let i = 1; i < fullyBookedDays.length; i++) {
        const current = fullyBookedDays[i];
        if (current === addDaysIso(prevDay, 1)) {
            prevDay = current;
        } else {
            ranges.push({
                checkIn: rangeStart,
                checkOut: addDaysIso(prevDay, 1),
            });
            rangeStart = current;
            prevDay = current;
        }
    }

    ranges.push({
        checkIn: rangeStart,
        checkOut: addDaysIso(prevDay, 1),
    });

    return ranges;
}

/**
 * Returns true if [checkInIso, checkOutIso) has zero overlap with any fully-booked range.
 */
export function isDateRangeAvailable(
    checkInIso: string,
    checkOutIso: string,
    bookedRanges: BookedDateRange[]
): boolean {
    if (!checkInIso || !checkOutIso || checkOutIso <= checkInIso) {
        return false;
    }

    for (const range of bookedRanges) {
        if (checkInIso < range.checkOut && checkOutIso > range.checkIn) {
            return false;
        }
    }

    return true;
}

/**
 * Returns true if [checkInIso, checkOutIso) overlaps any fully-booked range.
 */
export function hasBookedDateOverlap(
    checkInIso: string,
    checkOutIso: string,
    bookedRanges: BookedDateRange[]
): boolean {
    if (!checkInIso || !checkOutIso || checkOutIso <= checkInIso) {
        return false;
    }

    return !isDateRangeAvailable(checkInIso, checkOutIso, bookedRanges);
}
