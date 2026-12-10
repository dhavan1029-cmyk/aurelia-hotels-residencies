import type { Prisma } from '@/app/generated/prisma/client';
import type {
    HistoricalStayArchiveItem,
    LogisticsDetailItem,
    NextSanctuaryReservation,
    ProfileLogisticsData,
    RegisteredCompanion,
} from '@/components/hotel/profile/ProfileLogisticsRail';

// ============================================================================
// 1. PRIMARY INPUT PRISMA CONTRACT (USER AS ROOT ENTITY)
// ============================================================================

export type FullUserWithProfileAndBookings = Prisma.UserGetPayload<{
    include: {
        profile: true;
        primaryMajordomo: true;
        bookings: {
            include: {
                sanctuary: true;
                accommodationCategory: true;
                roomUnit: true;
                folio: true;
                assignedMajordomo: true;
                lineItems: {
                    include: {
                        experience: true;
                    };
                };
            };
        };
    };
}>;

export interface ActiveBookingOverride {
    id?: string;
    bookingReference: string;
    sanctuaryName?: string | null;
    sanctuaryCity?: string | null;
    sanctuaryRegion?: string | null;
    suiteTitle?: string | null;
    unitCode?: string | null;
    checkInDate: Date | string;
    checkOutDate: Date | string;
    numberOfNights?: number | null;
    chauffeurDetail?: string | null;
    keylessBadge?: string | null;
    luggageProtocol?: string | null;
}

export interface LogisticsMapperOptions {
    activeBooking?: ActiveBookingOverride | null;
    historicalStays?: HistoricalStayArchiveItem[];
}

type JsonObject = Record<string, unknown>;

// ============================================================================
// 2. DEFENSIVE PARSING & DATE FORMATTING HELPERS
// ============================================================================

function parseJsonArray(val: unknown): unknown[] {
    if (Array.isArray(val)) return val;
    if (typeof val === 'string') {
        try {
            const parsed = JSON.parse(val);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }
    return [];
}

function formatDateRange(checkIn: Date | string, checkOut: Date | string): string {
    const inDate = new Date(checkIn);
    const outDate = new Date(checkOut);
    if (isNaN(inDate.getTime()) || isNaN(outDate.getTime())) {
        return 'Sept 28 — Oct 05, 2025';
    }
    const inMonth = inDate.toLocaleDateString('en-US', { month: 'short' });
    const inDay = inDate.getDate();
    const outMonth = outDate.toLocaleDateString('en-US', { month: 'short' });
    const outDay = outDate.getDate();
    const year = outDate.getFullYear();

    if (inMonth === outMonth && inDay === outDay) {
        return `${inMonth} ${inDay}, ${year}`;
    }
    if (inMonth === outMonth) {
        return `${inMonth} ${inDay} — ${outDay}, ${year}`;
    }
    return `${inMonth} ${inDay} — ${outMonth} ${outDay}, ${year}`;
}

function computeCountdownBadge(checkInDate: Date | string): string {
    const target = new Date(checkInDate);
    if (isNaN(target.getTime())) {
        return 'ARRIVAL CONFIRMED';
    }
    const now = new Date();
    const diffTime = target.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays <= 0) {
        return 'IN RESIDENCE • ON PROPERTY';
    }
    if (diffDays === 1) {
        return 'TOMORROW • ARRIVAL PROTOCOL ACTIVE';
    }
    return `IN ${diffDays} DAYS • ARRIVAL CONFIRMED`;
}

// ============================================================================
// 3. MASTER LOGISTICS MAPPER FUNCTION (USER AS INPUT)
// ============================================================================

