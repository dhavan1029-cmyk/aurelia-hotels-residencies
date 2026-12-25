import React from 'react';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/config/prisma';
import { getAuthenticatedUser } from '@/lib/hotel/actions/auth';
import { confirmReservationAction } from '@/lib/hotel/actions/checkout';
import { PillowType } from '@/app/generated/prisma/enums';
import { Footer } from '@/components/layout/Footer';
import { CheckoutHeader } from '@/components/hotel/checkout/CheckoutHeader';
import { CheckoutMasthead } from '@/components/hotel/checkout/CheckoutMasthead';
import {
    CheckoutCoordinator,
    type CheckoutInitialPatron,
} from '@/components/hotel/checkout/CheckoutCoordinator';
import type { CheckoutAddOnOption } from '@/components/hotel/checkout/CheckoutSensoryAndAddOns';
import type { FolioHostLiaison } from '@/components/hotel/checkout/CheckoutFolioRail';
import { STRICT_COUNTRY_PLANS, type CountryIso2 } from '@/lib/data/phoneValidator';
import {
    toUtcIsoDate,
    computeCategoryBookedRanges,
    hasBookedDateOverlap,
} from '@/lib/utils/availability';

// ============================================================================
// 1. TYPES & HELPERS
// ============================================================================

interface CheckoutSearchParams {
    accommodation?: string;
    checkInDate?: string;
    checkOutDate?: string;
    guestsCount?: string;
    nightsCount?: string;
    roomUnitId?: string;
}

interface CheckoutRouteProps {
    searchParams: Promise<CheckoutSearchParams>;
}

