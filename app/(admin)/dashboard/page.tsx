import React from 'react';
import { redirect } from 'next/navigation';
import { Prisma } from '@/app/generated/prisma/client';
import { prisma } from '@/lib/config/prisma';
import { getAuthenticatedUser } from '@/lib/hotel/actions/auth';
import { mapSanctuariesToManualReservationOptions } from '@/lib/admin/mappers/manifestMapper';
import { ReservationsManifestPage } from '@/pages/admin/ReservationManifestPage';
import type { ManifestStatusFilter } from '@/components/admin/dashboard/ManifestFilterBar';
import type { ManifestBookingRow } from '@/components/admin/dashboard/ManifestTable';
import type { GuestFolioDrawerData } from '@/components/admin/dashboard/GuestFolioDrawer';

interface DashboardPageProps {
    searchParams: Promise<{
        q?: string;
        status?: string;
        category?: string;
        sanctuary?: string;
        window?: string;
        page?: string;
    }>;
}

const PAGE_SIZE = 10;

function formatCurrency(amount: number, currency: string = 'EUR'): string {
    const symbol = currency === 'USD' ? '$' : currency === 'GBP' ? '£' : '€';
    return `${symbol}${amount.toLocaleString('en-US', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    })}`;
}

function formatDateRange(start: Date | null, end: Date | null): string {
    if (!start || !end) return 'TBD';
    const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
    return `${start.toLocaleDateString('en-US', opts)} – ${end.toLocaleDateString('en-US', opts)}`;
}

