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
    const symbols: Record<string, string> = CURRENCY_SYMBOLS
    const symbol = symbols[currency.toUpperCase()] || `${currency.toUpperCase()} `;
    return `${symbol}${amount.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

function buildSha256LedgerHash(
    bookingReference: string,
    patronName: string,
    bookingType: ConfirmationBookingType
): string {
    const prefix = bookingType === 'DINING_RESERVATION' ? 'AURELIA-GASTRONOMY' : 'AURELIA-MARITIME';
    return createHash('sha256')
        .update(`${prefix}:${bookingReference}:${patronName}`)
        .digest('hex');
}

function resolveBookingType(
    booking: BookingWithExperienceConfirmationRelations
): ConfirmationBookingType {
    const hasDiningLineItem = booking.lineItems?.some(function (item) {
        return item.itemType === 'DINING_RESERVATION';
    });

    if (hasDiningLineItem || booking.bookingReference.toUpperCase().includes('AUR-DIN-')) {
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

    if (hasFolioInscription || booking.numberOfNights > 0 || Boolean(booking.roomUnitId)) {
        return 'LINKED_FOLIO';
    }

    return 'STANDALONE';
}

// ============================================================================
// 3. MASTER MAPPER FUNCTION
// ============================================================================

export function mapBookingToExperienceConfirmation(
    booking: BookingWithExperienceConfirmationRelations
): ExperienceConfirmationPageData {
    // 1. Resolve Booking Type & Settlement Mode
    const bookingType = resolveBookingType(booking);
    const settlementMode = resolveSettlementMode(booking);
    const isDining = bookingType === 'DINING_RESERVATION';
    const isLinkedFolio = settlementMode === 'LINKED_FOLIO';

    // 2. Resolve Patron Identity directly from Booking fields
    const title = booking.guestTitle ? `${booking.guestTitle.trim()} ` : '';
    const firstName = booking.guestFirstName?.trim() || 'Esteemed';
    const lastName = booking.guestLastName?.trim() || 'Patron';
    const patronName = `${title}${firstName} ${lastName}`.trim();

    // 3. Identify the primary Experience or Dining line item
    const primaryLineItem =
        booking.lineItems?.find(function (item) {
            return (
                item.itemType === 'DINING_RESERVATION' ||
                item.itemType === 'EXPERIENCE' ||
                Boolean(item.experience)
            );
        }) || booking.lineItems?.[0];

    const experience = primaryLineItem?.experience;
    const expMedia = (experience?.mediaData as Record<string, string> | null) || {};
    const expSchedule = (experience?.scheduleData as Record<string, string> | null) || {};
    const sanctuaryMedia = (booking.sanctuary.mediaData as Record<string, string> | null) || {};

    // 4. Resolve Suite & Room Designation
    const suiteName = booking.accommodationCategory?.name || 'Sanctuary Ocean Suite';
    const suiteLabel = booking.roomUnit?.unitCode
        ? `Suite ${booking.roomUnit.unitCode}`
        : isLinkedFolio
        ? suiteName
        : 'Standalone Patron Pass';

    // 5. Resolve Timing & Departure / Seating
    const departureTime =
        expSchedule.departureTime ||
        formatTimeString(primaryLineItem?.scheduledTime, isDining ? '07:30 PM' : '08:30 AM');
    const scheduledDateObj =
        primaryLineItem?.scheduledDate ||
        primaryLineItem?.scheduledTime ||
        booking.checkInDate;
    const departureDateDisplay = formatDateDisplay(new Date(scheduledDateObj));

    // 6. Course / Venue Title and Narrative Description
    const primaryDiningVenue = booking.sanctuary.diningVenues?.[0];
    const courseTitle = isDining
        ? primaryLineItem?.title || primaryDiningVenue?.name || 'Ristorante Il Belvedere'
        : experience?.title ||
          primaryLineItem?.title ||
          'Private Riva Aquarama Faraglioni & Capri Maritime Expedition';

    const courseDescription = isDining
        ? primaryLineItem?.description ||
          `Michelin-curated tasting table at ${booking.sanctuary.name} with sommelier wine pairing and bespoke dietary staging.`
        : experience?.tagline ||
          primaryLineItem?.description ||
          'Circumnavigating the Li Galli archipelago and Faraglioni spires with secluded cove anchoring, coastal grotto passages, and bespoke deep Tyrrhenian swim intervals.';

    // 7. Total Party Size
    const totalGuests = Math.max(
        booking.adultsCount + booking.childrenCount,
        primaryLineItem?.quantity || 1
    );

    // 8. Balance Due and Settlement Modality
    const balanceDue = booking.grandTotal;
    const balanceDueDisplay = formatCurrencyAmount(balanceDue, booking.currency);
    const isSettled = balanceDue <= 0.01;
    const balanceStatus = isLinkedFolio
        ? 'Inscribed to Stay Folio'
        : isSettled
        ? 'Fully Attested'
        : 'Payable on Arrival';

    const paymentMethodLabel = booking.folio?.paymentMethodType
        ? booking.folio.paymentMethodType.replace(/_/g, ' ')
        : 'FOLIO LEDGER';

    const settlementModality = isLinkedFolio
        ? `Inscribed to Master Residence Folio — ${suiteLabel}`
        : `${paymentMethodLabel} Guarantee • Standalone Ratification`;

    // 9. Cryptographic QR and Hash Payloads
    const qrPrefix = isDining ? 'DIN' : 'MARITIME';
    const qrProtocolPayload =
        booking.qrCodeData ||
        `AURELIA://${qrPrefix}/${booking.bookingReference}/${firstName}-${lastName}`
            .toUpperCase()
            .replace(/\s+/g, '-');
    const sha256Hash = buildSha256LedgerHash(booking.bookingReference, patronName, bookingType);

    // 10. Assembled Hero Data
    const hero: ExperienceConfirmationHeroData = {
        bookingType,
        settlementMode,
        referenceCode: booking.bookingReference,
        statusBadge: isDining
            ? 'ATTESTED • TABLE RESERVATION CONFIRMED'
            : booking.status === 'CONFIRMED' || isSettled
            ? 'ATTESTED • PRIVATE CHARTER CONFIRMED'
            : 'RECORDED • HARBOR RATIFICATION PENDING',
        verificationLabel: isLinkedFolio
            ? 'Residence Ledger Inscription Verified'
            : 'Standalone Sovereign Guarantee Verified',
        eyebrow: isDining
            ? 'OFFICIAL GASTRONOMIC TABLE INSCRIPTION & PASS'
            : 'OFFICIAL MARITIME RATIFICATION & BOARDING PASS',
        headline: isDining ? 'Table Inscribed & Confirmed' : 'Expedition Inscribed & Confirmed',
        summaryText: isDining
            ? `Your table reservation at ${courseTitle} (${booking.sanctuary.name}) has been ratified for ${patronName}. Sommelier cellar staging and bespoke dietary directives are active.`
            : `Your maritime passage aboard the bespoke 1971 Riva Aquarama charter at ${booking.sanctuary.name} has been ratified for ${patronName}. Vessel fuel telemetry, vintage reserves, and private pontoon clearances are active.`,
        heroImageUrl:
            expMedia.heroImage ||
            sanctuaryMedia.heroImage ||
            sanctuaryMedia.hero ||
            '/images/positano-cliffside.jpg',
        vesselRegistered: isDining
            ? {
                  title: courseTitle,
                  subtitle: primaryDiningVenue?.cuisineType || 'Michelin Tasting Salon',
              }
            : {
                  title: expSchedule.vesselName || 'Riva Aquarama',
                  subtitle: expSchedule.vesselEdition || '1971 Special edition',
              },
        departureTide: {
            time: departureTime,
            dateDisplay: departureDateDisplay,
        },
        embarkation: isDining
            ? {
                  location: 'Cliffside Terrace',
                  detail: `${booking.sanctuary.name} • Main Salon`,
              }
            : {
                  location: expSchedule.embarkationLocation || 'Berth 01 Pontoon',
                  detail: `${suiteLabel} Private Cliff Lift`,
              },
        sovereignFolio: {
            suiteLabel,
            settlementNote: isLinkedFolio
                ? 'Inscribed to Room Folio'
                : isSettled
                ? 'Master Account Settled'
                : `${balanceDueDisplay} on Arrival`,
        },
    };

    // 11. Assembled Nautical / Dining Boarding Pass Data
    const boardingPass: NauticalBoardingPassData = {
        bookingType,
        settlementMode,
        formCode: isDining ? 'FORM GAS-402' : 'FORM NAV-26B',
        patronName,
        patronResidence: isLinkedFolio
            ? `Folio Sovereign Resident — ${booking.sanctuary.name} • ${suiteLabel}`
            : `Sovereign Guest — ${booking.sanctuary.name}`,
        charterTierLabel: isDining
            ? 'PRIVATE SOMMELIER TABLE'
            : totalGuests <= 2
            ? 'SOLO SOLE-USE VESSEL'
            : 'PRIVATE CHARTER SQUADRON',
        courseTitle,
        courseDescription,
        vesselManifest: isDining
            ? {
                  title: courseTitle,
                  specs: primaryDiningVenue?.dressCode
                      ? `Dress Code: ${primaryDiningVenue.dressCode} • Chef's Tasting Salon`
                      : 'Cliffside Tasting Salon • Panoramic Sea Horizon',
              }
            : {
                  title: expSchedule.vesselFullName || '1971 Riva Aquarama Special',
                  specs: 'Twin 350hp V8 Thermo-Acoustic Hull • Polished Teak Deck',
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
            } ${isDining ? 'Reserved' : 'Aboard'}`,
            detail: `${patronName} & Accompanied Party • ${isDining ? 'Private Table' : 'Private Charter'}`,
        },
        cellarProvisions: {
            title: isDining ? 'Sommelier Vintage Pairing' : 'Dom Pérignon Vintage Cellar',
            detail:
                booking.dietaryAndCellarNuances ||
                (isDining
                    ? 'Curated Grand Cru cellar flight, artisan sourdough, and coastal Amalfi citrus infusions'
                    : 'Oscietra Royal Caviar service, chilled Amalfi lemons, crystal stemware'),
        },
        subseaEquipment: isDining
            ? {
                  title: 'Maître D’ Table Staging',
                  detail: 'Hand-pressed Belgian linen, Riedel crystal stemware, private terrace heating',
              }
            : {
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
        charterImageCaption: isDining
            ? `Reserved at ${courseTitle} overlooking the ${booking.sanctuary.city} coastline.`
            : 'Customary stops include the emerald depths of Marina Piccola & Grotta Bianca.',
        fleetUnitLabel: isDining ? 'Salon Table #04' : 'Archival Fleet Unit #41',
    };

    // 12. Assembled Harbor / Dining Logistics and Host Rail Data
    const assignedCaptain = booking.assignedMajordomo;
    const coordinates = formatCoordinates(booking.sanctuary.latitude, booking.sanctuary.longitude);

    const logistics: HarborLogisticsData = {
        bookingType,
        captain: {
            name:
                assignedCaptain?.name ||
                (isDining ? 'Roberto Donati' : 'Capitano Lorenzo Esposito'),
            title:
                assignedCaptain?.roleTag ||
                (isDining
                    ? `Head Sommelier & Maître D’ • ${booking.sanctuary.city}`
                    : `Master Mariner • ${booking.sanctuary.city} Fleet (14 yrs)`),
            assistedBy: isDining
                ? 'Assisted by Executive Chef Matteo Conti'
                : 'Assisted by Head Sommelier Roberto Donati',
            avatarUrl: assignedCaptain?.avatarUrl || '/images/captain-esposito.jpg',
            radioChannel: isDining ? 'MAÎTRE D’ DESK EXT. 402' : 'VHF CH 72 ACTIVE',
            standbyReadiness: isDining
                ? `Table Staged 15m Prior to ${departureTime}`
                : 'Vessel Engine Warm at 08:00 AM',
            harborPhone:
                assignedCaptain?.directPhoneDisplay ||
                assignedCaptain?.contactPhone ||
                booking.sanctuary.contactPhone ||
                '+39 089 875 111',
        },
        embarkationProtocol: {
            berthLabel: isDining ? 'SALON 01' : 'BERTH 01',
            coordinates,
            mapImageUrl: '/images/positano-pontoon-map.jpg',
            mooringTag: isDining ? 'CLIFFSIDE TERRACE SALON' : 'PONTOON PRIVATE MOORING',
            steps: isDining
                ? [
                      {
                          id: 'step-arrival',
                          timeOrTag: `${departureTime} Salon Reception`,
                          description: `Private escort from ${suiteLabel} to ${courseTitle} cliffside terrace.`,
                      },
                      {
                          id: 'step-cellar',
                          timeOrTag: 'Pre-Staged Aperitivo',
                          description:
                              'Chilled Franciacorta welcome pour and bespoke dietary preferences briefed with the kitchen.',
                      },
                  ]
                : [
                      {
                          id: 'step-departure',
                          timeOrTag: '08:15 AM Suite Departure',
                          description: `Direct golf cart buggy transit from ${suiteLabel} cliffside lift directly down to private pontoon deck.`,
                      },
                      {
                          id: 'step-attire',
                          timeOrTag: 'Bespoke Attire Service',
                          description:
                              'Loro Piana cashmere maritime throws, polarized sunglasses cleaning, and hand-stitched deck loafers waiting aboard.',
                      },
                  ],
        },
        ...(isDining
            ? {}
            : {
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
              }),
        passageContinuity: isDining
            ? {
                  title: 'Post-Dinner Digestif & Terrace Lounge',
                  description: `Continue the evening at ${booking.sanctuary.name} with rare Amaro reserves and stargazing on the private loggia.`,
                  menuHref: `/experiences?sanctuary=${booking.sanctuary.slug}`,
              }
            : {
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

export default mapBookingToExperienceConfirmation