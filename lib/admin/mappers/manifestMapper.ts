import type { Prisma } from '@/app/generated/prisma/client';
import type {
    ManualReservationSanctuaryOption,
    ManualReservationCategoryOption,
    ManualReservationRoomOption,
} from '@/components/admin/dashboard/NewManualReservationDrawer';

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

// ============================================================================
// MAPPERS
// ============================================================================

export function mapRoomUnitToManualOption(
    unit: SanctuaryWithAccommodationsAndUnits['accommodations'][number]['roomUnits'][number]
): ManualReservationRoomOption {
    return {
        id: unit.id,
        unitCode: unit.unitCode,
        housekeepingStatus: formatHousekeepingStatus(unit.status),
    };
}

export function mapCategoryToManualOption(
    category: SanctuaryWithAccommodationsAndUnits['accommodations'][number]
): ManualReservationCategoryOption {
    return {
        id: category.id,
        name: category.name,
        basePriceNightly: category.basePriceNightly,
        currency: category.currency,
        roomUnits: category.roomUnits.map(mapRoomUnitToManualOption),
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
        };
    });
}

export default mapSanctuariesToManualReservationOptions;
