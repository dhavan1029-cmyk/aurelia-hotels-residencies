import type { Prisma } from '@/app/generated/prisma/client';

import { MajordomoHostInfo, PatronDossierInfo } from '@/components/hotel/profile/ProfileDossierHeader';
import { computeNightsCount, formatDateRange, formatTierMetadata, resolveHostLiaisonByTier } from '@/lib/utils/profileUtils';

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

// ============================================================================
// 2. SUPPORTING DOMAIN & CONTEXT INTERFACES
// ============================================================================

export type UpcomingBookingType = 'ACCOMMODATION' | 'EXPERIENCE' | 'DINING_RESERVATION';

export interface ActiveBookingContext {
    id: string;
    bookingReference: string;
    bookingType?: UpcomingBookingType;
    checkInDate: Date | string;
    checkOutDate: Date | string;
    numberOfNights?: number | null;
    sanctuaryName?: string | null;
    sanctuaryCity?: string | null;
    sanctuaryRegion?: string | null;
    suiteTitle?: string | null;
    unitCode?: string | null;
    chauffeurDetail?: string | null;
    assignedHostName?: string | null;
    assignedHostRole?: string | null;
}

export interface HistoricalFolioContext {
    folioCode: string;
    datesDisplay: string;
    sanctuaryLocation: string;
    totalInvestmentDisplay: string;
    isPdfReady?: boolean;
}

export interface ProfileMappingContextOptions {
    activeBooking?: ActiveBookingContext | null;
    historicalLedgers?: HistoricalFolioContext[];
    housekeepingAttendantName?: string;
    heroBedroomImageUrl?: string;
    heroBedroomImageAlt?: string;
}

export type CellarAllocationStatus =
    | 'STAGED FOR ARRIVAL'
    | 'HELD IN BOND'
    | 'CELLAR EQUILIBRIUM'
    | 'TRANSFERRED TO SUITE';

export type CellarCruCategory =
    | 'SUPER_TUSCAN'
    | 'BURGUNDY_GRAND_CRU'
    | 'CHAMPAGNE_VINTAGE'
    | 'PIEDMONT_BAROLO'
    | 'RESERVE_MINERAL_SPRING';

export interface CellarCruAllocation {
    id: string;
    cruName: string;
    provenance?: string;
    quantityDisplay: string;
    vaultLocation: string;
    allocationStatus: CellarAllocationStatus;
    category?: CellarCruCategory;
    serviceProtocol?: string;
}

export interface SecurityCredentialsData {
    verbalConciergePin: string;
    passkeyStatusText: string;
    passkeyHardwareToken: string;
    confidentialityLevel: string;
    lastAttestationDate?: string;
    emergencyConciergePhone?: string;
}

export interface DossierMapperOptions {
    activeBookingMajordomo?: {
        name: string;
        role?: string;
        phone?: string | null;
        avatarUrl?: string | null;
        sanctuaryName?: string;
    } | null;
    confirmedStaysCount?: number;
    activeCellarCount?: number;
}

export interface ProfileExtendedTabsViewModel {
    upcomingStay: ActiveSanctuaryStayData | null;
    upcomingStays?: ActiveSanctuaryStayData[];
    cellarAllocations: CellarCruAllocation[];
    securityData: SecurityCredentialsData;
}

export interface ProfileTabsMapperOptions {
    activeBookingOverride?: {
        bookingReference: string;
        bookingType?: UpcomingBookingType;
        sanctuaryName?: string | null;
        sanctuaryCity?: string | null;
        sanctuaryRegion?: string | null;
        suiteTitle?: string | null;
        unitCode?: string | null;
        checkInDate: Date | string;
        checkOutDate: Date | string;
        numberOfNights?: number | null;
        chauffeurProtocol?: string | null;
        accessMethod?: string | null;
    } | null;
    customCellarAllocations?: CellarCruAllocation[];
    conciergeHotline?: string;
}

export interface InscribedLineItemSummary {
    id: string;
    title: string;
    itemType: string;
    scheduledDateDisplay?: string;
    totalPrice: number;
    currency: string;
    canCancel: boolean;
}

