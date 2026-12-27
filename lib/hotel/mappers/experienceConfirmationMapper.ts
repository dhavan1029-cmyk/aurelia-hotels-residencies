import { createHash } from 'node:crypto';
import type {
    ConfirmationBookingType,
    ConfirmationSettlementMode,
    ExperienceConfirmationPageData,
    ExperienceConfirmationHeroData,
    NauticalBoardingPassData,
    HarborLogisticsData,
} from '@/components/hotel/experiences/confirmation/experienceConfirmation';
import { CURRENCY_SYMBOLS } from '@/lib/data/currencyCatalog';

// ============================================================================
// 1. STRICT PRISMA INPUT CONTRACT MATCHING USER DATABASE MODELS
// ============================================================================

export interface BookingLineItemWithExperience {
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
}

export interface SanctuaryDiningVenue {
    id: string;
    name: string;
    cuisineType: string;
    michelinStars?: number | null;
    hours?: string | null;
    dressCode?: string | null;
    mediaData?: unknown;
}

export interface BookingWithExperienceConfirmationRelations {
    id: string;
    bookingReference: string;
    bookingType?: string;
    userId?: string | null;
    user?: {
        sovereignTier?: string | null;
    } | null;
    sanctuaryId: string;
    accommodationId: string;
    roomUnitId?: string | null;
    checkInDate: Date;
    checkOutDate: Date;
    numberOfNights: number;
    adultsCount: number;
    childrenCount: number;
    specialRequests?: string | null;
    status: string;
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
        diningVenues?: SanctuaryDiningVenue[];
    };

    lineItems?: BookingLineItemWithExperience[];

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

export interface ExtendedExperienceConfirmationPageData extends ExperienceConfirmationPageData {
    boardingPasses: NauticalBoardingPassData[];
}

// ============================================================================
// 2. FORMATTING & MATCHING HELPERS
// ============================================================================

function extractImageUrl(mediaData: unknown, fallback = ''): string {
    if (!mediaData || typeof mediaData !== 'object') {
        return fallback;
    }

    const record = mediaData as Record<string, unknown>;
    const candidateKeys = [
        'heroImage',
        'hero',
        'cardImage',
        'image',
        'imageUrl',
        'galleryPrimary',
        'url',
    ];

    for (let i = 0; i < candidateKeys.length; i++) {
        const val = record[candidateKeys[i]];
        if (typeof val === 'string' && val.trim().length > 0) {
            return val.trim();
        }
    }

    return fallback;
}

function formatCoordinates(lat: number, lng: number): string {
    const latDir = lat >= 0 ? 'N' : 'S';
    const lngDir = lng >= 0 ? 'E' : 'W';
    return `${Math.abs(lat).toFixed(4)}°${latDir} ${Math.abs(lng).toFixed(4)}°${lngDir}`;
}

function formatDateDisplay(date: Date, timeZone?: string): string {
    try {
        return date.toLocaleDateString('en-US', {
            weekday: 'long',
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            ...(timeZone ? { timeZone } : {}),
        });
    } catch {
        return date.toLocaleDateString('en-US', {
            weekday: 'long',
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        });
    }
}

function formatTimeString(
    date?: Date | null,
    fallback = '09:00 AM',
    timeZone?: string
): string {
    if (!date) return fallback;
    try {
        return date.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
            ...(timeZone ? { timeZone } : {}),
        });
    } catch {
        return fallback;
    }
}