function parsePositiveInt(raw: string | undefined, fallback: number): number {
    if (!raw) return fallback;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

// ============================================================================
// 2. SERVER PAGE
// ============================================================================

export default async function CheckoutPage({ searchParams }: CheckoutRouteProps) {
    const params = await searchParams;
    const suiteSlug = params.accommodation?.trim();

    if (!suiteSlug) {
        redirect('/accommodations?sanctuary=positano');
    }

    // 1. Validate ISO date format (YYYY-MM-DD)
    const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
    const rawCheckIn = typeof params.checkInDate === 'string' ? params.checkInDate.trim() : '';
    const rawCheckOut = typeof params.checkOutDate === 'string' ? params.checkOutDate.trim() : '';

    const todayIso = toUtcIsoDate(new Date());

    // Max 18-month booking horizon
    const maxHorizonDate = new Date();
    maxHorizonDate.setUTCMonth(maxHorizonDate.getUTCMonth() + 18);
    const maxHorizonIso = toUtcIsoDate(maxHorizonDate);

    const isValidCheckIn =
        ISO_DATE_RE.test(rawCheckIn) &&
        rawCheckIn >= todayIso &&
        rawCheckIn <= maxHorizonIso;

    const isValidCheckOut =
        ISO_DATE_RE.test(rawCheckOut) &&
        rawCheckOut > rawCheckIn &&
        rawCheckOut <= maxHorizonIso;

    if (!isValidCheckIn || !isValidCheckOut) {
        redirect(`/accommodations/${suiteSlug}?error=invalid-dates`);
    }

    const authenticatedUser = await getAuthenticatedUser({
        include: {
            primaryMajordomo: true,
            profile: true,
        },
    });

    if (
        authenticatedUser &&
        (authenticatedUser.role === 'STAFF' || authenticatedUser.role === 'SUPER_ADMIN')
    ) {
        redirect('/dashboard');
    }

    const accommodation = await prisma.accommodationCategory.findFirst({
        where: {
            slug: suiteSlug,
        },
        include: {
            sanctuary: {
                include: {
                    experiences: {
                        orderBy: { pricePerPerson: 'asc' },
                    },
                    staff: {
                        where: {
                            isActive: true,
                            role: 'MAJORDOMO',
                        },
                        orderBy: { createdAt: 'asc' },
                        take: 1,
                    },
                },
            },
            roomUnits: {
                where: params.roomUnitId ? { id: params.roomUnitId } : undefined,
                take: 1,
            },
        },
    });

    if (!accommodation) {
        redirect('/accommodations?sanctuary=positano');
    }

    // 2. Validate guests count against accommodation capacity
    const parsedGuests = Number(params.guestsCount);
    const maxGuests = accommodation.maxOccupancy ?? 8;

    if (!Number.isInteger(parsedGuests) || parsedGuests < 1 || parsedGuests > maxGuests) {
        redirect(`/accommodations/${accommodation.slug}?error=invalid-guests`);
    }

    // 3. Fetch unit count & active bookings, then check for date conflicts
    const [activeUnitsCount, activeBookings] = await Promise.all([
        prisma.roomUnit.count({
            where: {
                accommodationId: accommodation.id,
                isOccupied: true,
            },
        }),
        prisma.booking.findMany({
            where: {
                bookingType: 'ACCOMMODATION',
                status: { in: ['CONFIRMED', 'CHECKED_IN', 'GUARANTEED'] },
                roomUnit: {
                    accommodationId: accommodation.id,
                },
            },
            select: {
                checkInDate: true,
                checkOutDate: true,
            },
        }),
    ]);

    const bookedRanges = computeCategoryBookedRanges(
        activeUnitsCount,
        activeBookings
    );

    if (hasBookedDateOverlap(rawCheckIn, rawCheckOut, bookedRanges)) {
        redirect(
            `/accommodations/${accommodation.slug}?checkIn=${rawCheckIn}&checkOut=${rawCheckOut}&error=dates-unavailable`
        );
    }

    const sanctuary = accommodation.sanctuary;
    const guestsCount = parsePositiveInt(params.guestsCount, 2);
    const checkInDate = rawCheckIn;
    const checkOutDate = rawCheckOut;
    const selectedRoomUnit = accommodation.roomUnits[0];

    const addOnOptions: CheckoutAddOnOption[] = sanctuary.experiences.map(function (exp) {
        return {
            id: exp.id,
            title: exp.title,
            categoryTag: exp.category || 'Curated Experience',
            description:
                typeof exp.narrative === 'object' &&
                exp.narrative !== null &&
                !Array.isArray(exp.narrative) &&
                typeof exp.narrative.summary === 'string'
                    ? exp.narrative.summary
                    : '',
            pricePerPerson: Number(exp.pricePerPerson),
            currency: exp.currency || sanctuary.currency,
        };
    });

    const isEligibleForPersonalMajordomo =
        authenticatedUser?.sovereignTier === 'SOVEREIGN_KEY' ||
        authenticatedUser?.sovereignTier === 'IMPERIAL_HONORARY';

    const primaryMajordomo =
        authenticatedUser?.primaryMajordomo?.isActive
            ? authenticatedUser.primaryMajordomo
            : null;

    const assignedStaff = isEligibleForPersonalMajordomo
        ? primaryMajordomo || sanctuary.staff[0] || null
        : null;

    const conciergePhoneDisplay = sanctuary.contactPhone || '+39 089 875 11';
    const conciergeEmail = sanctuary.contactEmail || 'concierge@aureliahotels.com';

    const hostLiaison: FolioHostLiaison = assignedStaff
        ? {
              name: assignedStaff.name,
              roleTitle: assignedStaff.role || 'Senior Majordomo',
              estateLocation: `${sanctuary.name} • ${sanctuary.region}`,
              phoneDisplay: assignedStaff.phone || conciergePhoneDisplay,
              phoneTel: (
                  assignedStaff.phone || conciergePhoneDisplay
              ).replace(/\s+/g, ''),
              email: conciergeEmail,
              avatarUrl: assignedStaff.avatarUrl || '/limestone-villa.png',
          }
        : {
              name: 'Sanctuary Concierge Desk',
              roleTitle: '24-Hour Residence Liaison',
              estateLocation: `${sanctuary.name} • ${sanctuary.region}`,
              phoneDisplay: conciergePhoneDisplay,
              phoneTel: conciergePhoneDisplay.replace(/\s+/g, ''),
              email: conciergeEmail,
              avatarUrl: `/sanctuaries/${sanctuary.slug}.png`,
          };

    const profile = authenticatedUser?.profile;

    const initialPatron: CheckoutInitialPatron = {
        title: authenticatedUser?.title || 'Mr.',
        firstName: authenticatedUser?.firstName || '',
        lastName: authenticatedUser?.lastName || '',
        email: authenticatedUser?.email || '',
        phoneCountryIso: (authenticatedUser?.phoneCountryIso as CountryIso2) || 'CH',
        phoneNumber:
            authenticatedUser?.phoneNumber?.replace(
                STRICT_COUNTRY_PLANS[authenticatedUser?.phoneCountryIso]?.callingCode || '',
                ''
            ) || '',
        countryOfResidence: (authenticatedUser?.nationality as CountryIso2) || 'CH',
        sovereignTier: authenticatedUser?.sovereignTier,
        preferredPillow: profile?.preferredPillowLeft || PillowType.ORGANIC_GOOSE_DOWN,
        targetTemperatureCelsius: Number(profile?.idealRoomTemperatureCelsius) ?? 21.0,
        dietaryRestrictions: profile?.dietaryRestrictions.join(',') || '',
    };

    const folioReferenceLabel = authenticatedUser?.sovereignKeyNumber
        ? `${authenticatedUser.sovereignKeyNumber} • PENDING`
        : `${sanctuary.code || 'AUR'}-DRAFT-FOLIO`;

    return (
        <div className="min-h-screen bg-[#fcf9f4] text-[#1f1e1d] flex flex-col">
            <CheckoutHeader
                currentStep={1}
                currencyCode={sanctuary.currency}
                conciergePhoneDisplay={conciergePhoneDisplay}
                folioReferenceLabel={folioReferenceLabel}
                rateGuaranteeLabel="Best Direct Sanctuary Rate Guaranteed"
                brandLogoUrl="/aurelia-logo-light.png"
            />

            <main className="flex-1">
                <CheckoutMasthead
                    currentStep={1}
                    sanctuaryName={sanctuary.name}
                    sanctuaryRegion={sanctuary.region}
                    suiteName={accommodation.name}
                />

                <CheckoutCoordinator
                    accommodationCategoryId={accommodation.id}
                    roomUnitId={selectedRoomUnit?.id}
                    sanctuaryId={sanctuary.id}
                    sanctuaryName={sanctuary.name}
                    suiteName={accommodation.name}
                    suiteCategoryLabel={accommodation.category || 'Signature Sanctuary'}
                    suiteHeroImageUrl={
                        typeof accommodation.mediaData === 'object' &&
                        accommodation.mediaData !== null &&
                        !Array.isArray(accommodation.mediaData) &&
                        typeof accommodation.mediaData.heroImage === 'string'
                            ? accommodation.mediaData.heroImage
                            : '/limestone-villa.png'
                    }
                    arrivalHubLabel={sanctuary.region}
                    currency={sanctuary.currency}
                    nightlyRate={Number(accommodation.basePriceNightly)}
                    taxRatePercent={accommodation.vatRate}
                    cityTaxPerGuest={accommodation.cityTaxPerGuest}
                    cleaningFee={accommodation.cleaningFee}
                    initialCheckInDate={checkInDate}
                    initialCheckOutDate={checkOutDate}
                    bookedRanges={bookedRanges}
                    guestsCount={guestsCount}
                    addOnOptions={addOnOptions}
                    hostLiaison={hostLiaison}
                    returnHref={`/accommodations/${accommodation.slug}`}
                    isAuthenticated={Boolean(authenticatedUser)}
                    initialPatron={initialPatron}
                    confirmReservationAction={confirmReservationAction}
                    maxGuests={accommodation.maxOccupancy}
                />
            </main>

            <Footer />
        </div>
    );
}