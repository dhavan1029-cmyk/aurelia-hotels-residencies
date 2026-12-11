import { notFound, redirect } from 'next/navigation';
import { prisma } from '@/lib/config/prisma';
import CheckoutPage from '@/components/pages/hotel/CheckoutPage';
import { confirmReservationAction } from '@/lib/hotel/actions/checkout';
import { getAuthenticatedUser } from '@/lib/hotel/actions/auth';
import type { AccommodationBookingContext } from '@/lib/hotel/mappers/AccommodationDetailsMapper';
import {
    ArrivalWindowOption,
    PatronFormData,
    PatronSectionData,
} from '@/components/hotel/checkout/PatronAndLogistics';
import {
    AddOnCategoryType,
    AddOnItem,
    ComfortAndAddOnsData,
    PillowOption,
    SovereignVoucherData,
} from '@/components/hotel/checkout/ComfortAndAddOns';
import { CheckoutHeaderData } from '@/components/hotel/checkout/Header';
import {
    FolioStayDetails,
} from '@/components/hotel/checkout/CheckoutFolioRail';
import type { CheckoutInteractiveInitialData } from '@/components/hotel/checkout/CheckoutInteractive';
import { CurrencyCode, getCurrencySymbol } from '@/lib/data/currencyCatalog';
import { CountryIso2 } from '@/lib/data/phoneValidator';


export const metadata = {
    title: 'Bespoke Guest Checkout & Sovereign Reservation | Aurelia Hotels & Residences',
    description:
        'Complete encrypted sanctuary reservation, diplomatic harbor arrival coordination, and bespoke comfort calibrations for Aurelia Hotels & Residences.',
};

// ============================================================================
// HELPER UTILITIES
// ============================================================================

function mapToCategoryType(categoryStr?: string | null): AddOnCategoryType {
    switch (categoryStr) {
        case 'MARINE_CHARTER':
            return 'NAUTICAL_CHARTER';
        case 'THERMAL_WELLNESS':
            return 'WELLNESS_SPA';
        case 'FINE_DINING':
            return 'GASTRONOMY';
        case 'WINE_TASTING':
            return 'ENOLOGY';
        case 'CULTURAL_HERITAGE':
            return 'TERROIR_CRAFT';
        case 'PRIVATE_TRANSFER':
            return 'BESPOKE_TRANSFER';
        default:
            return 'CELLAR_PROVISION';
    }
}

function normalizeIsoDateString(rawDate?: string | null): string | null {
    if (!rawDate) return null;
    const clean = rawDate.trim();
    const isoPattern = /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/;
    if (!isoPattern.test(clean)) {
        return null;
    }
    return clean;
}

function calculateNights(startIso: string, endIso: string): number {
    try {
        const [sy, sm, sd] = startIso.split('-').map(Number);
        const [ey, em, ed] = endIso.split('-').map(Number);
        const start = new Date(sy, sm - 1, sd);
        const end = new Date(ey, em - 1, ed);
        const diffTime = end.getTime() - start.getTime();
        const nights = Math.round(diffTime / (1000 * 60 * 60 * 24));
        return nights;
    } catch {
        return 0;
    }
}

// ============================================================================
// SERVER COMPONENT CONTROLLER
// ============================================================================

