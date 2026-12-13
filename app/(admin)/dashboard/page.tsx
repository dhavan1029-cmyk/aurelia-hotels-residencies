import React from 'react';
import { Prisma } from '@/app/generated/prisma/client';
import { prisma } from '@/lib/config/prisma';
import { mapSanctuariesToManualReservationOptions } from '@/lib/admin/mappers/manifestMapper';
import { ManifestUtilityHeader } from '@/components/admin/dashboard/ManifestUtilityHeader';
import { ManifestMastheadAndKpis } from '@/components/admin/dashboard/ManifestMastheadAndKpis';
import {
    ManifestFilterBar,
    ManifestStatusFilter,
} from '@/components/admin/dashboard/ManifestFilterBar';
import { ManifestInteractiveCoordinator } from '@/components/admin/dashboard/ManifestInteractiveCoordinator';
import { OperationalDispatchStrip } from '@/components/admin/dashboard/OperationalDispatchStrip';
import type { ManifestBookingRow } from '@/components/admin/dashboard/ManifestTable';
import type { GuestFolioDrawerData } from '@/components/admin/dashboard/GuestFolioDrawer';

interface DashboardPageProps {
    searchParams: Promise<{
        q?: string;
        status?: string;
        category?: string;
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

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
    const params = await searchParams;
    const queryText = (params.q || '').trim();
    const statusFilter = (params.status || 'ALL') as ManifestStatusFilter;
    const categorySlug = (params.category || '').trim();
    const dateWindow = params.window || '7d';
    const currentPage = Math.max(1, Number(params.page || '1') || 1);

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(startOfToday);
    endOfToday.setDate(endOfToday.getDate() + 1);

    // Build strictly typed Prisma where filter
    const whereClause: Prisma.BookingWhereInput = {};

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
            select: {
                id: true,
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
                            },
                            orderBy: { unitCode: 'asc' },
                        },
                    },
                    orderBy: { name: 'asc' },
                },
            },
            orderBy: { createdAt: 'asc' },
        }),
        prisma.accommodationCategory.findMany({
            select: { slug: true, name: true },
            orderBy: { name: 'asc' },
        }),
        prisma.roomUnit.count(),
        prisma.booking.count({
            where: {
                status: 'CHECKED_IN',
                roomUnitId: { not: null },
            },
        }),
        prisma.booking.count({ where: whereClause }),
        prisma.booking.findMany({
            where: whereClause,
            include: {
                sanctuary: true,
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
                lineItems: true,
                folio: true,
            },
            orderBy: { checkInDate: 'asc' },
            skip: (currentPage - 1) * PAGE_SIZE,
            take: PAGE_SIZE,
        }),
        prisma.booking.findMany({
            select: {
                status: true,
                checkInDate: true,
                checkOutDate: true,
                grandTotal: true,
            },
        }),
    ]);

    const sanctuary = sanctuaries[0] || null;
    const drawerSanctuaries = mapSanctuariesToManualReservationOptions(sanctuaries);

    // Compute KPIs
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

    // Map rows & drawer data
    const rows: ManifestBookingRow[] = [];
    const drawerDataById: Record<string, GuestFolioDrawerData> = {};

    bookings.forEach(function (booking) {
        const currency = booking.currency || 'EUR';
        const grandTotal = booking.grandTotal || 0;
        const balanceDue = booking.balanceDueAtCheckIn || 0;
        const sovereignTier = booking.user?.sovereignTier || 'EXPLORER';

        rows.push({
            id: booking.id,
            bookingReference: booking.bookingReference,
            sanctuaryCode: booking.sanctuary?.code || 'POS-01',
            guestTitle: booking.guestTitle,
            guestFirstName: booking.guestFirstName || 'Esteemed ',
            guestLastName: booking.guestLastName || 'Patron',
            adultsCount: booking.adultsCount,
            childrenCount: booking.childrenCount,
            unitCode: booking.roomUnit?.unitCode || 'UNASSIGNED',
            housekeepingStatus:
                booking.roomUnit?.status || 'CLEAN_INSPECTED',
            accommodationName:
                booking.roomUnit?.accommodationCategory?.name || 'Sanctuary Suite',
            dateRangeDisplay: formatDateRange(
                booking.checkInDate,
                booking.checkOutDate
            ),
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
            accommodationName:
                booking.roomUnit?.accommodationCategory?.name || 'Sanctuary Suite',
            squareMeters: booking.roomUnit?.accommodationCategory?.squareMeters || 120,
            viewOrientation:
                booking.roomUnit?.accommodationCategory?.viewOrientation ||
                'Panoramic Sea View',
            housekeepingStatus:
                booking.roomUnit?.status || 'CLEAN_INSPECTED',
            suiteImageUrl:
                (
                    booking.roomUnit?.accommodationCategory?.mediaData as
                        | { heroImage?: string }
                        | null
                        | undefined
                )?.heroImage || '/limestone-villa.png',
            transportDesignation: booking.transportDesignation,
            selectedArrivalWindowId: booking.selectedArrivalWindowId,
            assignedMajordomoName:
                booking.user?.primaryMajordomo?.name || 'Matteo Bellini',
            specialRequests: booking.specialRequests,
            roomAromaBlend: booking.user?.profile?.roomAromaBlend,
            aromaIntensityPercent: booking.user?.profile?.aromaIntensityPercent,
            preferredPillowLeft: booking.user?.profile?.preferredPillowLeft,
            selectedPillowId: booking.selectedPillowId,
            targetTemperatureCelsius:
                booking.targetTemperatureCelsius,
            idealRoomTemperatureCelsius: Number(booking.user?.profile?.idealRoomTemperatureCelsius),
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
            cityTaxDisplay: formatCurrency(
                booking.cityTaxTotal || 0,
                currency
            ),
            grandTotalDisplay: formatCurrency(grandTotal, currency),
            depositPaidDisplay: formatCurrency(
                booking.depositPaid || 0,
                currency
            ),
            balanceDueDisplay: formatCurrency(balanceDue, currency),
            folioStatus: booking.folio?.status || 'OPEN',
            cardBrand: booking.folio?.cardBrand,
            cardLast4: booking.folio?.cardLast4,
        };
    });

    const totalPages = Math.max(1, Math.ceil(totalMatchingCount / PAGE_SIZE));

    return (
        <main className="min-h-screen bg-[#f6f3ee] text-[#1f1e1d]">
            <ManifestUtilityHeader
                sanctuaryName={sanctuary?.name || 'Sanctuary Positano'}
                sanctuaryLocation={`${sanctuary?.city || 'Positano'}, ${
                    sanctuary?.country || 'Italy'
                }`}
                localTimeDisplay="14:32 CEST"
                weatherDisplay="24°C Clear"
                occupancyPercent={occupancyPercent}
                adrDisplay="€4,850"
                staffName="Matteo Bellini"
                staffRole="Senior Majordomo"
                unreadAlertsCount={arrivingTodayCount}
            />

            <div className="max-w-360 mx-auto px-4 sm:px-8 py-8 space-y-6">
                <ManifestMastheadAndKpis
                    sanctuaries={drawerSanctuaries}
                    defaultSanctuaryId={sanctuary?.id}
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
                    sanctuaryLabel={`${sanctuary?.city || 'Positano'}, ${
                        sanctuary?.country || 'Italy'
                    } (${sanctuary?.code || 'POS-01'})`}
                />

                <ManifestFilterBar
                    suiteCategories={suiteCategories}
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
                />

                <ManifestInteractiveCoordinator
                    rows={rows}
                    drawerDataById={drawerDataById}
                    totalCount={totalMatchingCount}
                    currentPage={currentPage}
                    totalPages={totalPages}
                    initialSelectedId={rows[0]?.id || null}
                />

                <OperationalDispatchStrip
                    marinaDispatchNote="Riva Aquarama transfers synchronized with Pier M2 harbor master. Live AIS transponder tracking active."
                    sommelierCellarNote="Private cellar reserves & vintage Krug allocations staged for today's arriving Sovereign Key patrons."
                />
            </div>
        </main>
    );
}