function formatCurrencyAmount(amount: number, currency = 'EUR'): string {
    const symbols: Record<string, string> = CURRENCY_SYMBOLS;
    const symbol = symbols[currency.toUpperCase()] || `${currency.toUpperCase()} `;
    return `${symbol}${amount.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

function buildSha256LedgerHash(
    bookingReference: string,
    patronName: string,
    bookingType: ConfirmationBookingType,
    itemId = ''
): string {
    const prefix =
        bookingType === 'DINING_RESERVATION' ? 'AURELIA-GASTRONOMY' : 'AURELIA-EXPERIENCE';
    return createHash('sha256')
        .update(`${prefix}:${bookingReference}:${patronName}:${itemId}`)
        .digest('hex');
}

function findMatchingDiningVenue(
    venues: SanctuaryDiningVenue[] | undefined,
    lineItemTitle?: string | null
): SanctuaryDiningVenue | undefined {
    if (!venues || venues.length === 0 || !lineItemTitle) {
        return undefined;
    }

    const normalizedTitle = lineItemTitle.trim().toLowerCase();

    // 1. Exact case-insensitive match
    const exact = venues.find(function (v) {
        return v.name.trim().toLowerCase() === normalizedTitle;
    });
    if (exact) return exact;

    // 2. Substring / partial match (handles "The Engadin Stube" vs "Engadin Stube" or "Engadin Stube — Dinner")
    return venues.find(function (v) {
        const venueName = v.name.trim().toLowerCase();
        return normalizedTitle.includes(venueName) || venueName.includes(normalizedTitle);
    });
}

function resolveLineItemBookingType(
    item: BookingLineItemWithExperience | undefined,
    bookingReference: string
): ConfirmationBookingType {
    if (item?.itemType === 'DINING_RESERVATION') {
        return 'DINING_RESERVATION';
    }
    if (!item && bookingReference.toUpperCase().includes('AUR-DIN-')) {
        return 'DINING_RESERVATION';
    }
    return 'EXPERIENCE';
}

function resolveSettlementMode(
    booking: BookingWithExperienceConfirmationRelations
): ConfirmationSettlementMode {
    const payments = Array.isArray(booking.folio?.payments)
        ? (booking.folio?.payments as Array<{ type?: string }>)
        : [];

    const hasFolioInscription = payments.some(function (p) {
        return (
            p.type === 'ROOM_FOLIO_INSCRIPTION' ||
            p.type === 'DINING_FOLIO_INSCRIPTION'
        );
    });

    if (hasFolioInscription || booking.folio?.paymentMethodType === 'FOLIO_CHARGE') {
        return 'LINKED_FOLIO';
    }

    return 'STANDALONE';
}

function isMaritimeExperience(
    category?: string | null,
    title?: string | null
): boolean {
    const text = `${category || ''} ${title || ''}`.toLowerCase();
    return (
        text.includes('maritime') ||
        text.includes('nautical') ||
        text.includes('yacht') ||
        text.includes('riva') ||
        text.includes('boat') ||
        text.includes('sail')
    );
}

function getTierDiscountPercent(tier?: string | null): number {
    if (tier === 'IMPERIAL_HONORARY') return 20;
    if (tier === 'SOVEREIGN_KEY') return 15;
    if (tier === 'EXPLORER') return 10;
    return 0;
}

// ============================================================================
// 3. MASTER MAPPER FUNCTION
// ============================================================================

export function mapBookingToExperienceConfirmation(
    booking: BookingWithExperienceConfirmationRelations
): ExtendedExperienceConfirmationPageData {
    const settlementMode = resolveSettlementMode(booking);
    const isLinkedFolio = settlementMode === 'LINKED_FOLIO';
    const sanctuaryTimeZone = booking.sanctuary.timezone || undefined;

    // 1. Resolve Patron Identity
    const title = booking.guestTitle ? `${booking.guestTitle.trim()} ` : '';
    const firstName = booking.guestFirstName?.trim() || 'Esteemed';
    const lastName = booking.guestLastName?.trim() || 'Patron';
    const patronName = `${title}${firstName} ${lastName}`.trim();

    // 2. Separate primary Experience & Dining line items from provisional add-on items
    const allLineItems = booking.lineItems || [];

    const activityLineItems = allLineItems.filter(function (item) {
        return (
            item.itemType === 'DINING_RESERVATION' ||
            (item.itemType === 'EXPERIENCE' && Boolean(item.experienceId || item.experience))
        );
    });

    const resolvedActivityItems =
        activityLineItems.length > 0
            ? activityLineItems
            : allLineItems.slice(0, 1);

    const activityIds = new Set(
        resolvedActivityItems.map(function (item) {
            return item.id;
        })
    );
    const addonLineItems = allLineItems.filter(function (item) {
        return !activityIds.has(item.id);
    });

    const addonsSummary =
        addonLineItems.length > 0
            ? addonLineItems
                  .map(function (a) {
                      return `${a.title} (×${a.quantity})`;
                  })
                  .join(', ')
            : '';

    const addonsTotal = addonLineItems
        .filter(function (addon) {
            return addon.itemType !== 'ROOM_STAY';
        })
        .reduce(function (sum, a) {
            return sum + (typeof a.totalPrice === 'number' ? a.totalPrice : a.unitPrice * a.quantity);
        }, 0);

    const primaryLineItem = resolvedActivityItems[0];
    const primaryBookingType = resolveLineItemBookingType(
        primaryLineItem,
        booking.bookingReference
    );
    const isPrimaryDining = primaryBookingType === 'DINING_RESERVATION';

    const sanctuaryMedia = (booking.sanctuary.mediaData as Record<string, string> | null) || {};
    const sanctuaryFallbackImage = extractImageUrl(booking.sanctuary.mediaData);

    // 3. Resolve Suite & Room Designation
    const suiteName = booking.accommodationCategory?.name || 'Sanctuary Suite';
    const suiteLabel = isLinkedFolio
        ? booking.roomUnit?.unitCode
            ? `Suite ${booking.roomUnit.unitCode}`
            : suiteName
        : 'Standalone Patron Pass';

    const paymentMethodLabel = booking.folio?.paymentMethodType
        ? booking.folio.paymentMethodType.replace(/_/g, ' ')
        : 'FOLIO LEDGER';

    const settlementModality = isLinkedFolio
        ? `Inscribed to Master Residence Folio — ${suiteLabel}`
        : `${paymentMethodLabel} Guarantee • Standalone Ratification`;

    // 4. Build a dedicated Boarding Pass Docket for EVERY primary experience / dining line item
    const itemsToMap: Array<BookingLineItemWithExperience | undefined> =
        resolvedActivityItems.length > 0 ? resolvedActivityItems : [primaryLineItem];

    const linkedDiscountPercent = isLinkedFolio
        ? getTierDiscountPercent(booking.user?.sovereignTier)
        : 0;

    const boardingPasses: NauticalBoardingPassData[] = itemsToMap.map(function (item, index) {
        const itemType = resolveLineItemBookingType(item, booking.bookingReference);
        const isDining = itemType === 'DINING_RESERVATION';
        const experience = item?.experience;
        const isMaritime =
            !isDining &&
            isMaritimeExperience(experience?.category, experience?.title || item?.title);

        const expSchedule = (experience?.scheduleData as Record<string, string> | null) || {};

        const matchedVenue = isDining
            ? findMatchingDiningVenue(booking.sanctuary.diningVenues, item?.title)
            : undefined;

        const itemTitle = isDining
            ? item?.title || matchedVenue?.name || `${booking.sanctuary.name} Dining`
            : experience?.title || item?.title || `${booking.sanctuary.name} Experience`;

        const itemDescription = isDining
            ? item?.description ||
              `${matchedVenue?.cuisineType || 'Curated gastronomy'} at ${booking.sanctuary.name}.`
            : experience?.tagline ||
              item?.description ||
              booking.sanctuary.tagline ||
              `Curated sanctuary encounter at ${booking.sanctuary.name}.`;

        const totalGuests = Math.max(
            item?.quantity || booking.adultsCount + booking.childrenCount,
            1
        );

        const baseItemAmount =
            typeof item?.totalPrice === 'number'
                ? item.totalPrice
                : typeof item?.unitPrice === 'number'
                ? item.unitPrice * totalGuests
                : booking.grandTotal;

        const grossItemAmount = baseItemAmount + (index === 0 ? addonsTotal : 0);
        const itemAmount =
            linkedDiscountPercent > 0
                ? Math.max(0, grossItemAmount * (1 - linkedDiscountPercent / 100))
                : grossItemAmount;

        const balanceDueDisplay = formatCurrencyAmount(
            itemAmount,
            item?.currency || booking.currency
        );

        const isSettled = itemAmount <= 0.01;
        const balanceStatus = isLinkedFolio
            ? 'Inscribed to Stay Folio'
            : isSettled
            ? 'Fully Attested'
            : 'Payable on Arrival';

        const provisionsText = [
            booking.dietaryAndCellarNuances || booking.specialRequests,
            index === 0 && addonsSummary ? `Provisions: ${addonsSummary}` : '',
        ]
            .filter(Boolean)
            .join(' • ');

        const qrPrefix = isDining ? 'DIN' : isMaritime ? 'MARITIME' : 'EXP';
        const qrProtocolPayload =
            (index === 0 && booking.qrCodeData) ||
            `AURELIA://${qrPrefix}/${booking.bookingReference}/${firstName}-${lastName}`
                .toUpperCase()
                .replace(/\s+/g, '-');

        const sha256Hash = buildSha256LedgerHash(
            booking.bookingReference,
            patronName,
            itemType,
            item?.id || String(index)
        );

        const itemImageUrl = isDining
            ? extractImageUrl(matchedVenue?.mediaData, sanctuaryFallbackImage)
            : extractImageUrl(experience?.mediaData, sanctuaryFallbackImage);

        return {
            lineItemId: item?.id,
            bookingType: itemType,
            settlementMode,
            formCode: isDining ? 'FORM GAS-402' : isMaritime ? 'FORM NAV-26B' : 'FORM EXP-108',
            patronName,
            patronResidence: isLinkedFolio
                ? `Folio Sovereign Resident — ${booking.sanctuary.name} • ${suiteLabel}`
                : `Sovereign Guest — ${booking.sanctuary.name}`,
            charterTierLabel: isDining
                ? 'PRIVATE SOMMELIER TABLE'
                : isMaritime
                ? 'PRIVATE MARITIME CHARTER'
                : 'PRIVATE SANCTUARY ENCOUNTER',
            courseTitle: itemTitle,
            courseDescription: itemDescription,
            vesselManifest: isDining
                ? {
                      title: itemTitle,
                      specs: matchedVenue?.dressCode
                          ? `Dress Code: ${matchedVenue.dressCode}${matchedVenue.hours ? ` • ${matchedVenue.hours}` : ''}`
                          : `${matchedVenue?.cuisineType || 'Fine Dining'} • ${booking.sanctuary.name}`,
                  }
                : {
                      title: expSchedule.vesselFullName || itemTitle,
                      specs:
                          expSchedule.vesselSpecs ||
                          `${booking.sanctuary.name} • ${booking.sanctuary.city}`,
                  },
            partyCapacity: {
                countDisplay: `${totalGuests} ${
                    isDining
                        ? totalGuests === 1
                            ? 'Cover'
                            : 'Covers'
                        : totalGuests === 1
                        ? 'Guest'
                        : 'Guests'
                } ${isDining ? 'Reserved' : 'Confirmed'}`,
                detail: `${patronName} & Accompanied Party`,
            },
            cellarProvisions: {
                title: isDining ? 'Dietary & Cellar Notes' : 'Bespoke Provisions',
                detail: provisionsText || 'Standard sanctuary hospitality staging',
            },
            subseaEquipment: isDining
                ? {
                      title: 'Salon Staging',
                      detail: matchedVenue?.dressCode
                          ? `Attire: ${matchedVenue.dressCode}`
                          : 'Confirmed table seating & sommelier service',
                  }
                : {
                      title: 'Session Preparation',
                      detail: experience?.durationMinutes
                          ? `Estimated duration: ${experience.durationMinutes} minutes`
                          : 'All specialist equipment & concierge staging included',
                  },
            settlementModality,
            balanceDueDisplay,
            balanceStatus,
            qrProtocolPayload,
            sha256Hash,
            charterImageUrl: itemImageUrl,
            charterImageCaption: `${itemTitle} • ${booking.sanctuary.name}, ${booking.sanctuary.city}.`,
            fleetUnitLabel: booking.sanctuary.code,
        };
    });

    const primaryPass = boardingPasses[0];

    // 5. Resolve Primary Timing for Hero & Logistics
    const primaryExp = primaryLineItem?.experience;
    const primaryExpSchedule = (primaryExp?.scheduleData as Record<string, string> | null) || {};
    const isPrimaryMaritime =
        !isPrimaryDining &&
        isMaritimeExperience(primaryExp?.category, primaryExp?.title || primaryLineItem?.title);

    const primaryMatchedVenue = isPrimaryDining
        ? findMatchingDiningVenue(booking.sanctuary.diningVenues, primaryLineItem?.title)
        : undefined;

    const departureTime = primaryLineItem?.scheduledTime
        ? formatTimeString(
              new Date(primaryLineItem.scheduledTime),
              isPrimaryDining ? '07:30 PM' : '09:00 AM',
              sanctuaryTimeZone
          )
        : primaryExpSchedule.departureTime || (isPrimaryDining ? '07:30 PM' : '09:00 AM');

    const scheduledDateObj =
        primaryLineItem?.scheduledDate ||
        primaryLineItem?.scheduledTime ||
        booking.checkInDate;
    const departureDateDisplay = formatDateDisplay(new Date(scheduledDateObj), sanctuaryTimeZone);

    const totalBalanceDisplay = formatCurrencyAmount(booking.grandTotal, booking.currency);
    const isTotalSettled = booking.grandTotal <= 0.01;
    const hasMultipleItems = boardingPasses.length > 1;

    const heroImageUrl = isPrimaryDining
        ? extractImageUrl(primaryMatchedVenue?.mediaData, sanctuaryFallbackImage)
        : extractImageUrl(primaryExp?.mediaData, sanctuaryFallbackImage);

    // 6. Assembled Hero Data
    const hero: ExperienceConfirmationHeroData = {
        bookingType: primaryBookingType,
        settlementMode,
        referenceCode: booking.bookingReference,
        statusBadge: isPrimaryDining
            ? 'ATTESTED • TABLE RESERVATION CONFIRMED'
            : booking.status === 'CONFIRMED' || isTotalSettled
            ? isPrimaryMaritime
                ? 'ATTESTED • PRIVATE CHARTER CONFIRMED'
                : 'ATTESTED • EXPERIENCE CONFIRMED'
            : 'RECORDED • RATIFICATION PENDING',
        verificationLabel: isLinkedFolio
            ? 'Residence Ledger Inscription Verified'
            : 'Standalone Sovereign Guarantee Verified',
        eyebrow: hasMultipleItems
            ? `OFFICIAL SANCTUARY ITINERARY • ${boardingPasses.length} INSCRIBED RESERVATIONS`
            : isPrimaryDining
            ? 'OFFICIAL GASTRONOMIC TABLE INSCRIPTION & PASS'
            : isPrimaryMaritime
            ? 'OFFICIAL MARITIME RATIFICATION & BOARDING PASS'
            : 'OFFICIAL SANCTUARY EXPERIENCE PASS',
        headline: hasMultipleItems
            ? 'Itinerary Inscribed & Confirmed'
            : isPrimaryDining
            ? 'Table Inscribed & Confirmed'
            : 'Encounter Inscribed & Confirmed',
        summaryText: hasMultipleItems
            ? `Your ${boardingPasses.length} curated reservations at ${booking.sanctuary.name} have been ratified for ${patronName}.`
            : isPrimaryDining
            ? `Your table reservation at ${primaryPass.courseTitle} (${booking.sanctuary.name}) has been ratified for ${patronName}.`
            : `Your reservation for ${primaryPass.courseTitle} at ${booking.sanctuary.name} has been ratified for ${patronName}.`,
        heroImageUrl,
        vesselRegistered: isPrimaryDining
            ? {
                  title: primaryPass.courseTitle,
                  subtitle: primaryMatchedVenue?.cuisineType || 'Gastronomic Salon',
              }
            : {
                  title: primaryExpSchedule.vesselName || primaryPass.courseTitle,
                  subtitle:
                      primaryExpSchedule.vesselEdition ||
                      primaryExp?.category ||
                      booking.sanctuary.name,
              },
        departureTide: {
            time: departureTime,
            dateDisplay: departureDateDisplay,
        },
        embarkation: isPrimaryDining
            ? {
                  location: primaryPass.courseTitle,
                  detail: `${booking.sanctuary.name} • ${booking.sanctuary.city}`,
              }
            : {
                  location:
                      primaryExpSchedule.embarkationLocation ||
                      `${booking.sanctuary.name} Concierge`,
                  detail: isLinkedFolio
                      ? `${suiteLabel} Liaison`
                      : `${booking.sanctuary.city} Arrival Desk`,
              },
        sovereignFolio: {
            suiteLabel,
            settlementNote: isLinkedFolio
                ? 'Inscribed to Room Folio'
                : isTotalSettled
                ? 'Master Account Settled'
                : `${totalBalanceDisplay} on Arrival`,
        },
    };

    // 7. Assembled Host & Arrival Logistics Rail Data
    const assignedMajordomo = booking.assignedMajordomo;
    const coordinates = formatCoordinates(booking.sanctuary.latitude, booking.sanctuary.longitude);

    const logistics: HarborLogisticsData = {
        bookingType: primaryBookingType,
        captain: {
            name: assignedMajordomo?.name || `${booking.sanctuary.name} Concierge Desk`,
            title:
                assignedMajordomo?.roleTag ||
                (isPrimaryDining
                    ? `Maître D’ & Dining Liaison • ${booking.sanctuary.city}`
                    : isPrimaryMaritime
                    ? `Harbor & Maritime Liaison • ${booking.sanctuary.city}`
                    : `24-Hour Residence Liaison • ${booking.sanctuary.city}`),
            assistedBy: assignedMajordomo
                ? `Sanctuary: ${booking.sanctuary.name}`
                : booking.sanctuary.contactEmail,
            avatarUrl: assignedMajordomo?.avatarUrl || '',
            radioChannel: isPrimaryMaritime ? 'VHF CH 72 ACTIVE' : 'CONCIERGE DESK ACTIVE',
            standbyReadiness: `Staged 15m Prior to ${departureTime}`,
            harborPhone:
                assignedMajordomo?.directPhoneDisplay ||
                assignedMajordomo?.contactPhone ||
                booking.sanctuary.contactPhone,
        },
        embarkationProtocol: {
            berthLabel: isPrimaryDining ? 'SALON' : isPrimaryMaritime ? 'BERTH 01' : 'ARRIVAL',
            coordinates,
            mapImageUrl: sanctuaryMedia.mapImage || sanctuaryFallbackImage,
            mooringTag: isPrimaryDining
                ? `${booking.sanctuary.city.toUpperCase()} SALON`
                : isPrimaryMaritime
                ? `${booking.sanctuary.city.toUpperCase()} HARBOR`
                : `${booking.sanctuary.city.toUpperCase()} SANCTUARY`,
            steps: [
                {
                    id: 'step-arrival',
                    timeOrTag: `${departureTime} Check-In`,
                    description: isLinkedFolio
                        ? `Private escort from ${suiteLabel} to ${primaryPass.courseTitle}.`
                        : `Present this QR pass at the ${booking.sanctuary.name} Concierge Desk 15 minutes prior.`,
                },
                {
                    id: 'step-staging',
                    timeOrTag: 'Bespoke Preparation',
                    description:
                        booking.dietaryAndCellarNuances ||
                        booking.specialRequests ||
                        `Your ${isPrimaryDining ? 'table' : 'session'} and preferences are pre-staged by the sanctuary team.`,
                },
            ],
        },
        ...(isPrimaryMaritime
            ? {
                  swellTelemetry: {
                      statusBadge: 'CLEARED FOR CRUISE',
                      waveSwell: '0.4 m',
                      waveNote: 'Calm Waters',
                      windVector: '6 kts',
                      windNote: 'Light Breeze',
                      seaTemp: '22°C',
                      seaNote: 'High Clarity',
                      peakSlackTime: 'OPTIMAL WINDOW',
                      departureMarkerLabel: `${departureTime} DEPARTURE`,
                  },
              }
            : {}),
        passageContinuity: {
            title: primaryMatchedVenue
                ? `Dining at ${primaryMatchedVenue.name}`
                : `Explore ${booking.sanctuary.name}`,
            description: `Discover additional curated experiences and dining at ${booking.sanctuary.name}.`,
            menuHref: `/experiences?sanctuary=${booking.sanctuary.slug}`,
        },
    };

    return {
        hero,
        boardingPass: primaryPass,
        boardingPasses,
        logistics,
    };
}

export default mapBookingToExperienceConfirmation;