export interface ActiveSanctuaryStayData {
    bookingType?: UpcomingBookingType;
    bookingReference: string;
    sanctuaryName: string;
    enclaveLocation?: string;
    suiteTitle: string;
    unitCode?: string;
    dateRangeDisplay: string;
    nightsCountDisplay: string;
    numberOfNights?: number;
    chauffeurProtocol: string;
    sanctuaryAccessMethod: string;
    attendingHostName: string;
    attendingHostRole: string;
    attendingHostPhone?: string;
    itineraryHref?: string;
    inscribedLineItems?: InscribedLineItemSummary[];
}


// ============================================================================
// 3. HOST LIAISON RESOLVER
// ============================================================================

export function formatMajordomoCard(
    user: FullUserWithProfileAndBookings,
    activeBookingMajordomo?: DossierMapperOptions['activeBookingMajordomo']
): MajordomoHostInfo {
    const tier = (user.sovereignTier || 'EXPLORER').toUpperCase();

    if (activeBookingMajordomo) {
        const phone = activeBookingMajordomo.phone || '+39 089 875 111';
        return {
            name: activeBookingMajordomo.name,
            title:
                activeBookingMajordomo.role === 'MAJORDOMO'
                    ? 'Assigned Senior Majordomo & Sommelier'
                    : 'Resident Host Liaison',
            statusText: 'Private Line Active',
            locationText: activeBookingMajordomo.sanctuaryName
                ? `${activeBookingMajordomo.sanctuaryName} • On Duty`
                : 'Positano Cliffside Estate',
            phoneDisplay: phone,
            phoneTel: phone.replace(/\s+/g, ''),
            avatarUrl: activeBookingMajordomo.avatarUrl || '/limestone-villa.png',
            avatarAlt: `Portrait of assigned Majordomo ${activeBookingMajordomo.name}`,
        };
    }

    if (user.primaryMajordomo) {
        const phone = user.primaryMajordomo.phone || '+39 089 875 999';
        return {
            name: user.primaryMajordomo.name,
            title: 'Personal Intendant & Chief Sommelier',
            statusText: 'Global CIP Line 24/7 Active',
            locationText: 'Sovereign Diplomatic Protocol',
            phoneDisplay: phone,
            phoneTel: phone.replace(/\s+/g, ''),
            avatarUrl: user.primaryMajordomo.avatarUrl || '/limestone-villa.png',
            avatarAlt: `Portrait of Personal Attache ${user.primaryMajordomo.name}`,
        };
    }

    if (tier === 'EXPLORER') {
        return {
            name: 'Central Concierge Desk',
            title: 'Resident Guest Liaison',
            statusText: 'Desk Relay Standing By',
            locationText: 'Main Colonnade Portico',
            phoneDisplay: '+39 089 875 000',
            phoneTel: '+39089875000',
            avatarUrl: '/garden-pavillion.png',
            avatarAlt: 'Aurelia Concierge Desk Insignia',
        };
    }

    return {
        name: 'Matteo Bellini',
        title: 'Senior Majordomo & Sommelier',
        statusText: 'Private Line Active',
        locationText: 'Positano Cliffside Estate',
        phoneDisplay: '+39 089 875 111',
        phoneTel: '+39089875111',
        avatarUrl: '/limestone-villa.png',
        avatarAlt: 'Portrait of assigned Senior Majordomo Matteo Bellini',
    };
}

// ============================================================================
// 4. DOSSIER HEADER MAPPER (USER AS INPUT)
// ============================================================================

