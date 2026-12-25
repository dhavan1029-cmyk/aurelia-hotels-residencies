import { prisma } from '@/lib/config/prisma';
import { FilterBar, SanctuaryCategory } from '@/components/hotel/accommodations/AccommodationFilterBar';
import { AccommodationsHeader } from '@/components/hotel/accommodations/AccommodationsHeader';
import AccommodationListings, {
    type AccommodationCategoryWithSanctuary,
} from '@/components/hotel/accommodations/AccommodationListings';
import { Footer } from '@/components/layout/Footer';
import SanctuarySelectorStrip from '@/components/hotel/SanctuarySelectorStrip';
import {
    computeCategoryBookedRanges,
    isDateRangeAvailable,
} from '@/lib/utils/availability';

export interface SearchParamsValues {
    category?: SanctuaryCategory;
    sanctuary?: string;
    checkIn?: string;
    checkOut?: string;
    suites?: string;
    guests?: string;
    sortBy?: string;
}

interface AccommodationsProps {
    searchParams: Promise<SearchParamsValues>;
}

const SOVEREIGN_PRIVILEGES = [
    {
        title: 'Thermal Bath & Grotto Access',
        description:
            'Daily complimentary 90-minute private hydrothermal circuit access for two.',
    },
    {
        title: 'Organic Mediterranean Breakfast',
        description:
            'Served in-suite, on your private sea-facing loggia, or alfresco at cliffside terraces.',
    },
    {
        title: 'Guaranteed Late Departure',
        description:
            'Extended residence through 14:00 with full lingering spa and pool privileges.',
    },
    {
        title: 'Private Airport & Tender Transfer',
        description:
            'Mercedes S-Class from Naples International or Aurelia Riva speedboat tender.',
    },
];

function formatCoordinates(lat?: number | null, lng?: number | null): string | null {
    if (lat == null || lng == null) return null;
    const latDir = lat >= 0 ? 'N' : 'S';
    const lngDir = lng >= 0 ? 'E' : 'W';
    return `${Math.abs(lat).toFixed(4)}° ${latDir} • ${Math.abs(lng).toFixed(4)}° ${lngDir}`;
}