export default async function Page({
    searchParams,
}: {
    searchParams: Promise<{
        sanctuary?: string;
        accommodation?: string;
        suite?: string;
        slug?: string;
        checkInDate?: string;
        checkIn?: string;
        checkOutDate?: string;
        checkOut?: string;
        adults?: string;
        guests?: string;
        guestsCount?: string;
        currency?: string;
    }>;
}) {
    const params = await searchParams;

    // 1. Enforce Guard: Prevent direct URL access without suite identification
    const suiteSlug = params.accommodation || params.suite || params.slug;
    if (!suiteSlug) {
        redirect('/accommodations');
    }

    const rawCheckIn = params.checkInDate || params.checkIn;
const rawCheckOut = params.checkOutDate || params.checkOut;

const today = new Date();

    // Default check-in = today + 5 days
    const defaultCheckIn = new Date(today);
    defaultCheckIn.setDate(defaultCheckIn.getDate() + 5);
    
    // Default check-out = check-in + 15 days
    const defaultCheckOut = new Date(defaultCheckIn);
    defaultCheckOut.setDate(defaultCheckOut.getDate() + 15);
    
    const checkInDateStr = normalizeIsoDateString(rawCheckIn)
    
    const checkOutDateStr = normalizeIsoDateString(rawCheckOut)
    

    const nightsCount = calculateNights(checkInDateStr || defaultCheckIn.toISOString().split("T")[0], checkOutDateStr || defaultCheckOut.toISOString().split("T")[0]);
    if (nightsCount <= 0) {
        redirect(`/accommodations/${encodeURIComponent(suiteSlug)}`);
    }

    // 3. Resolve Party Occupancy
    const rawGuests = params.guestsCount || params.guests || params.adults || '2';
    const adultsCount = rawGuests && !isNaN(Number(rawGuests)) ? Math.max(1, parseInt(rawGuests, 10)) : 1;

    // 4. Resolve Authenticated Patron Session
    const authenticatedUser = await getAuthenticatedUser({ lightweight: false });
    const profile = authenticatedUser?.profile || null;
    const isAuthenticated = !!authenticatedUser;

    // 5. Query Database for Accommodation and Sanctuary
    const sanctuaryQuery = params.sanctuary
        ? { slug: params.sanctuary }
        : {
              accommodations: {
                  some: {
                      slug: suiteSlug,
                  },
              },
          };

    const sanctuary = await prisma.sanctuary.findFirst({
        where: sanctuaryQuery,
        include: {
            accommodations: {
                where: {
                    slug: suiteSlug,
                },
            },
            experiences: true,
            staff: {
                where: {
                    OR: [
                        { role: { equals: 'MAJORDOMO' } },
                        { role: { equals: 'SOMMELIER' } },
                    ],
                },
                take: 1,
            },
        },
    });

    if (!sanctuary || sanctuary.accommodations.length === 0) {
        notFound();
    }

    const selectedAccommodation = sanctuary.accommodations[0];
    const hostStaff = sanctuary.staff[0];

    // 6. Normalize Currency from Database Data
    const rawCurrency = params.currency || selectedAccommodation.currency || sanctuary.currency;
    const currencyCode = rawCurrency.trim().toUpperCase() as CurrencyCode;
    const currencySymbol = getCurrencySymbol(currencyCode);
    const nightlyRate = Number(selectedAccommodation.basePriceNightly);

    // 7. Dynamic Add-On Experiences from Sanctuary Registry
    const addOnOptions: AddOnItem[] = sanctuary.experiences.map(function (exp) {
        const itemType = mapToCategoryType(exp.category);
        return {
            id: exp.id,
            itemType,
            categoryGroup: itemType === 'BESPOKE_TRANSFER' ? 'ARRIVAL_LOGISTICS' : 'SIGNATURE_EXPERIENCE',
            badge: exp.tagline || exp.category,
            title: exp.title,
            description: exp.tagline || exp.title,
            price: Number(exp.pricePerPerson),
            currencyCode,
            currencySymbol,
            pricingUnit: 'per party',
            durationOrSchedule: exp.durationMinutes ? `${exp.durationMinutes} MIN` : undefined,
            defaultSelected: false,
            isPriorityRecommendation: false,
        };
    });

    // 8. Dynamic Header Data
    const userFullName = authenticatedUser
        ? `${authenticatedUser.title ? authenticatedUser.title + ' ' : ''}${authenticatedUser.firstName || ''} ${authenticatedUser.lastName || ''}`.trim()
        : '';

    const headerData: CheckoutHeaderData = {
        currencySymbol,
        currencyCode,
        conciergePhone: hostStaff?.phone || sanctuary.contactPhone,
        sanctuaryFolioCode: authenticatedUser?.sovereignKeyNumber || sanctuary.code,
        currentUser: authenticatedUser
            ? {
                  fullName: userFullName || 'Esteemed Patron',
                  tierLabel:
                      authenticatedUser.sovereignTier === 'IMPERIAL_HONORARY'
                          ? 'IMPERIAL HONORARY FELLOW'
                          : authenticatedUser.sovereignTier === 'SOVEREIGN_KEY'
                          ? 'SOVEREIGN KEY HOLDER'
                          : 'SOVEREIGN EXPLORER',
                  avatarUrl: undefined,
              }
            : undefined,
        steps: [
            {
                id: 'guest-details',
                stepNumber: '01',
                label: 'Patron Identity & Logistics',
                isCompleted: false,
                isActive: true,
            },
            {
                id: 'bespoke-addons',
                stepNumber: '02',
                label: 'Comfort & Curated Encounters',
                isCompleted: false,
                isActive: false,
            },
            {
                id: 'payment-guarantee',
                stepNumber: '03',
                label: 'Sovereign Folio Guarantee',
                isCompleted: false,
                isActive: false,
            },
        ],
    };

    // 9. Pure Dynamic Patron Form Data (Zero hardcoded defaults)
    const dietaryDisplay =
        profile?.dietaryRestrictions && profile.dietaryRestrictions.length > 0
            ? profile.dietaryRestrictions.filter(function (d) { return d !== 'None'; }).join(', ')
            : '';

    let accompanyingGuest = '';
    if (profile?.registeredCompanions) {
        try {
            const parsed =
                typeof profile.registeredCompanions === 'string'
                    ? JSON.parse(profile.registeredCompanions as string)
                    : profile.registeredCompanions;
            if (Array.isArray(parsed) && parsed.length > 0) {
                accompanyingGuest = parsed[0]?.fullName || '';
            }
        } catch {
            accompanyingGuest = '';
        }
    }

    const userCountryIso = (authenticatedUser?.phoneCountryIso as CountryIso2) || 'IT';

    const patronFormData: Partial<PatronFormData> = authenticatedUser
        ? {
              title: authenticatedUser.title || '',
              firstName: authenticatedUser.firstName || '',
              lastName: authenticatedUser.lastName || '',
              email: authenticatedUser.email || '',
              phoneCountryIso: userCountryIso,
              phoneNumber: authenticatedUser.phoneNumber ? authenticatedUser.phoneNumber.replace(/^\+\d+\s*/, '') : '',
              isPhoneValid: Boolean(authenticatedUser.phoneNumber && authenticatedUser.phoneNumber.length >= 7),
              countryOfResidence: authenticatedUser.nationality || userCountryIso,
              accompanyingGuestName: accompanyingGuest,
              selectedArrivalWindowId: 'window-standard',
              transportDesignation: '',
              dietaryAndCellarNuances: dietaryDisplay,
          }
        : {
              title: '',
              firstName: '',
              lastName: '',
              email: '',
              phoneCountryIso: 'IT',
              phoneNumber: '',
              isPhoneValid: false,
              countryOfResidence: 'IT',
              accompanyingGuestName: '',
              selectedArrivalWindowId: 'window-standard',
              transportDesignation: '',
              dietaryAndCellarNuances: '',
          };

    // Dynamic arrival window definitions derived from sanctuary arrival guides
    const arrivalWindows: ArrivalWindowOption[] = [
        {
            id: 'window-standard',
            badge: 'STANDARD SANCTUARY CHECK-IN',
            timeRange: '15:00 — 18:00',
            description: `Sanctuary reception at ${sanctuary.name}.`,
            iconType: 'early',
        },
        {
            id: 'window-sunset',
            badge: 'GOLDEN HOUR DUSK RECEPTION',
            timeRange: '18:00 — 21:00',
            description: 'Terrace arrival and evening concierge greeting.',
            iconType: 'sunset',
        },
        {
            id: 'window-charter',
            badge: 'PRIVATE TRANSFER / LATE CHECK-IN',
            timeRange: '21:00 — 02:00',
            description: 'Private harbor disembarkation or after-hours sanctuary arrival.',
            iconType: 'charter',
        },
    ];

    const patronSectionData: PatronSectionData = {
        isAuthenticated,
        patronName: userFullName || undefined,
        patronFolioCode: authenticatedUser?.sovereignKeyNumber || undefined,
        initialFormValues: patronFormData,
        arrivalWindows,
    };

    // 10. Dynamic Comfort & Add-Ons Configuration
    const pillowOptions: PillowOption[] = [
        {
            id: 'bespoke-goose-down',
            title: 'Bespoke Goose Down & Silk Casing',
            description: 'Triple-chambered goose down wrapped in pure mulberry silk.',
            badge: 'SIGNATURE BASELINE',
            loftTag: 'ULTRA-SOFT • ORGANIC',
        },
        {
            id: 'organic-latex-wool',
            title: 'Organic Botanical Latex & Alpine Wool',
            description: 'Natural Talalay core with thermo-regulating virgin merino wool.',
            badge: 'ANATOMICAL SUPPORT',
            loftTag: 'MEDIUM CONTOUR • BREATHABLE',
        },
        {
            id: 'mulberry-silk-fill',
            title: 'Mulberry Silk Floss & Sea Salt Gel',
            description: 'Layered silk fiber infused with cooling crystalline sea minerals.',
            badge: 'DERMAL CELLULAR CALM',
            loftTag: 'CHILLED • HYPOALLERGENIC',
        },
    ];

    let resolvedPillowId: PillowOption['id'] = 'bespoke-goose-down';
    if (profile?.preferredPillowLeft) {
        const norm = profile.preferredPillowLeft.toLowerCase();
        if (norm.includes('latex') || norm.includes('wool')) {
            resolvedPillowId = 'organic-latex-wool';
        } else if (norm.includes('silk')) {
            resolvedPillowId = 'mulberry-silk-fill';
        }
    }

    const discountPercent =
        authenticatedUser?.sovereignTier === 'IMPERIAL_HONORARY'
            ? 20
            : authenticatedUser?.sovereignTier === 'SOVEREIGN_KEY'
            ? 15
            : authenticatedUser
            ? 10
            : 0;

    const baseTotalBeforeDiscount = nightlyRate * nightsCount;
    const sovereignDiscountAmount = (baseTotalBeforeDiscount * discountPercent) / 100;

    const sovereignVoucher: SovereignVoucherData | undefined = authenticatedUser && discountPercent > 0
        ? {
              discountAmount: sovereignDiscountAmount,
              currencyCode,
              currencySymbol,
              promoCode: `SOV-${(authenticatedUser.sovereignKeyNumber || 'GUEST').slice(-4)}`,
              folioCode: authenticatedUser.sovereignKeyNumber || undefined,
          }
        : undefined;

    const comfortAndAddOnsData: ComfortAndAddOnsData = {
        pillowOptions,
        defaultPillowId: resolvedPillowId,
        initialTemperatureCelsius: Number(profile?.idealRoomTemperatureCelsius ?? 19.5),
        minTemperatureCelsius: 16,
        maxTemperatureCelsius: 24,
        temperatureStep: 0.5,
        addOns: addOnOptions,
        voucher: sovereignVoucher,
        currencyCode,
        currencySymbol,
        returnHref: `/accommodations/${selectedAccommodation.slug}`,
    };

    // 11. Pure Dynamic Stay Details
    const stayDetails: FolioStayDetails = {
        suiteId: selectedAccommodation.id,
        suiteName: selectedAccommodation.name,
        suiteSlug: selectedAccommodation.slug,
        sanctuaryName: sanctuary.name,
        sanctuaryLocation: `${sanctuary.city}, ${sanctuary.region}`,
        checkInDate: checkInDateStr || defaultCheckIn.toISOString().split("T")[0],
        checkOutDate: checkOutDateStr || defaultCheckOut.toISOString().split("T")[0],
        nightsCount,
        guestsCount: adultsCount,
        baseRateNightly: nightlyRate,
        currencyCode,
        currencySymbol,
        maxGuests: selectedAccommodation.maxOccupancy || 4,
    };

    // 12. Master initialData Object for Coordinator
    const initialData: CheckoutInteractiveInitialData = {
        header: headerData,
        patron: patronSectionData,
        comfortAndAddOns: comfortAndAddOnsData,
        stayDetails,
        currencyCode,
        currencySymbol,
        sanctuarySlug: sanctuary.slug,
        suiteSlug: selectedAccommodation.slug,
        isAuthenticated,
        sovereignTier: authenticatedUser?.sovereignTier || null,
        returnHref: `/accommodations/${selectedAccommodation.slug}`,
    };

    // 13. Typed Booking Context Contract
    const bookingParams: AccommodationBookingContext = {
        sanctuaryId: sanctuary.id,
        sanctuarySlug: sanctuary.slug,
        sanctuaryName: sanctuary.name,
        sanctuaryCode: sanctuary.code,
        accommodationId: selectedAccommodation.id,
        suiteSlug: selectedAccommodation.slug,
        suiteName: selectedAccommodation.name,
        checkInDate: checkInDateStr || defaultCheckIn.toISOString().split("T")[0],
        checkOutDate: checkOutDateStr || defaultCheckOut.toISOString().split("T")[0],
        nightsCount,
        guestsCount: adultsCount,
        baseRateNightly: nightlyRate,
        currency: currencyCode,
        currencySymbol,
        sovereignDiscountPercent: discountPercent > 0 ? discountPercent : undefined,
    };

    return (
        <CheckoutPage
            bookingParams={bookingParams}
            initialData={initialData}
            onConfirmReservation={confirmReservationAction}
        />
    );
}