export function mapToProfileLogisticsData(
    user: FullUserWithProfileAndBookings,
    options: LogisticsMapperOptions = {}
): ProfileLogisticsData {
    const profile = user.profile;

    const activeBookings = (user.bookings || [])
        .filter(function (b) {
            return new Set(['GUARANTEED', 'CHECKED_IN', 'CONFIRMED']).has(b.status);
        })
        .sort(function (a, b) {
            return new Date(a.checkInDate).getTime() - new Date(b.checkInDate).getTime();
        });

    // 1. Resolve Next Accommodation Stay
    const rawAccommodation = activeBookings.find(function (b) {
        return b.bookingType === 'ACCOMMODATION' || !b.bookingType;
    });

    const activeBooking: ActiveBookingOverride | null =
        options.activeBooking !== undefined
            ? options.activeBooking
            : rawAccommodation
              ? {
                    id: rawAccommodation.id,
                    bookingReference: rawAccommodation.bookingReference,
                    sanctuaryName: rawAccommodation.sanctuary?.name,
                    sanctuaryCity: rawAccommodation.sanctuary?.city,
                    sanctuaryRegion: rawAccommodation.sanctuary?.region,
                    suiteTitle: rawAccommodation.accommodationCategory?.name,
                    unitCode: rawAccommodation.roomUnit?.unitCode
                        ? `Suite ${rawAccommodation.roomUnit.unitCode}`
                        : null,
                    checkInDate: rawAccommodation.checkInDate,
                    checkOutDate: rawAccommodation.checkOutDate,
                    numberOfNights: rawAccommodation.numberOfNights,
                    chauffeurDetail: rawAccommodation.transportDesignation,
                    keylessBadge: null,
                    luggageProtocol: null,
                }
              : null;

    let nextSanctuary: NextSanctuaryReservation | null = null;

    if (activeBooking) {
        const bookingRef = activeBooking.bookingReference || 'AUR-8911-POS';
        const checkIn = activeBooking.checkInDate;
        const checkOut = activeBooking.checkOutDate;
        const nights = activeBooking.numberOfNights ?? 7;

        const logisticsItems: LogisticsDetailItem[] = [
            {
                id: 'logistics-chauffeur',
                label: 'Private Diplomatic Transfer',
                value:
                    activeBooking.chauffeurDetail ||
                    'Maybach S680 Rendezvous (Naples Heliport into Coastal Pad)',
                statusBadge: 'COORDINATED',
                iconType: 'chauffeur',
            },
            {
                id: 'logistics-keyless',
                label: 'Hardware & Sea-Gate Access',
                value:
                    activeBooking.keylessBadge ||
                    'Encrypted NFC Keyless Attestation Authorized',
                statusBadge: 'NFC ACTIVE',
                iconType: 'keyless',
            },
            {
                id: 'logistics-luggage',
                label: 'Luggage In-Suite Staging',
                value:
                    activeBooking.luggageProtocol ||
                    'Direct Unpacking & Steaming via Assigned Senior Majordomo',
                statusBadge: 'CONFIRMED',
                iconType: 'luggage',
            },
        ];

        nextSanctuary = {
            countdownBadge: computeCountdownBadge(checkIn),
            sanctuaryName: activeBooking.sanctuaryName || 'Aurelia Sanctuary Positano',
            enclaveLocation: `${activeBooking.sanctuaryCity || 'Amalfi Coast'} • ${activeBooking.sanctuaryRegion || 'Coastal Cliff Enclave'}`,
            suiteName: activeBooking.suiteTitle || 'The Azure Master Ocean Suite',
            roomUnit: activeBooking.unitCode || 'Suite 402',
            dateRangeDisplay: formatDateRange(checkIn, checkOut),
            nightsCount: nights,
            logistics: logisticsItems,
            itineraryHref: `/confirmation?bookingRef=${encodeURIComponent(bookingRef)}`,
        };
    }

    // 2. Resolve Next Curated Experience
    const rawExperience = activeBookings.find(function (b) {
        return b.bookingType === 'EXPERIENCE';
    });

    let nextExperience: NextSanctuaryReservation | null = null;

    if (rawExperience) {
        const expItem =
            rawExperience.lineItems?.find(function (li) {
                return Boolean(li.experience) || li.itemType === 'EXPERIENCE';
            }) || rawExperience.lineItems?.[0];

        const totalGuests = (rawExperience.adultsCount ?? 1) + (rawExperience.childrenCount ?? 0);
        const durationMins = expItem?.experience?.durationMinutes || expItem?.durationMinutes;
        const durationLabel = durationMins
            ? `${Math.round((durationMins / 60) * 10) / 10}h Charter`
            : `${totalGuests} ${totalGuests === 1 ? 'Guest' : 'Guests'}`;

        nextExperience = {
            countdownBadge: computeCountdownBadge(rawExperience.checkInDate),
            sanctuaryName: rawExperience.sanctuary?.name || 'Aurelia Sanctuary Positano',
            enclaveLocation: `${rawExperience.sanctuary?.city || 'Positano'} • ${rawExperience.sanctuary?.region || 'Amalfi Coast'}`,
            suiteName:
                expItem?.experience?.title ||
                expItem?.title ||
                'Curated Sanctuary Expedition',
            roomUnit: durationLabel,
            dateRangeDisplay: formatDateRange(
                rawExperience.checkInDate,
                rawExperience.checkOutDate
            ),
            nightsCount: 1,
            logistics: [],
            itineraryHref: `/experiences/confirmation?bookingRef=${encodeURIComponent(rawExperience.bookingReference)}`,
            contextTag: resolveBookingContextTag(
                rawExperience.checkInDate,
                rawAccommodation?.checkInDate,
                rawAccommodation?.checkOutDate
            ),
        };
    }

    // 3. Resolve Next Gastronomic Dining Reservation
    const rawDining = activeBookings.find(function (b) {
        return b.bookingType === 'DINING_RESERVATION';
    });

    let nextDining: NextSanctuaryReservation | null = null;

    if (rawDining) {
        const diningItem =
            rawDining.lineItems?.find(function (li) {
                return li.itemType === 'DINING' || li.itemType === 'DINING_RESERVATION';
            }) || rawDining.lineItems?.[0];

        const totalCovers = (rawDining.adultsCount ?? 1) + (rawDining.childrenCount ?? 0);

        nextDining = {
            countdownBadge: computeCountdownBadge(rawDining.checkInDate),
            sanctuaryName: rawDining.sanctuary?.name || 'Aurelia Sanctuary Positano',
            enclaveLocation: `${rawDining.sanctuary?.city || 'Positano'} • ${rawDining.sanctuary?.region || 'Amalfi Coast'}`,
            suiteName: diningItem?.title || 'Michelin Gastronomic Table',
            roomUnit: `${totalCovers} ${totalCovers === 1 ? 'Cover' : 'Covers'}`,
            dateRangeDisplay: formatDateRange(
                rawDining.checkInDate,
                rawDining.checkOutDate
            ),
            nightsCount: 1,
            logistics: [],
            itineraryHref: `/experiences/confirmation?bookingRef=${encodeURIComponent(rawDining.bookingReference)}`,
            contextTag: resolveBookingContextTag(
                rawDining.checkInDate,
                rawAccommodation?.checkInDate,
                rawAccommodation?.checkOutDate
            ),
        };
    }

    // 4. Resolve Registered Companions from user.profile JSONB
    const rawCompanions = parseJsonArray(profile?.registeredCompanions);

    const companions: RegisteredCompanion[] =
        rawCompanions.length > 0
            ? rawCompanions.map(function (item, idx) {
                  const comp = (item !== null && typeof item === 'object' ? item : {}) as JsonObject;
                  return {
                      id: String(comp.id || `comp-${idx + 1}`),
                      fullName: String(comp.fullName || 'Registered Co-Patron'),
                      relationshipTag: String(comp.relationshipTag || 'CO-PATRON • FOLIO CLEARANCE'),
                      clearanceLevel: String(
                          comp.clearanceLevel ||
                              'Full Villa Access, Cellar Vault Authorization & Slipway Clearance'
                      ),
                      avatarUrl: String(comp.avatarUrl || '/limestone-villa.png'),
                      avatarAlt: String(
                          comp.avatarAlt || `Portrait of registered companion ${comp.fullName || ''}`
                      ),
                  };
              })
            : [];

    // 5. Resolve Historical Stay Archive Items
    const archiveItems: HistoricalStayArchiveItem[] =
        options.historicalStays && options.historicalStays.length > 0
            ? options.historicalStays
            : [
                  {
                      id: 'stay-hist-01',
                      sanctuaryName: 'Aurelia Sanctuary Positano',
                      chamberName: 'Azure Master Ocean Suite (Suite 402)',
                      dateDisplay: 'Oct 2024 • 5 Nights',
                      folioCode: 'AUR-FOLIO-8911-A',
                      pdfDownloadUrl: '/api/folios/AUR-FOLIO-8911-A/pdf',
                  },
                  {
                      id: 'stay-hist-02',
                      sanctuaryName: 'Higashiyama Onsen Pavilions',
                      chamberName: 'Tamba River-Stone Pavilion 104',
                      dateDisplay: 'Apr 2024 • 4 Nights',
                      folioCode: 'AUR-FOLIO-7814-K',
                      pdfDownloadUrl: '/api/folios/AUR-FOLIO-7814-K/pdf',
                  },
                  {
                      id: 'stay-hist-03',
                      sanctuaryName: 'Engadin Alpine Refuge',
                      chamberName: 'High Moraine Larch Suite 201',
                      dateDisplay: 'Jan 2024 • 7 Nights',
                      folioCode: 'AUR-FOLIO-6210-S',
                      pdfDownloadUrl: '/api/folios/AUR-FOLIO-6210-S/pdf',
                  },
              ];

    return {
        nextSanctuary,
        nextExperience,
        nextDining,
        companions,
        archiveItems,
    };
}

function resolveBookingContextTag(
    targetDate: Date | string,
    stayCheckIn?: Date | string | null,
    stayCheckOut?: Date | string | null
): 'IN-STAY' | 'STANDALONE' {
    if (!stayCheckIn || !stayCheckOut) return 'STANDALONE';

    const target = new Date(targetDate).getTime();
    const start = new Date(stayCheckIn).getTime();
    const end = new Date(stayCheckOut).getTime();

    if (isNaN(target) || isNaN(start) || isNaN(end)) return 'STANDALONE';
    return target >= start && target <= end ? 'IN-STAY' : 'STANDALONE';
}