function resolveMediaUrl(
    rawPath: string | null | undefined,
    folder: 'accommodations' | 'experiencesAndDiningVenues'
): string {
    
    const trimmed = (rawPath || '/accommodations/limestone-villa.png').trim();
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
        return trimmed;
    }
    if (trimmed.startsWith(`/${folder}/`)) {
        return trimmed;
    }
    if (trimmed.startsWith('/')) {
        return `/${folder}${trimmed}`;
    }
    return `/${folder}/${trimmed}`;
}

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
    const actor = await getAuthenticatedUser();
    if (!actor || (actor.role !== 'STAFF' && actor.role !== 'SUPER_ADMIN')) {
        redirect('/login?redirect=/dashboard');
    }

    const isSuperAdmin = actor.role === 'SUPER_ADMIN';
    let scopedSanctuaryId: string | null = null;
    let activeStaffName = actor.firstName || 'Executive Admin';
    let activeStaffRole = isSuperAdmin ? 'SUPER ADMIN' : 'STAFF';

    if (!isSuperAdmin) {
        const staffMember = await prisma.staffMember.findFirst({
            where: {
                email: actor.email,
                isActive: true,
            },
            select: {
                sanctuaryId: true,
                name: true,
                role: true,
            },
        });

        if (!staffMember) {
            redirect('/login?redirect=/dashboard');
        }

        scopedSanctuaryId = staffMember.sanctuaryId;
        activeStaffName = staffMember.name;
        activeStaffRole = staffMember.role.replace(/_/g, ' ');
    }

    const params = await searchParams;
    const queryText = (params.q || '').trim();
    const statusFilter = (params.status || 'ALL') as ManifestStatusFilter;
    const categorySlug = (params.category || '').trim();
    const selectedSanctuarySlug = isSuperAdmin ? (params.sanctuary || '').trim() : '';
    const dateWindow = params.window || '7d';
    const currentPage = Math.max(1, Number(params.page || '1') || 1);

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(startOfToday);
    endOfToday.setDate(endOfToday.getDate() + 1);

    const sanctuaryFilterWhere: Prisma.SanctuaryWhereInput = scopedSanctuaryId
        ? { id: scopedSanctuaryId }
        : selectedSanctuarySlug
          ? { slug: selectedSanctuarySlug }
          : {};

    const bookingSanctuaryScope: Prisma.BookingWhereInput = scopedSanctuaryId
        ? { sanctuaryId: scopedSanctuaryId }
        : selectedSanctuarySlug
          ? { sanctuary: { slug: selectedSanctuarySlug } }
          : {};

    const whereClause: Prisma.BookingWhereInput = {
        ...bookingSanctuaryScope,
    };

    if (queryText) {
        whereClause.OR = [
            { guestLastName: { contains: queryText, mode: 'insensitive' } },
            { bookingReference: { contains: queryText, mode: 'insensitive' } },
            { roomUnit: { unitCode: { contains: queryText, mode: 'insensitive' } } },
        ];
    }

    if (categorySlug) {
        whereClause.roomUnit = {
            accommodationCategory: {
                slug: categorySlug,
            },
        };
    }

    if (statusFilter === 'ARRIVING_TODAY') {
        whereClause.checkInDate = {
            gte: startOfToday,
            lt: endOfToday,
        };
    } else if (statusFilter === 'IN_HOUSE') {
        whereClause.status = 'CHECKED_IN';
    } else if (statusFilter === 'CONFIRMED') {
        whereClause.status = 'CONFIRMED';
    } else if (statusFilter === 'CHECKED_OUT') {
        whereClause.status = 'CHECKED_OUT';
    }

    const [
        sanctuaries,
        suiteCategories,
        totalRoomUnitsCount,
        occupiedUnitsCount,
        totalMatchingCount,
        bookings,
        allActiveBookings,
    ] = await Promise.all([
        prisma.sanctuary.findMany({
            where: scopedSanctuaryId ? { id: scopedSanctuaryId } : {},
            select: {
                id: true,
                slug: true,
                name: true,
                code: true,
                city: true,
                country: true,
                accommodations: {
                    select: {
                        id: true,
                        name: true,
                        basePriceNightly: true,
                        currency: true,
                        roomUnits: {
                            select: {
                                id: true,
                                unitCode: true,
                                status: true,
                                bookings: {
                                    where: {
                                        status: {
                                            notIn: ['CANCELLED', 'NO_SHOW'],
                                        },
                                    },
                                    select: {
                                        checkInDate: true,
                                        checkOutDate: true,
                                    },
                                },
                            },
                            orderBy: { unitCode: 'asc' },
                        },
                    },
                    orderBy: { name: 'asc' },
                },
                experiences: {
                    select: {
                        id: true,
                        title: true,
                        pricePerPerson: true,
                        currency: true,
                        maxPartySize: true,
                        operatingDays: true,
                        dailySlots: true,
                        bookings: {
                            where: {
                                itemType: 'EXPERIENCE',
                                booking: {
                                    status: {
                                        notIn: ['CANCELLED', 'NO_SHOW'],
                                    },
                                },
                            },
                            select: {
                                scheduledDate: true,
                                scheduledTime: true,
                            },
                        },

                    },
                    orderBy: { title: 'asc' },
                },
                diningVenues: {
                    select: {
                        id: true,
                        name: true,
                        tastingMenuPrice: true,
                        currency: true,
                        maxPartySize: true,
                        operatingDays: true,
                        dailySlots: true,
                        bookings: {
                            where: {
                                booking: {
                                    status: {
                                        notIn: ['CANCELLED', 'NO_SHOW'],
                                    },
                                },
                            },
                            select: {
                                scheduledDate: true,
                                scheduledTime: true,
                            },
                        },
                    },
                    orderBy: { name: 'asc' },
                },
            },
            orderBy: { createdAt: 'asc' },
        }),
        prisma.accommodationCategory.findMany({
            where:
                sanctuaryFilterWhere.id || sanctuaryFilterWhere.slug
                    ? { sanctuary: sanctuaryFilterWhere }
                    : {},
            select: { slug: true, name: true },
            orderBy: { name: 'asc' },
        }),
        prisma.roomUnit.count({
            where:
                sanctuaryFilterWhere.id || sanctuaryFilterWhere.slug
                    ? { accommodationCategory: { sanctuary: sanctuaryFilterWhere } }
                    : {},
        }),
        prisma.booking.count({
            where: {
                ...bookingSanctuaryScope,
                status: 'CHECKED_IN',
                roomUnitId: { not: null },
            },
        }),
        prisma.booking.count({ where: whereClause }),
        prisma.booking.findMany({
            where: whereClause,
            include: {
                sanctuary: {
                    include: {
                        diningVenues: {
                            select: {
                                name: true,
                                mediaData: true,
                            },
                        },
                    },
                },
                roomUnit: {
                    include: {
                        accommodationCategory: true,
                    },
                },
                user: {
                    include: {
                        profile: true,
                        primaryMajordomo: true,
                    },
                },
                lineItems: {
                    where: {
                        OR: [
                            { itemType: 'EXPERIENCE' },
                            { itemType: 'DINING_RESERVATION' },
                        ],
                    },
                    include: {
                        experience: {
                            select: {
                                mediaData: true,
                            },
                        },
                        diningVenue: {
                            select: {
                                mediaData: true
                            }
                        }
                    },
                },
                folio: true,
            },
            orderBy: { checkInDate: 'asc' },
            skip: (currentPage - 1) * PAGE_SIZE,
            take: PAGE_SIZE,
        }),
        prisma.booking.findMany({
            where: bookingSanctuaryScope,
            select: {
                status: true,
                checkInDate: true,
                checkOutDate: true,
                grandTotal: true,
            },
        }),
    ]);

    const activeSanctuary =
        (selectedSanctuarySlug
            ? sanctuaries.find((s) => s.slug === selectedSanctuarySlug)
            : null) ||
        (scopedSanctuaryId ? sanctuaries[0] : null);

    const drawerSanctuaries = mapSanctuariesToManualReservationOptions(sanctuaries);

    const headerSanctuaryName = activeSanctuary
        ? activeSanctuary.name
        : 'All Sanctuaries (Portfolio)';
    const headerSanctuaryLocation = activeSanctuary
        ? `${activeSanctuary.city}, ${activeSanctuary.country}`
        : `${sanctuaries.length} Global Estates`;
    const mastheadSanctuaryLabel = activeSanctuary
        ? `${activeSanctuary.city}, ${activeSanctuary.country} (${activeSanctuary.code})`
        : 'All Aurelia Sanctuaries (Portfolio)';

    const arrivingTodayCount = allActiveBookings.filter(function (b) {
        return (
            b.checkInDate &&
            b.checkInDate >= startOfToday &&
            b.checkInDate < endOfToday
        );
    }).length;

    const departingTodayCount = allActiveBookings.filter(function (b) {
        return (
            b.checkOutDate &&
            b.checkOutDate >= startOfToday &&
            b.checkOutDate < endOfToday
        );
    }).length;

    const inHouseCount = allActiveBookings.filter(function (b) {
        return b.status === 'CHECKED_IN';
    }).length;

    const confirmedCount = allActiveBookings.filter(function (b) {
        return b.status === 'CONFIRMED';
    }).length;

    const checkedOutCount = allActiveBookings.filter(function (b) {
        return b.status === 'CHECKED_OUT';
    }).length;

    const projectedRevenue = allActiveBookings.reduce(function (sum, b) {
        return sum + (b.grandTotal || 0);
    }, 0);

    const occupancyPercent =
        totalRoomUnitsCount > 0
            ? Math.round((occupiedUnitsCount / totalRoomUnitsCount) * 100)
            : 0;

    const rows: ManifestBookingRow[] = [];
    const drawerDataById: Record<string, GuestFolioDrawerData> = {};

    bookings.forEach(function (booking) {
        const currency = booking.currency || 'EUR';
        const grandTotal = booking.grandTotal || 0;
        const balanceDue = booking.balanceDueAtCheckIn || 0;
        const sovereignTier = booking.user?.sovereignTier || 'EXPLORER';

        const isAccommodation = booking.bookingType === 'ACCOMMODATION';
        const primaryActivityItem = booking.lineItems[0];

        const resolvedAllocationName = isAccommodation
            ? booking.roomUnit?.accommodationCategory?.name || 'Sanctuary Suite'
            : primaryActivityItem?.title ||
              (booking.bookingType === 'DINING_RESERVATION'
                  ? 'Sanctuary Dining Table'
                  : 'Curated Experience');

        const resolvedDateDisplay = isAccommodation
            ? formatDateRange(booking.checkInDate, booking.checkOutDate)
            : (primaryActivityItem?.scheduledDate || booking.checkInDate)?.toLocaleDateString(
                  'en-US',
                  { month: 'short', day: 'numeric' , timeZone: 'UTC' }
              ) || 'TBD';

        let resolvedHeroImageUrl: string;
        if (isAccommodation) {
            const rawSuiteImage = (
                booking.roomUnit?.accommodationCategory?.mediaData as
                    | { heroImage?: string }
                    | null
                    | undefined
            )?.heroImage;
            resolvedHeroImageUrl = resolveMediaUrl(
                rawSuiteImage,
                'accommodations'
            );
        } else {
            const matchedDiningVenue =
                booking.bookingType === 'DINING_RESERVATION' && primaryActivityItem
                    ? booking.sanctuary?.diningVenues.find(function (v) {
                          return (
                              v.name.toLowerCase() ===
                              primaryActivityItem.title.toLowerCase()
                          );
                      })
                    : undefined;
                
            const rawActivityImage = (
                (primaryActivityItem?.experience?.mediaData ||
                    matchedDiningVenue?.mediaData) as
                    | { imageUrl?: string }
                    | null
                    | undefined
            )?.imageUrl;

            resolvedHeroImageUrl = resolveMediaUrl(
                rawActivityImage,
                'experiencesAndDiningVenues'
            );
        }

        rows.push({
            id: booking.id,
            bookingReference: booking.bookingReference,
            bookingType: booking.bookingType,
            sanctuaryCode: booking.sanctuary?.code || 'POS-01',
            guestTitle: booking.guestTitle,
            guestFirstName: booking.guestFirstName || 'Esteemed ',
            guestLastName: booking.guestLastName || 'Patron',
            adultsCount: booking.adultsCount,
            childrenCount: booking.childrenCount,
            unitCode: booking.roomUnit?.unitCode || 'UNASSIGNED',
            housekeepingStatus:
                booking.roomUnit?.status || 'CLEAN_INSPECTED',
            accommodationName: resolvedAllocationName,
            dateRangeDisplay: resolvedDateDisplay,
            numberOfNights: booking.numberOfNights || 1,
            lineItems: booking.lineItems.map(function (item) {
                return {
                    id: item.id,
                    title: item.title,
                };
            }),
            grandTotalDisplay: formatCurrency(grandTotal, currency),
            settlementStatus: booking.folio?.status || 'OPEN',
            balanceDueDisplay: formatCurrency(balanceDue, currency),
            sovereignTier,
        });

        drawerDataById[booking.id] = {
            id: booking.id,
            bookingReference: booking.bookingReference,
            bookingType: booking.bookingType,
            status: booking.status,
            sovereignTier,
            sovereignKeyNumber: booking.user?.sovereignKeyNumber || null,
            lifetimeStaysCount: booking.user?.lifetimeStaysCount || 0,
            guestTitle: booking.guestTitle,
            guestFirstName: booking.guestFirstName || 'Esteemed ',
            guestLastName: booking.guestLastName || 'Patron',
            guestEmail: booking.user?.email || '',
            guestPhone: booking.user?.phoneNumber || '',
            guestCountryIso: booking.guestCountryIso,
            accompanyingGuestName: booking.accompanyingGuestName,
            unitCode: booking.roomUnit?.unitCode || 'UNASSIGNED',
            accommodationName: resolvedAllocationName,
            squareMeters: booking.roomUnit?.accommodationCategory?.squareMeters || 120,
            viewOrientation:
                booking.roomUnit?.accommodationCategory?.viewOrientation ||
                'Panoramic Sea View',
            housekeepingStatus:
                booking.roomUnit?.status || 'CLEAN_INSPECTED',
            suiteImageUrl: resolvedHeroImageUrl,
            partySize: (booking.adultsCount || 0) + (booking.childrenCount || 0),
            transportDesignation: booking.transportDesignation,
            selectedArrivalWindowId: booking.selectedArrivalWindowId,
            assignedMajordomoName:
                booking.user?.primaryMajordomo?.name || 'Matteo Bellini',
            specialRequests: booking.specialRequests,
            roomAromaBlend: booking.user?.profile?.roomAromaBlend,
            aromaIntensityPercent: booking.user?.profile?.aromaIntensityPercent,
            preferredPillowLeft: booking.user?.profile?.preferredPillowLeft,
            selectedPillowId: booking.selectedPillowId,
            targetTemperatureCelsius: booking.targetTemperatureCelsius,
            idealRoomTemperatureCelsius: Number(
                booking.user?.profile?.idealRoomTemperatureCelsius
            ),
            turndownHerbalTea: booking.user?.profile?.turndownHerbalTea,
            preferredSoakingSalts: booking.user?.profile?.preferredSoakingSalts,
            dietaryAndCellarNuances: booking.dietaryAndCellarNuances,
            lineItems: booking.lineItems.map(function (item) {
                return {
                    id: item.id,
                    title: item.title,
                    itemType: item.itemType,
                    quantity: item.quantity,
                    totalPriceDisplay: formatCurrency(item.totalPrice || 0, currency),
                    scheduledDisplay: item.scheduledDate
                        ? item.scheduledDate.toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              timeZone: 'UTC',
                          })
                        : null,
                    scheduledTimeDisplay: item.scheduledTime
                        ? item.scheduledTime.toLocaleTimeString('en-US', {
                              hour: 'numeric',
                              minute: '2-digit',
                              hour12: true,
                              timeZone: 'UTC',
                          })
                        : null,
                };
            }),

            roomNightlyTotalDisplay: formatCurrency(
                booking.roomNightlyTotal || 0,
                currency
            ),
            experiencesTotalDisplay: formatCurrency(
                booking.experiencesTotal || 0,
                currency
            ),
            sovereignDiscountDisplay: formatCurrency(
                booking.sovereignDiscountTotal || 0,
                currency
            ),
            taxesAndServiceDisplay: formatCurrency(
                booking.taxesAndServiceTotal || 0,
                currency
            ),
            cityTaxDisplay: formatCurrency(booking.cityTaxTotal || 0, currency),
            grandTotalDisplay: formatCurrency(grandTotal, currency),
            depositPaidDisplay: formatCurrency(booking.depositPaid || 0, currency),
            balanceDueDisplay: formatCurrency(balanceDue, currency),
            folioStatus: booking.folio?.status || 'OPEN',
            cardBrand: booking.folio?.cardBrand,
            cardLast4: booking.folio?.cardLast4,
            checkInDateIso: booking.checkInDate.toISOString(),
            checkOutDateIso: booking.checkOutDate.toISOString(),
        };
    });

    const totalPages = Math.max(1, Math.ceil(totalMatchingCount / PAGE_SIZE));

    return (
        <ReservationsManifestPage
            header={{
                sanctuaryName: headerSanctuaryName,
                sanctuaryLocation: headerSanctuaryLocation,
                localTimeDisplay: '14:32 CEST',
                weatherDisplay: '24°C Clear',
                occupancyPercent,
                adrDisplay: '€4,850',
                staffName: activeStaffName,
                staffRole: activeStaffRole,
                unreadAlertsCount: arrivingTodayCount,
            }}
            drawerSanctuaries={drawerSanctuaries}
            defaultSanctuaryId={activeSanctuary?.id || sanctuaries[0]?.id}
            sanctuaryLabel={mastheadSanctuaryLabel}
            metrics={{
                totalBookings: allActiveBookings.length,
                arrivingToday: arrivingTodayCount,
                inHouse: inHouseCount,
                departingToday: departingTodayCount,
                projectedRevenueDisplay: formatCurrency(projectedRevenue),
                occupancyCapacityNote: `${occupiedUnitsCount}/${totalRoomUnitsCount} units`,
                arrivalTransferNote: 'Pier M2 & Helipad',
                inHouseBreakdownNote: 'Active suites',
                departureNote: 'Scheduled check-outs',
                revenueDeltaNote: '+12.4% vs LY',
            }}
            suiteCategories={suiteCategories}
            sanctuaries={
                isSuperAdmin
                    ? sanctuaries.map((s) => ({
                          id: s.id,
                          slug: s.slug,
                          name: s.name,
                          code: s.code,
                      }))
                    : undefined
            }
            initialSanctuary={selectedSanctuarySlug}
            initialSearch={queryText}
            initialStatus={statusFilter}
            initialCategory={categorySlug}
            initialDateWindow={dateWindow}
            statusCounts={{
                all: allActiveBookings.length,
                arrivingToday: arrivingTodayCount,
                inHouse: inHouseCount,
                confirmed: confirmedCount,
                checkedOut: checkedOutCount,
            }}
            rows={rows}
            drawerDataById={drawerDataById}
            totalCount={totalMatchingCount}
            currentPage={currentPage}
            totalPages={totalPages}
        />
    );
}
