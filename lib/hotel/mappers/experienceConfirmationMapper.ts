import { createHash } from 'node:crypto';
import type {
    ExperienceConfirmationPageData,
    ExperienceConfirmationHeroData,
    NauticalBoardingPassData,
    HarborLogisticsData,
} from '@/components/hotel/experiences/confirmation/experienceConfirmation';

// ============================================================================
// 1. STRICT PRISMA INPUT CONTRACT MATCHING USER DATABASE MODELS
// ============================================================================

export interface BookingWithExperienceConfirmationRelations {
    id: string;
    bookingReference: string;
    userId?: string | null;
    sanctuaryId: string;
    accommodationId: string;
    roomUnitId?: string | null;
    checkInDate: Date;
    checkOutDate: Date;
    numberOfNights: number;
    adultsCount: number;
    childrenCount: number;
    specialRequests?: string | null;
    status: string; // BookingStatus enum or string
    currency: string;
    roomNightlyTotal: number;
    experiencesTotal: number;
    taxesAndServiceTotal: number;
    cityTaxTotal: number;
    grandTotal: number;
    depositPaid: number;
    balanceDueAtCheckIn: number;
    qrCodeData?: string | null;
    createdAt: Date;
    updatedAt: Date;
    assignedMajordomoId?: string | null;

    // Explicit Guest Fields on Booking model
    guestTitle?: string | null;
    guestFirstName?: string | null;
    guestLastName?: string | null;
    guestEmail?: string | null;
    guestPhone?: string | null;
    guestCountryIso?: string | null;
    accompanyingGuestName?: string | null;

    // Customization & Nuances on Booking model
    selectedArrivalWindowId?: string | null;
    transportDesignation?: string | null;
    dietaryAndCellarNuances?: string | null;
    selectedPillowId?: string | null;
    targetTemperatureCelsius?: number | null;
    sovereignDiscountTotal?: number | null;
    voucherCodeApplied?: string | null;

    // Relational Inclusions
    accommodationCategory?: {
        id: string;
        name: string;
        slug?: string;
        code?: string;
    } | null;

    assignedMajordomo?: {
        id: string;
        name: string;
        roleTag?: string | null;
        contactPhone?: string | null;
        directPhoneDisplay?: string | null;
        directPhoneTel?: string | null;
        avatarUrl?: string | null;
    } | null;

    roomUnit?: {
        id: string;
        unitCode: string;
        floor?: number | null;
    } | null;

    sanctuary: {
        id: string;
        slug: string;
        code: string;
        name: string;
        tagline?: string;
        city: string;
        region: string;
        country: string;
        latitude: number;
        longitude: number;
        timezone?: string;
        currency: string;
        contactPhone: string;
        contactEmail: string;
        mediaData: unknown;
        arrivalGuide?: unknown;
        diningVenues?: Array<{
            id: string;
            name: string;
            cuisineType: string;
            michelinStars?: number | null;
            hours: string;
            dressCode?: string;
        }>;
    };

    lineItems?: Array<{
        id: string;
        bookingId: string;
        itemType: string;
        title: string;
        description?: string | null;
        quantity: number;
        unitPrice: number;
        totalPrice?: number | null;
        currency: string;
        scheduledDate?: Date | null;
        scheduledTime?: Date | null;
        durationMinutes?: number | null;
        experienceId?: string | null;
        experience?: {
            id: string;
            sanctuaryId: string;
            slug: string;
            title: string;
            category: string;
            tagline: string;
            durationMinutes: number;
            pricePerPerson: number;
            currency: string;
            maxPartySize: number;
            mediaData: unknown;
            narrative: unknown;
            scheduleData: unknown;
        } | null;
    }>;

    folio?: {
        id: string;
        bookingId: string;
        status: string;
        currency: string;
        paymentMethodType?: string | null;
        cardBrand?: string | null;
        cardLast4?: string | null;
        gatewayReferenceId?: string | null;
        payments?: unknown;
    } | null;
}

// ============================================================================
// 2. FORMATTING & CRYPTOGRAPHIC HELPERS
// ============================================================================

function formatCoordinates(lat: number, lng: number): string {
    const latDir = lat >= 0 ? 'N' : 'S';
    const lngDir = lng >= 0 ? 'E' : 'W';
    return `${Math.abs(lat).toFixed(4)}°${latDir} ${Math.abs(lng).toFixed(4)}°${lngDir}`;
}