export function mapDossierHeaderData(
    user: FullUserWithProfileAndBookings,
    options: DossierMapperOptions = {}
): PatronDossierInfo {
    const profile = user.profile;

    const honorific = user.title?.trim() || 'Lady';
    const fullName = `${honorific} ${user.firstName} ${user.lastName}`.trim();

    const { membershipTier, tierBadge } = formatTierMetadata(user.sovereignTier);

    const memberSinceYear = user.createdAt ? new Date(user.createdAt).getFullYear() : 2021;
    const staysCount = user.lifetimeStaysCount ?? 0;
    const confidentiality = profile?.confidentialityLevel || 'Level IV Swiss Banking Privacy Protocol';
    const provenanceNotice = `Active Member since ${memberSinceYear} • ${staysCount} Global Sanctuary Residencies • ${confidentiality}`;

    const majordomo = formatMajordomoCard(user, options.activeBookingMajordomo);

    return {
        fullName,
        folioNumber: user.sovereignKeyNumber,
        membershipTier,
        tierBadge,
        provenanceNotice,
        avatarUrl: user.avatarUrl || '/garden-pavillion.png',
        avatarAlt: `Verified Sovereign Patron ${fullName}`,
        majordomo,
    };
}

// ============================================================================
// 5. EXTENDED TABS MAPPER (USER AS INPUT)
// ============================================================================

