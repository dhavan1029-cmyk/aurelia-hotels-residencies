import React from 'react';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/config/prisma';
import { getAuthenticatedUser } from '@/lib/hotel/actions/auth';
import { confirmReservationAction } from '@/lib/hotel/actions/checkout';
import { CurrencyCode, PillowType } from '@/app/generated/prisma/enums';
import { CheckoutPage } from '@/components/pages/hotel/CheckoutPage';
import type { CheckoutInitialPatron } from '@/components/hotel/checkout/CheckoutCoordinator';
import type {
    CheckoutAddOnExtra,
    CheckoutAddOnOption,
    CheckoutAddOnSlot,
} from '@/components/hotel/checkout/CheckoutSensoryAndAddOns';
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

function calculateNightsUtc(checkInIso: string, checkOutIso: string): number {
    const start = new Date(`${checkInIso}T00:00:00Z`).getTime();
    const end = new Date(`${checkOutIso}T00:00:00Z`).getTime();
    return Math.max(0, Math.round((end - start) / (1000 * 60 * 60 * 24)));
}

function parseSlotsJson(raw: unknown): CheckoutAddOnSlot[] {
    if (!Array.isArray(raw)) return [];
    const result: CheckoutAddOnSlot[] = [];

    for (const item of raw) {
        if (item && typeof item === 'object' && !Array.isArray(item)) {
            const obj = item as Record<string, unknown>;
            if (typeof obj.id === 'string' && typeof obj.label === 'string') {
                result.push({
                    id: obj.id,
                    label: obj.label,
                    timeDisplay:
                        typeof obj.timeDisplay === 'string'
                            ? obj.timeDisplay
                            : typeof obj.time === 'string'
                            ? obj.time
                            : '',
                    time: typeof obj.time === 'string' ? obj.time : '',
                    maxCapacity:
                        typeof obj.maxCapacity === 'number' ? obj.maxCapacity : undefined,
                });
            }
        }
    }

    return result;
}

function parseExtrasJson(raw: unknown): CheckoutAddOnExtra[] {
    if (!Array.isArray(raw)) return [];
    const result: CheckoutAddOnExtra[] = [];

    for (const item of raw) {
        if (item && typeof item === 'object' && !Array.isArray(item)) {
            const obj = item as Record<string, unknown>;
            if (
                typeof obj.id === 'string' &&
                typeof obj.title === 'string' &&
                typeof obj.price === 'number'
            ) {
                result.push({
                    id: obj.id,
                    title: obj.title,
                    description:
                        typeof obj.description === 'string' ? obj.description : undefined,
                    price: obj.price,
                });
            }
        }
    }

    return result;
}

function parseOperatingDays(raw: unknown): number[] | undefined {
    if (!Array.isArray(raw)) return undefined;
    const days = raw.filter(function (d): d is number {
        return typeof d === 'number' && Number.isInteger(d) && d >= 0 && d <= 6;
    });
    return days.length > 0 ? days : undefined;
}

// ============================================================================
// 2. SERVER ROUTE
// ============================================================================