function formatDateDisplay(date: Date): string {
    return date.toLocaleDateString('en-US', {
        weekday: 'long',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

function formatTimeString(date?: Date | null, fallback = '08:30 AM'): string {
    if (!date) return fallback;
    try {
        return date.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
        });
    } catch {
        return fallback;
    }
}

function formatCurrencyAmount(amount: number, currency = 'EUR'): string {
    const symbols: Record<string, string> = {
        EUR: '€',
        USD: '$',
        GBP: '£',
        CHF: 'CHF ',
        JPY: '¥',
    };
    const symbol = symbols[currency.toUpperCase()] || `${currency.toUpperCase()} `;
    return `${symbol}${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function buildSha256LedgerHash(bookingReference: string, patronName: string): string {
    return createHash('sha256')
        .update(`AURELIA-MARITIME:${bookingReference}:${patronName}`)
        .digest('hex');
}

// ============================================================================
// 3. MASTER MAPPER FUNCTION
// ============================================================================

export function mapBookingToExperienceConfirmation(
    booking: BookingWithExperienceConfirmationRelations
): ExperienceConfirmationPageData {
    // 1. Resolve Patron Identity directly from Booking fields
    const title = booking.guestTitle ? `${booking.guestTitle.trim()} ` : '';
    const firstName = booking.guestFirstName?.trim() || 'Esteemed';
    const lastName = booking.guestLastName?.trim() || 'Patron';
    const patronName = `${title}${firstName} ${lastName}`.trim();

    // 2. Identify the Experience line item from lineItems
    const experienceLineItem =
        booking.lineItems?.find(function (item) {
            return item.itemType === 'EXPERIENCE' || Boolean(item.experience);
        }) || booking.lineItems?.[0];

    const experience = experienceLineItem?.experience;
    const expMedia = (experience?.mediaData as Record<string, string> | null) || {};
    const expSchedule = (experience?.scheduleData as Record<string, string> | null) || {};
    const sanctuaryMedia = (booking.sanctuary.mediaData as Record<string, string> | null) || {};

    // 3. Resolve Suite & Room Designation
    const suiteName = booking.accommodationCategory?.name || 'Sanctuary Ocean Suite';
    const suiteLabel = booking.roomUnit?.unitCode
        ? `Suite ${booking.roomUnit.unitCode}`
        : suiteName;

    // 4. Resolve Timing & Departure
    const departureTime =
        expSchedule.departureTime ||
        formatTimeString(experienceLineItem?.scheduledTime, '08:30 AM');
    const scheduledDateObj =
        experienceLineItem?.scheduledDate ||
        experienceLineItem?.scheduledTime ||
        booking.checkInDate;
    const departureDateDisplay = formatDateDisplay(new Date(scheduledDateObj));

    // 5. Course Title and Narrative Description
    const courseTitle =
        experience?.title ||
        experienceLineItem?.title ||
        'Private Riva Aquarama Faraglioni & Capri Maritime Expedition';

    const courseDescription =
        experience?.tagline ||
        experienceLineItem?.description ||
        'Circumnavigating the Li Galli archipelago and Faraglioni spires with secluded cove anchoring, coastal grotto passages, and bespoke deep Tyrrhenian swim intervals.';

    // 6. Total Party Size
    const totalGuests = Math.max(booking.adultsCount + booking.childrenCount, experienceLineItem?.quantity || 1);

    // 7. Balance Due and Settlement Modality
    const balanceDue = booking.balanceDueAtCheckIn;
    const balanceDueDisplay = formatCurrencyAmount(balanceDue, booking.currency);
    const isSettled = balanceDue <= 0.01;
    const balanceStatus = isSettled ? 'Fully Attested' : 'Payable at Harbor';

    const paymentMethodLabel = booking.folio?.paymentMethodType
        ? booking.folio.paymentMethodType.replace(/_/g, ' ')
        : 'FOLIO LEDGER';

    const settlementModality = isSettled
        ? `Inscribed to Master Residence Folio — ${suiteLabel}`
        : `${paymentMethodLabel} Guarantee • Balance at Harbor Berth`;

    // 8. Cryptographic QR and Hash Payloads
    const qrProtocolPayload =
        booking.qrCodeData ||
        `AURELIA://MARITIME/${booking.bookingReference}/${firstName}-${lastName}`.toUpperCase().replace(/\s+/g, '-');
    const sha256Hash = buildSha256LedgerHash(booking.bookingReference, patronName);

    // 9. Assembled Hero Data
    const hero: ExperienceConfirmationHeroData = {
        referenceCode: booking.bookingReference,
        statusBadge:
            booking.status === 'CONFIRMED' || isSettled
                ? 'ATTESTED • PRIVATE CHARTER CONFIRMED'
                : 'RECORDED • HARBOR RATIFICATION PENDING',
        verificationLabel: 'Residence Ledger Inscription Verified',
        eyebrow: 'OFFICIAL MARITIME RATIFICATION & BOARDING PASS',
        headline: 'Expedition Inscribed & Confirmed',
        summaryText: `Your maritime passage aboard the bespoke 1971 Riva Aquarama charter at ${booking.sanctuary.name} has been ratified for ${patronName}. Vessel fuel telemetry, vintage reserves, and private pontoon clearances are active.`,
        heroImageUrl:
            expMedia.heroImage ||
            sanctuaryMedia.heroImage ||
            sanctuaryMedia.hero ||
            '/images/positano-cliffside.jpg',
        vesselRegistered: {
            title: expSchedule.vesselName || 'Riva Aquarama',
            subtitle: expSchedule.vesselEdition || '1971 Special edition',
        },
        departureTide: {
            time: departureTime,
            dateDisplay: departureDateDisplay,
        },
        embarkation: {
            location: expSchedule.embarkationLocation || 'Berth 01 Pontoon',
            detail: `${suiteLabel} Private Cliff Lift`,
        },
        sovereignFolio: {
            suiteLabel,
            settlementNote: isSettled ? 'Master Account Settled' : `${balanceDueDisplay} on Arrival`,
        },
    };

    // 10. Assembled Nautical Boarding Pass Data
    const boardingPass: NauticalBoardingPassData = {
        formCode: 'FORM NAV-26B',
        patronName,
        patronResidence: `Folio Sovereign Resident — ${booking.sanctuary.name} • ${suiteLabel}`,
        charterTierLabel: totalGuests <= 2 ? 'SOLO SOLE-USE VESSEL' : 'PRIVATE CHARTER SQUADRON',
        courseTitle,
        courseDescription,
        vesselManifest: {
            title: expSchedule.vesselFullName || '1971 Riva Aquarama Special',
            specs: 'Twin 350hp V8 Thermo-Acoustic Hull • Polished Teak Deck',
        },
        partyCapacity: {
            countDisplay: `${totalGuests} ${totalGuests === 1 ? 'Guest' : 'Guests'} Aboard`,
            detail: `${patronName} & Accompanied Party • Private Charter`,
        },
        cellarProvisions: {
            title: 'Dom Pérignon Vintage Cellar',
            detail: 'Oscietra Royal Caviar service, chilled Amalfi lemons, crystal stemware',
        },
        subseaEquipment: {
            title: 'Custom Hydrodynamic Sets',
            detail: 'Italian ergonomic masks, microfiber toweling, Seabob propulsion assist',
        },
        settlementModality,
        balanceDueDisplay,
        balanceStatus,
        qrProtocolPayload,
        sha256Hash,
        charterImageUrl:
            expMedia.galleryPrimary ||
            expMedia.cardImage ||
            '/images/riva-charter.jpg',
        charterImageCaption: 'Customary stops include the emerald depths of Marina Piccola & Grotta Bianca.',
        fleetUnitLabel: 'Archival Fleet Unit #41',
    };

    // 11. Assembled Harbor Logistics and Skipper Rail Data
    const assignedCaptain = booking.assignedMajordomo;
    const primaryDiningVenue = booking.sanctuary.diningVenues?.[0];
    const coordinates = formatCoordinates(booking.sanctuary.latitude, booking.sanctuary.longitude);

    const logistics: HarborLogisticsData = {
        captain: {
            name: assignedCaptain?.name || 'Capitano Lorenzo Esposito',
            title: assignedCaptain?.roleTag || `Master Mariner • ${booking.sanctuary.city} Fleet (14 yrs)`,
            assistedBy: 'Assisted by Head Sommelier Roberto Donati',
            avatarUrl: assignedCaptain?.avatarUrl || '/images/captain-esposito.jpg',
            radioChannel: 'VHF CH 72 ACTIVE',
            standbyReadiness: 'Vessel Engine Warm at 08:00 AM',
            harborPhone:
                assignedCaptain?.contactPhone ||
                booking.sanctuary.contactPhone ||
                '+39 089 875 111',
        },
        embarkationProtocol: {
            berthLabel: 'BERTH 01',
            coordinates,
            mapImageUrl: '/images/positano-pontoon-map.jpg',
            mooringTag: 'PONTOON PRIVATE MOORING',
            steps: [
                {
                    id: 'step-departure',
                    timeOrTag: '08:15 AM Suite Departure',
                    description: `Direct golf cart buggy transit from ${suiteLabel} cliffside lift directly down to private pontoon deck.`,
                },
                {
                    id: 'step-attire',
                    timeOrTag: 'Bespoke Attire Service',
                    description: 'Loro Piana cashmere maritime throws, polarized sunglasses cleaning, and hand-stitched deck loafers waiting aboard.',
                },
            ],
        },
        swellTelemetry: {
            statusBadge: 'CLEARED FOR CRUISE',
            waveSwell: '0.4 m',
            waveNote: 'Calm Waters',
            windVector: '6 kts',
            windNote: 'Onshore SE',
            seaTemp: '22°C',
            seaNote: 'High Clarity',
            peakSlackTime: 'PEAK SLACK 09:15',
            departureMarkerLabel: '08:30 DEPARTURE',
        },
        passageContinuity: {
            title: 'Post-Charter Cliffside Luncheon',
            description: `Reserved at ${primaryDiningVenue?.name || 'Ristorante Il Belvedere'} cliffside terrace at 13:00 following disembarkation. Table 04 overlooking the Faraglioni horizon with sommelier wine pairing pre-staged.`,
            menuHref: `/experiences?sanctuary=${booking.sanctuary.slug}`,
        },
    };

    return {
        hero,
        boardingPass,
        logistics,
    };
}

export default mapBookingToExperienceConfirmation;