export default async function Accommodations({ searchParams }: AccommodationsProps) {
    const params = await searchParams;
    const sanctuarySlug = params.sanctuary?.trim();
    const sortBy = params.sortBy || 'curated';

    const [activeSanctuary, accommodations]: [
        {
            name: string;
            city: string;
            country: string;
            tagline: string;
            description: string | null;
            latitude: number;
            longitude: number;
            contactPhone: string;
            contactEmail: string;
        } | null,
        AccommodationCategoryWithSanctuary[],
    ] = await Promise.all([
        sanctuarySlug
            ? prisma.sanctuary.findUnique({
                  where: { slug: sanctuarySlug },
                  select: {
                      name: true,
                      city: true,
                      country: true,
                      tagline: true,
                      description: true,
                      latitude: true,
                      longitude: true,
                      contactPhone: true,
                      contactEmail: true,
                  },
              })
            : Promise.resolve(null),
        prisma.accommodationCategory.findMany({
            where: {
                ...(sanctuarySlug
                    ? {
                          sanctuary: {
                              slug: sanctuarySlug,
                          },
                      }
                    : {}),
            },
            include: {
                sanctuary: {
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                        currency: true,
                        code: true,
                    },
                },
                roomUnits: {
                    where: { maintenanceFlag: false },
                    select: { id: true },
                },
                bookings: {
                    where: {
                        bookingType: 'ACCOMMODATION',
                        status: { in: ['CONFIRMED', 'CHECKED_IN', 'GUARANTEED'] },
                        checkOutDate: { gte: new Date() },
                    },
                    select: {
                        checkInDate: true,
                        checkOutDate: true,
                    },
                },
            },
            orderBy:
                sortBy === 'price-asc'
                    ? { basePriceNightly: 'asc' }
                    : sortBy === 'price-desc'
                    ? { basePriceNightly: 'desc' }
                    : sortBy === 'area-desc'
                    ? { squareMeters: 'desc' }
                    : { basePriceNightly: 'desc' },
        }),
    ]);

    const checkInIso = params.checkIn?.trim();
    const checkOutIso = params.checkOut?.trim();
    const requestedGuests = params.guests ? Number.parseInt(params.guests, 10) : 0;

    const sortedAccommodations =
        checkInIso && checkOutIso
            ? [...accommodations].sort(function (a, b) {
                  const aRanges = computeCategoryBookedRanges(a.roomUnits.length, a.bookings);
                  const bRanges = computeCategoryBookedRanges(b.roomUnits.length, b.bookings);

                  const aAvail =
                      a.roomUnits.length > 0 &&
                      isDateRangeAvailable(checkInIso, checkOutIso, aRanges) &&
                      (!requestedGuests || a.maxOccupancy >= requestedGuests);

                  const bAvail =
                      b.roomUnits.length > 0 &&
                      isDateRangeAvailable(checkInIso, checkOutIso, bRanges) &&
                      (!requestedGuests || b.maxOccupancy >= requestedGuests);

                  if (aAvail === bAvail) return 0;
                  return aAvail ? -1 : 1;
              })
            : accommodations;


    const totalCount = accommodations.length;
    const conciergePhone = activeSanctuary?.contactPhone || '+39089875110';
    const conciergeEmail = activeSanctuary?.contactEmail || 'concierge@aureliahotels.com';
    const conciergeTelHref = `tel:${conciergePhone.replace(/[^+\d]/g, '')}`;

    const headerSanctuary = activeSanctuary
        ? {
              name: activeSanctuary.name,
              city: activeSanctuary.city,
              country: activeSanctuary.country,
              tagline: activeSanctuary.tagline,
              description: activeSanctuary.description,
              coordinates: formatCoordinates(activeSanctuary.latitude, activeSanctuary.longitude),
          }
        : null;

    return (
        <main className="relative w-full bg-[#fcf9f4] text-[#1f1e1d]">

            <SanctuarySelectorStrip
                activeSanctuarySlug={sanctuarySlug}
                targetRoute="/accommodations"
            />

            {/* 1. Editorial Header */}
            <AccommodationsHeader
                sanctuary={headerSanctuary}
                totalCategoriesCount={totalCount}
            />

            {/* 2. Compact Inline Filter & Sort Strip */}
            <FilterBar
                initFilters={params}
                totalAvailableCount={totalCount}
            />

            {/* 3. Suites & Sanctuaries Catalog */}
            <section className="max-w-340 mx-auto pb-16 space-y-16 px-4 sm:px-8 lg:px-12">
                <AccommodationListings
                    accommodations={accommodations}
                    searchParams={params}
                />

                {/* 4. Direct Sovereign Reservation Privileges */}
                <div className="bg-[#f6f3ee] border border-[#e8e4dc] rounded-sm p-6 sm:p-10 space-y-8">
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                        <div>
                            <span className="block text-[10px] font-sans font-semibold uppercase tracking-[0.24em] text-[#8e763b] mb-1.5">
                                AURELIA PATRON CHARTER
                            </span>
                            <h2 className="font-serif text-2xl sm:text-3xl font-normal text-[#1f1e1d] tracking-tight">
                                Direct Sovereign Reservation Privileges
                            </h2>
                        </div>
                        <p className="text-xs text-[#636058] font-sans max-w-sm leading-relaxed">
                            Every stay reserved directly through the Aurelia Portfolio includes discreet, unhurried concessions curated for restorative seclusion.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                        {SOVEREIGN_PRIVILEGES.map(function (item) {
                            return (
                                <div
                                    key={item.title}
                                    className="bg-white border border-[#e8e4dc] rounded-sm p-5 space-y-2.5"
                                >
                                    <span className="inline-flex w-7 h-7 items-center justify-center bg-[#f6f3ee] border border-[#e8e4dc] text-[#8e763b] text-xs">
                                        ✦
                                    </span>
                                    <h3 className="font-serif text-base font-medium text-[#1f1e1d]">
                                        {item.title}
                                    </h3>
                                    <p className="text-xs text-[#636058] font-sans leading-relaxed">
                                        {item.description}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* 5. Dark Estate Residencies & Family Enclaves Banner */}
                <div className="bg-[#1f1e1d] text-[#fcf9f4] border border-[#383530] rounded-sm p-6 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                    <div className="max-w-xl">
                        <span className="text-[10px] font-sans font-semibold uppercase tracking-[0.25em] text-[#bfa76f] block mb-2">
                            ESTATE RESIDENCIES &amp; FAMILY ENCLAVES
                        </span>
                        <h3 className="font-serif text-2xl sm:text-3xl font-normal text-white tracking-tight">
                            Looking for Interconnected Suites or an Entire Wing Buyout?
                        </h3>
                        <p className="mt-2 text-xs sm:text-[13px] text-[#a4a098] font-sans leading-relaxed">
                            Our Senior Reservations Concierge curates personalized privacy perimeters, bespoke private culinary arrangements, and tailored yacht expeditions.
                        </p>
                        <p className="mt-4 text-[11px] font-mono text-[#a4a098]">
                            Direct Line: <span className="text-white">{conciergePhone}</span> &nbsp;•&nbsp; {conciergeEmail}
                        </p>
                    </div>

                    <div className="flex flex-col sm:flex-row lg:flex-col gap-3 w-full lg:w-auto shrink-0">
                        <a
                            href={conciergeTelHref}
                            className="px-6 py-3 bg-[#f3d9a4] hover:bg-[#e7c784] text-[#1f1e1d] font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-center transition-colors rounded-sm"
                        >
                            Contact Reservations Concierge
                        </a>
                        <a
                            href={conciergeTelHref}
                            className="px-6 py-3 bg-[#2c2a27] hover:bg-[#383530] border border-[#4a4640] text-[#fcf9f4] font-sans text-[11px] font-medium uppercase tracking-[0.14em] text-center transition-colors rounded-sm"
                        >
                            Download Estate Floorplans (PDF)
                        </a>
                    </div>
                </div>
            </section>

            <Footer />
        </main>
    );
}