export default async function CheckoutRoute({ searchParams }: CheckoutRouteProps) {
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

    const checkInUtc = new Date(`${rawCheckIn}T00:00:00Z`);
    const checkOutUtc = new Date(`${rawCheckOut}T00:00:00Z`);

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
                    diningVenues: {
                        orderBy: { name: 'asc' },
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
                where: {
                    maintenanceFlag: false,
                    ...(params.roomUnitId ? { id: params.roomUnitId } : {}),
                },
                take: 1,
            },
            rateRules: {
                where: {
                    isActive: true,
                    startDate: { lte: checkOutUtc },
                    endDate: { gte: checkInUtc },
                },
                orderBy: { createdAt: 'desc' },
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

    // 3. Enforce RateRule & AccommodationCategory stay restrictions
    const nightsCount = calculateNightsUtc(rawCheckIn, rawCheckOut);
    const activeRule = accommodation.rateRules[0] ?? null;

    const requiredMinNights = Math.max(
        accommodation.minStayNights,
        activeRule?.minimumStayNights ?? 1
    );

    if (nightsCount < requiredMinNights) {
        redirect(
            `/accommodations/${accommodation.slug}?checkIn=${rawCheckIn}&checkOut=${rawCheckOut}&error=min-stay`
        );
    }

    if (activeRule?.closedForArrival) {
        const ruleStartIso = activeRule.startDate.toISOString().slice(0, 10);
        const ruleEndIso = activeRule.endDate.toISOString().slice(0, 10);
        if (rawCheckIn >= ruleStartIso && rawCheckIn <= ruleEndIso) {
            redirect(
                `/accommodations/${accommodation.slug}?checkIn=${rawCheckIn}&checkOut=${rawCheckOut}&error=closed-arrival`
            );
        }
    }

    if (activeRule?.closedForDeparture) {
        const ruleStartIso = activeRule.startDate.toISOString().slice(0, 10);
        const ruleEndIso = activeRule.endDate.toISOString().slice(0, 10);
        if (rawCheckOut >= ruleStartIso && rawCheckOut <= ruleEndIso) {
            redirect(
                `/accommodations/${accommodation.slug}?checkIn=${rawCheckIn}&checkOut=${rawCheckOut}&error=closed-departure`
            );
        }
    }

    const effectiveNightlyRate =
        activeRule?.fixedOverridePrice != null
            ? Number(activeRule.fixedOverridePrice)
            : Math.round(
                  Number(accommodation.basePriceNightly) * (activeRule?.multiplier ?? 1.0)
              );

    const sanctuary = accommodation.sanctuary;
    const experienceIds = sanctuary.experiences.map(function (e) {
        return e.id;
    });
    const venueTitles = sanctuary.diningVenues.map(function (v) {
        return v.name;
    });

    // 4. Fetch bookable unit count, active room bookings, and activity slot bookings in parallel
    const [activeUnitsCount, activeBookings, activityLineItems] = await Promise.all([
        prisma.roomUnit.count({
            where: {
                accommodationId: accommodation.id,
                maintenanceFlag: false,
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
        prisma.bookingLineItem.findMany({
            where: {
                scheduledDate: {
                    gte: checkInUtc,
                    lte: new Date(`${rawCheckOut}T23:59:59Z`),
                },
                booking: {
                    status: { in: ['CONFIRMED', 'CHECKED_IN', 'GUARANTEED'] },
                },
                OR: [
                    { experienceId: { in: experienceIds } },
                    {
                        itemType: 'DINING_RESERVATION',
                        title: { in: venueTitles },
                    },
                ],
            },
            select: {
                experienceId: true,
                itemType: true,
                title: true,
                scheduledDate: true,
                scheduledTime: true,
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

    // Build per-item bookedCountsByDateSlot maps: key = `${YYYY-MM-DD}__${slotId}`
    const experienceBookedCounts = new Map<string, Record<string, number>>();
    for (const exp of sanctuary.experiences) {
        experienceBookedCounts.set(exp.id, {});
    }

    const venueBookedCounts = new Map<string, Record<string, number>>();
    for (const venue of sanctuary.diningVenues) {
        venueBookedCounts.set(venue.name, {});
    }

    for (const item of activityLineItems) {
        if (!item.scheduledDate || !item.scheduledTime) continue;
        const dateIso = item.scheduledDate.toISOString().slice(0, 10);
        const scheduledTimeStr =
            item.scheduledTime instanceof Date
                ? item.scheduledTime.toISOString().slice(11, 16)
                : String(item.scheduledTime);

        if (item.experienceId && experienceBookedCounts.has(item.experienceId)) {
            const exp = sanctuary.experiences.find(function (e) {
                return e.id === item.experienceId;
            });
            const slots = parseSlotsJson(exp?.dailySlots);
            const matchedSlot = slots.find(function (s) {
                return (
                    s.id === scheduledTimeStr ||
                    s.label === scheduledTimeStr ||
                    s.time === scheduledTimeStr ||
                    s.timeDisplay === scheduledTimeStr
                );
            });
            if (matchedSlot) {
                const map = experienceBookedCounts.get(item.experienceId)!;
                const key = `${dateIso}__${matchedSlot.id}`;
                map[key] = (map[key] ?? 0) + 1;
            }
        } else if (
            item.itemType === 'DINING_RESERVATION' &&
            venueBookedCounts.has(item.title)
        ) {
            const venue = sanctuary.diningVenues.find(function (v) {
                return v.name === item.title;
            });
            const slots = parseSlotsJson(venue?.dailySlots);
            const matchedSlot = slots.find(function (s) {
                return (
                    s.id === scheduledTimeStr ||
                    s.label === scheduledTimeStr ||
                    s.time === scheduledTimeStr ||
                    s.timeDisplay === scheduledTimeStr
                );
            });
            if (matchedSlot) {
                const map = venueBookedCounts.get(item.title)!;
                const key = `${dateIso}__${matchedSlot.id}`;
                map[key] = (map[key] ?? 0) + 1;
            }
        }
    }

    const guestsCount = parsePositiveInt(params.guestsCount, 2);
    const selectedRoomUnit = accommodation.roomUnits[0];

    const experienceAddOnOptions: CheckoutAddOnOption[] = sanctuary.experiences.map(
        function (exp) {
            return {
                id: exp.id,
                kind: 'EXPERIENCE',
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
                operatingDays: parseOperatingDays(exp.operatingDays),
                dailySlots: parseSlotsJson(exp.dailySlots),
                optionalAddOns: parseExtrasJson(exp.optionalAddOns),
                bookedCountsByDateSlot: experienceBookedCounts.get(exp.id) || {},
            };
        }
    );

    const diningAddOnOptions: CheckoutAddOnOption[] = sanctuary.diningVenues.map(
        function (venue) {
            return {
                id: venue.id,
                kind: 'DINING_RESERVATION',
                title: venue.name,
                categoryTag: venue.cuisineType || 'Michelin & Sanctuary Dining',
                description: venue.description || '',
                pricePerPerson: Number(venue.tastingMenuPrice ?? 0),
                currency: venue.currency || sanctuary.currency,
                operatingDays: parseOperatingDays(venue.operatingDays),
                dailySlots: parseSlotsJson(venue.dailySlots),
                optionalAddOns: parseExtrasJson(venue.optionalAddOns),
                seatingOptions: Array.isArray(venue.seatingOptions)
                    ? venue.seatingOptions.filter(function (s): s is string {
                          return typeof s === 'string';
                      })
                    : undefined,
                bookedCountsByDateSlot: venueBookedCounts.get(venue.name) || {},
            };
        }
    );

    const addOnOptions: CheckoutAddOnOption[] = [
        ...experienceAddOnOptions,
        ...diningAddOnOptions,
    ];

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

    const suiteHeroImageUrl =
        typeof accommodation.mediaData === 'object' &&
        accommodation.mediaData !== null &&
        !Array.isArray(accommodation.mediaData) &&
        typeof accommodation.mediaData.heroImage === 'string'
            ? accommodation.mediaData.heroImage
            : '/limestone-villa.png';

    return (
        <CheckoutPage
            currentStep={1}
            currencyCode={sanctuary.currency as CurrencyCode}
            conciergePhoneDisplay={conciergePhoneDisplay}
            folioReferenceLabel={folioReferenceLabel}
            sanctuaryName={sanctuary.name}
            sanctuaryRegion={sanctuary.region}
            suiteName={accommodation.name}
            accommodationCategoryId={accommodation.id}
            roomUnitId={selectedRoomUnit?.id}
            sanctuaryId={sanctuary.id}
            suiteCategoryLabel={accommodation.category || 'Signature Sanctuary'}
            suiteHeroImageUrl={suiteHeroImageUrl}
            arrivalHubLabel={sanctuary.region}
            nightlyRate={effectiveNightlyRate}
            taxRatePercent={accommodation.vatRate}
            cityTaxPerGuest={accommodation.cityTaxPerGuest}
            cleaningFee={accommodation.cleaningFee ?? 0}
            initialCheckInDate={rawCheckIn}
            initialCheckOutDate={rawCheckOut}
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
    );
}