export function mapProfileExtendedTabsData(
    user: FullUserWithProfileAndBookings,
    options: ProfileTabsMapperOptions = {}
): ProfileExtendedTabsViewModel {
    const profile = user.profile;
    const tier = user.sovereignTier || 'EXPLORER';

    // 1. Resolve All Upcoming / Active Bookings (Accommodations, Experiences & Dining)
    const activeBookings = (user.bookings || [])
        .filter(function (b) {
            return (
                b.status === 'CONFIRMED' ||
                b.status === 'CHECKED_IN' ||
                b.status === 'GUARANTEED'
            );
        })
        .sort(function (a, b) {
            const dateA = new Date(a.checkInDate).getTime();
            const dateB = new Date(b.checkInDate).getTime();
            return dateA - dateB;
        });

    let upcomingStays: ActiveSanctuaryStayData[] = [];

    if (options.activeBookingOverride) {
        const override = options.activeBookingOverride;
        const nights = computeNightsCount(
            override.checkInDate,
            override.checkOutDate,
            override.numberOfNights ?? 7
        );
        const host = resolveHostLiaisonByTier(tier, user.primaryMajordomo);
        const bookingType: UpcomingBookingType = override.bookingType || 'ACCOMMODATION';

        upcomingStays.push({
            bookingType,
            bookingReference: override.bookingReference,
            sanctuaryName: override.sanctuaryName || 'Aurelia Sanctuary Positano',
            enclaveLocation: `${override.sanctuaryCity || 'Positano'} • ${override.sanctuaryRegion || 'Amalfi Coast'}`,
            suiteTitle: override.suiteTitle || 'The Azure Master Ocean Suite',
            unitCode: override.unitCode || 'Suite 402',
            dateRangeDisplay: formatDateRange(override.checkInDate, override.checkOutDate),
            nightsCountDisplay: bookingType === 'ACCOMMODATION' ? nights.display : '',
            numberOfNights: nights.count,
            chauffeurProtocol:
                override.chauffeurProtocol ||
                'Maybach S680 Rendezvous (Naples Heliport into Coastal Pad)',
            sanctuaryAccessMethod:
                override.accessMethod ||
                'Hardware & Sea-Gate Slipway Clearance Active (Biometric NFC)',
            attendingHostName: host.hostName,
            attendingHostRole: host.hostRole,
            attendingHostPhone: host.phoneDisplay,
            itineraryHref:
                bookingType === 'ACCOMMODATION'
                    ? `/confirmation?bookingRef=${encodeURIComponent(override.bookingReference)}`
                    : `/experiences/confirmation?bookingRef=${encodeURIComponent(override.bookingReference)}`,
        });
    } else if (activeBookings.length > 0) {
        upcomingStays = activeBookings.map(function (b) {
            const bookingType: UpcomingBookingType =
                b.bookingType === 'EXPERIENCE' || b.bookingType === 'DINING_RESERVATION'
                    ? b.bookingType
                    : 'ACCOMMODATION';

            const nights = computeNightsCount(
                b.checkInDate,
                b.checkOutDate,
                b.numberOfNights ?? 7
            );
            const assignedStaff = b.assignedMajordomo || user.primaryMajordomo;
            const host = resolveHostLiaisonByTier(tier, assignedStaff);
            const totalGuests = (b.adultsCount ?? 1) + (b.childrenCount ?? 0);

            let suiteTitle = b.accommodationCategory?.name || 'The Azure Master Ocean Suite';
            let unitCode: string | undefined = b.roomUnit?.unitCode
                ? `Suite ${b.roomUnit.unitCode}`
                : undefined;
            let nightsCountDisplay = nights.display;
            let chauffeurProtocol =
                b.transportDesignation ||
                'Maybach S680 Rendezvous (Naples Marina / Heliport into Coastal Pad)';
            let sanctuaryAccessMethod =
                'Hardware & Sea-Gate Slipway Clearance Active (Biometric NFC)';
            let itineraryHref = `/confirmation?bookingRef=${encodeURIComponent(b.bookingReference)}`;

            if (bookingType === 'EXPERIENCE') {
                const expItem =
                    b.lineItems?.find(function (li) {
                        return Boolean(li.experience) || li.itemType === 'EXPERIENCE';
                    }) || b.lineItems?.[0];

                const durationMins = expItem?.experience?.durationMinutes || expItem?.durationMinutes;
                suiteTitle =
                    expItem?.experience?.title ||
                    expItem?.title ||
                    b.accommodationCategory?.name ||
                    'Curated Sanctuary Expedition';
                unitCode = durationMins
                    ? `${Math.round((durationMins / 60) * 10) / 10}h Charter`
                    : undefined;
                nightsCountDisplay = `${totalGuests} ${totalGuests === 1 ? 'Guest' : 'Guests'}`;
                chauffeurProtocol = b.transportDesignation || 'Private Pier & Concierge Dispatch';
                sanctuaryAccessMethod = 'Harbor Slipway & Vessel Boarding Pass';
                itineraryHref = `/experiences/confirmation?bookingRef=${encodeURIComponent(b.bookingReference)}`;
            } else if (bookingType === 'DINING_RESERVATION') {
                const diningItem =
                    b.lineItems?.find(function (li) {
                        return li.itemType === 'DINING' || li.itemType === 'DINING_RESERVATION';
                    }) || b.lineItems?.[0];

                suiteTitle =
                    diningItem?.title ||
                    b.accommodationCategory?.name ||
                    'Michelin Gastronomic Table';
                unitCode = `${totalGuests} ${totalGuests === 1 ? 'Cover' : 'Covers'}`;
                nightsCountDisplay = '';
                chauffeurProtocol = b.transportDesignation || 'Evening Sommelier & Terrace Seating';
                sanctuaryAccessMethod = 'Smart-Tailored Resort Elegance';
                itineraryHref = `/experiences/confirmation?bookingRef=${encodeURIComponent(b.bookingReference)}`;
            }

            const inscribedLineItems: InscribedLineItemSummary[] =
                bookingType === 'ACCOMMODATION' && Array.isArray(b.lineItems)
                    ? b.lineItems
                          .filter(function (li) {
                              return (
                                  li.itemType === 'EXPERIENCE' ||
                                  li.itemType === 'DINING_RESERVATION' ||
                                  li.itemType === 'DINING' ||
                                  Boolean(li.experience)
                              );
                          })
                          .map(function (li) {
                              const itemTotal =
                                  typeof li.totalPrice === 'number'
                                      ? li.totalPrice
                                      : li.unitPrice * li.quantity;

                              return {
                                  id: li.id,
                                  title: li.experience?.title || li.title,
                                  itemType: li.itemType,
                                  scheduledDateDisplay: li.scheduledDate
                                      ? new Date(li.scheduledDate).toLocaleDateString('en-US', {
                                            month: 'short',
                                            day: '2-digit',
                                            year: 'numeric',
                                        })
                                      : undefined,
                                  totalPrice: itemTotal,
                                  currency: li.currency || b.currency || 'EUR',
                                  canCancel: itemTotal > 0,
                              };
                          })
                    : [];

           return {
                bookingType,
                bookingReference: b.bookingReference,
                sanctuaryName: b.sanctuary?.name || 'Aurelia Sanctuary Positano',
                enclaveLocation: `${b.sanctuary?.city || 'Positano'} • ${b.sanctuary?.region || 'Amalfi Coast'}`,
                suiteTitle,
                unitCode,
                dateRangeDisplay: formatDateRange(b.checkInDate, b.checkOutDate),
                nightsCountDisplay,
                numberOfNights: nights.count,
                chauffeurProtocol,
                sanctuaryAccessMethod,
                attendingHostName: host.hostName,
                attendingHostRole: host.hostRole,
                attendingHostPhone: host.phoneDisplay,
                itineraryHref,
                inscribedLineItems,
            };
        });
    }

    const primaryUpcomingStay = upcomingStays.length > 0 ? upcomingStays[0] : null;

    // 2. Resolve Cellar Allocations
    const preferredCru =
        profile?.preferredChampagneOrCru ||
        "2016 Tenuta dell'Ornellaia Bolgheri Superiore";

    const cellarAllocations: CellarCruAllocation[] =
        options.customCellarAllocations && options.customCellarAllocations.length > 0
            ? options.customCellarAllocations
            : [
                  {
                      id: 'cellar-cru-01',
                      cruName: preferredCru,
                      provenance: 'Tuscan Coast • Cellar Vault Reserve #AUR-2016-ORN',
                      quantityDisplay: '2 Bottles (750ml)',
                      vaultLocation: 'Vault Shelf #AUR-ORN-16',
                      allocationStatus: primaryUpcomingStay ? 'STAGED FOR ARRIVAL' : 'CELLAR EQUILIBRIUM',
                      category: 'SUPER_TUSCAN',
                      serviceProtocol: 'Decanted into mouth-blown Riedel decanter 90m prior • 16.5°C serve',
                  },
                  {
                      id: 'cellar-cru-02',
                      cruName: '2015 Domaine de la Romanée-Conti Échézeaux Grand Cru',
                      provenance: 'Côte de Nuits • Burgundy Grand Cru',
                      quantityDisplay: '1 Bottle (750ml)',
                      vaultLocation: 'Vault Shelf #AUR-DRC-15',
                      allocationStatus: 'HELD IN BOND',
                      category: 'BURGUNDY_GRAND_CRU',
                      serviceProtocol: 'Cellar temperature equilibrium • Staged on request',
                  },
                  {
                      id: 'cellar-cru-03',
                      cruName: '2008 Dom Pérignon Rosé Vintage Brut',
                      provenance: 'Épernay • Champagne Millésimé',
                      quantityDisplay: '3 Bottles (750ml)',
                      vaultLocation: 'Vault Shelf #AUR-DOM-08',
                      allocationStatus: 'HELD IN BOND',
                      category: 'CHAMPAGNE_VINTAGE',
                      serviceProtocol: 'Chilled sub-zero stone credenza staging • 7.0°C serve',
                  },
              ];

    // 3. Resolve Security Credentials
    const pin = profile?.verbalConciergePin || '8829';
    const folioCode = user.sovereignKeyNumber || 'AUR-8911-S';
    const confidentiality =
        profile?.confidentialityLevel ||
        'Level IV Swiss Banking Privacy Protocol';

    const securityData: SecurityCredentialsData = {
        verbalConciergePin: pin,
        passkeyStatusText: 'Apple Sovereign ID Active • FIDO2 WebAuthn',
        passkeyHardwareToken: `#SE-${folioCode}`,
        confidentialityLevel: confidentiality,
        lastAttestationDate: 'Authenticated at induction • In Perpetuity',
        emergencyConciergePhone: options.conciergeHotline || '+39 089 875 111',
    };

    return {
        upcomingStay: primaryUpcomingStay,
        upcomingStays,
        cellarAllocations,
        securityData,
    };
}