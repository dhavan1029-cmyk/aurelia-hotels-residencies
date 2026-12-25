import type { Prisma } from '@/app/generated/prisma/client';
import { SuiteCard } from '@/components/hotel/SuiteCard';
import { mapAccommodationCategoriesToSuiteCards } from '@/lib/hotel/mappers/accommodationsMapper';
import type { SearchParamsValues } from '@/components/pages/hotel/Accommdations';

export type AccommodationCategoryWithSanctuary = Prisma.AccommodationCategoryGetPayload<{
    include: {
        sanctuary: {
            select: {
                id: true;
                name: true;
                slug: true;
                currency: true;
                code: true;
            };
        };
        roomUnits: {
            where: { maintenanceFlag: false };
            select: { id: true };
        };
        bookings: {
            where: {
                bookingType: 'ACCOMMODATION';
                status: { in: ['CONFIRMED', 'CHECKED_IN', 'GUARANTEED'] };
                checkOutDate: { gte: Date };
            };
            select: {
                checkInDate: true;
                checkOutDate: true;
            };
        };
    };
}>;

interface AccommodationListingsProps {
    accommodations: AccommodationCategoryWithSanctuary[];
    searchParams: SearchParamsValues;
}

function parseISODate(iso: string): Date {
    if (!iso || !iso.includes('-')) {
        return new Date();
    }
    const [year, month, day] = iso.split('-').map(Number);
    return new Date(year, month - 1, day);
}

function calculateNights(startIso: string, endIso: string): number {
    if (!startIso || !endIso) return 0;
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

export default function AccommodationListings({
    accommodations,
    searchParams,
}: AccommodationListingsProps) {
    const {
        checkIn = '',
        checkOut = '',
        guests = '2',
    } = searchParams || {};

    const guestsCount = Number(guests || 2);
    const nightsCount = checkIn && checkOut ? calculateNights(checkIn, checkOut) : 5;

    const { masterSuite, coastalSuites } =
        mapAccommodationCategoriesToSuiteCards(accommodations);

    const commonBookingParams = {
        checkInDate: checkIn,
        checkOutDate: checkOut,
        nightsCount: nightsCount > 0 ? nightsCount : 5,
        guestsCount,
    };

    if (!masterSuite && (!coastalSuites || coastalSuites.length === 0)) {
        return (
            <div className="py-16 text-center">
                <div className="p-12 border border-[#e8e4dc] bg-[#fbf9f4] rounded-sm">
                    <span className="text-[10px] font-mono tracking-widest text-[#8e763b] uppercase block mb-3">
                        ✦ SANCTUARY CATALOG CALIBRATION
                    </span>
                    <h3 className="font-serif text-2xl text-[#1f1e1d] font-normal mb-2">
                        No Sanctuaries Currently Available
                    </h3>
                    <p className="text-xs text-[#78756d] font-sans max-w-md mx-auto">
                        Please adjust your stay dates, sanctuary enclave, or party composition to view reserved estates and suites.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto space-y-12 sm:space-y-16">
            {/* Master Featured Suite Card */}
            {masterSuite && (
                <SuiteCard
                    {...masterSuite}
                    variant="master-featured"
                    bookingParams={{
                        ...commonBookingParams,
                        accommodationId: masterSuite.id,
                        suiteSlug: masterSuite.slug,
                        suiteName: masterSuite.name,
                        sanctuaryId: masterSuite.sanctuaryId,
                        currency: masterSuite.currency,
                        sanctuaryName: masterSuite.sanctuaryName,
                        sanctuarySlug: masterSuite.sanctuarySlug,
                        baseRateNightly: masterSuite.pricePerNight,
                    }}
                />
            )}

            {/* Additional Resonances: Cliffside Villas & Coastal Sanctuaries */}
            {coastalSuites && coastalSuites.length > 0 && (
                <div className="space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#e8e4dc] pb-4">
                        <div>
                            <span className="block text-[10px] font-sans font-semibold uppercase tracking-[0.22em] text-[#8e763b] mb-1">
                                ADDITIONAL RESONANCES
                            </span>
                            <h2 className="font-serif text-2xl sm:text-3xl font-normal text-[#1f1e1d] tracking-tight">
                                Cliffside Villas &amp; Coastal Sanctuaries
                            </h2>
                        </div>

                        <span className="text-[10px] font-sans uppercase tracking-[0.18em] text-[#8e8a82]">
                            SANCTUARY RATES INCLUDE PRIVATE BREAKFAST &amp; VALET SERVICE
                        </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
                        {coastalSuites.map(function (suite) {
                            return (
                                <SuiteCard
                                    key={suite.id}
                                    {...suite}
                                    variant="coastal-grid"
                                    bookingParams={{
                                        ...commonBookingParams,
                                        accommodationId: suite.id,
                                        suiteSlug: suite.slug,
                                        suiteName: suite.name,
                                        sanctuaryId: suite.sanctuaryId,
                                        currency: suite.currency,
                                        sanctuaryName: suite.sanctuaryName,
                                        sanctuarySlug: suite.sanctuarySlug,
                                        baseRateNightly: suite.pricePerNight,
                                    }}
                                />
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}