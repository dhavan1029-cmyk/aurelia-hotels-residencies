import React from 'react';
import { prisma } from '@/lib/config/prisma';
import {
    GuestCrmMastheadAndKpis,
    GuestCrmKpiMetrics,
} from '@/components/admin/guests/GuestCrmMastheadAndKpis';
import { GuestCrmExportRow } from '@/components/admin/guests/GuestCrmHeaderActions';
import {
    GuestCrmFilterBar,
    PatronTierFilter,
    PatronSortOption,
} from '@/components/admin/guests/GuestCrmFilterBar';
import { PatronRegistryRow } from '@/components/admin/guests/PatronRegistryTable';
import {
    PatronDossierDetail,
    PatronCompanionItem,
    PatronBookingHistoryItem,
} from '@/components/admin/guests/PatronDossierInspector';
import { GuestCrmInteractiveCoordinator } from '@/components/admin/guests/GuestCrmInteractiveCoordinator';
import type { MajordomoStaffOption } from '@/components/admin/guests/RegisterPatronDrawer';

const PAGE_SIZE = 10;

interface GuestsPageProps {
    searchParams: Promise<{
        q?: string;
        tier?: string;
        host?: string;
        sort?: string;
        page?: string;
    }>;
}

function formatShortDate(date: Date): string {
    return new Intl.DateTimeFormat('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }).format(date);
}

function parseCompanions(raw: unknown): PatronCompanionItem[] {
    if (!Array.isArray(raw)) return [];
    return raw
        .filter(function (item): item is Record<string, unknown> {
            return typeof item === 'object' && item !== null && 'name' in item;
        })
        .map(function (item) {
            return {
                name: String(item.name || 'Companion'),
                relationship: item.relationship
                    ? String(item.relationship)
                    : undefined,
                clearanceLevel: item.clearanceLevel
                    ? String(item.clearanceLevel)
                    : undefined,
            };
        });
}

export default async function GuestsDirectoryPage({
    searchParams,
}: GuestsPageProps) {
    const resolvedParams = await searchParams;
    const activeQuery = (resolvedParams.q || '').trim();
    const activeTier = (resolvedParams.tier || 'ALL') as PatronTierFilter;
    const activeHostId = resolvedParams.host || 'ALL';
    const activeSort = (resolvedParams.sort || 'SPEND_DESC') as PatronSortOption;
    const requestedPage = Math.max(1, Number(resolvedParams.page || '1') || 1);

    const [sanctuary, staffMembers, patrons] = await Promise.all([
        prisma.sanctuary.findFirst({
            orderBy: { createdAt: 'asc' },
            select: { name: true, code: true },
        }),
        prisma.staffMember.findMany({
            where: { isActive: true },
            orderBy: { name: 'asc' },
            select: { id: true, name: true, role: true },
        }),
        prisma.user.findMany({
            where: { role: 'GUEST' },
            include: {
                profile: true,
                primaryMajordomo: {
                    select: { id: true, name: true, role: true },
                },
                bookings: {
                    orderBy: { checkInDate: 'desc' },
                    include: {
                        sanctuary: { select: { name: true } },
                        accommodationCategory: { select: { name: true } },
                        roomUnit: { select: { unitCode: true } },
                    },
                },
            },
        }),
    ]);

    const sanctuaryName = sanctuary?.name || 'Aurelia Sanctuary Positano';
    const sanctuaryCode = sanctuary?.code || 'POS-01';

    const majordomos: MajordomoStaffOption[] = staffMembers.map(function (s) {
        return {
            id: s.id,
            name: s.name,
            roleTag: s.role,
        };
    });

    // Build normalized patron records
    const allNormalized = patrons.map(function (user) {
        const fullName = `${user.firstName} ${user.lastName}`.trim();
        const activeStay = user.bookings.find(function (b) {
            return b.status === 'CHECKED_IN';
        });
        const isInHouse = Boolean(activeStay);
        const lifetimeNightsCount = user.bookings.reduce(function (sum, b) {
            return sum + (b.numberOfNights || 0);
        }, 0);
        const lastBooking = user.bookings[0];

        const row: PatronRegistryRow = {
            id: user.id,
            sovereignKeyNumber: user.sovereignKeyNumber,
            title: user.title,
            firstName: user.firstName,
            lastName: user.lastName,
            fullName,
            email: user.email,
            phoneNumber: user.phoneNumber,
            nationality: user.nationality,
            sovereignTier: user.sovereignTier,
            lifetimeStaysCount: user.lifetimeStaysCount,
            lifetimeNightsCount,
            lifetimeSpendTotal: user.lifetimeSpendTotal,
            majordomoName: user.primaryMajordomo?.name || null,
            majordomoRole: user.primaryMajordomo?.role || null,
            isInHouse,
            currentSuiteCode: activeStay?.roomUnit?.unitCode || null,
            lastStayDisplay: lastBooking
                ? formatShortDate(lastBooking.checkInDate)
                : null,
        };

        const historyItems: PatronBookingHistoryItem[] = user.bookings.map(
            function (b) {
                return {
                    id: b.id,
                    bookingReference: b.bookingReference,
                    bookingType: b.bookingType,
                    sanctuaryName: b.sanctuary.name,
                    accommodationName: b.accommodationCategory.name,
                    unitCode: b.roomUnit?.unitCode || null,
                    checkInDisplay: formatShortDate(b.checkInDate),
                    checkOutDisplay: formatShortDate(b.checkOutDate),
                    numberOfNights: b.numberOfNights,
                    status: b.status,
                    currency: b.currency,
                    grandTotal: b.grandTotal,
                };
            }
        );

        const profile = user.profile;
        const detail: PatronDossierDetail = {
            id: user.id,
            sovereignKeyNumber: user.sovereignKeyNumber,
            title: user.title,
            fullName,
            email: user.email,
            phoneNumber: user.phoneNumber,
            nationality: user.nationality,
            sovereignTier: user.sovereignTier,
            lifetimeStaysCount: user.lifetimeStaysCount,
            lifetimeSpendTotal: user.lifetimeSpendTotal,
            majordomoName: user.primaryMajordomo?.name || null,
            majordomoRole: user.primaryMajordomo?.role || null,
            isInHouse,
            currentSuiteCode: activeStay?.roomUnit?.unitCode || null,
            verbalConciergePin: profile?.verbalConciergePin || null,
            confidentialityLevel: profile?.confidentialityLevel || null,
            roomAromaBlend: profile?.roomAromaBlend || null,
            aromaIntensityPercent: profile?.aromaIntensityPercent ?? null,
            atomizationProtocolActive: profile?.atomizationProtocolActive ?? true,
            preferredMattress: profile?.preferredMattress || null,
            preferredPillowLeft: profile?.preferredPillowLeft || null,
            preferredPillowRight: profile?.preferredPillowRight || null,
            idealRoomTemperatureCelsius: profile?.idealRoomTemperatureCelsius
                ? Number(profile.idealRoomTemperatureCelsius)
                : null,
            motorizedBlackoutLouverActive:
                profile?.motorizedBlackoutLouverActive ?? true,
            amberDawnSequenceActive: profile?.amberDawnSequenceActive ?? true,
            circadianWakeHour: profile?.circadianWakeHour || null,
            circadianWarmEveningDimHour:
                profile?.circadianWarmEveningDimHour || null,
            turndownHerbalTea: profile?.turndownHerbalTea || null,
            preferredSoakingSalts: profile?.preferredSoakingSalts || null,
            preferredChampagneOrCru: profile?.preferredChampagneOrCru || null,
            arrivalMineralWater: profile?.arrivalMineralWater || null,
            morningBaristaRitual: profile?.morningBaristaRitual || null,
            baristaScheduleHour: profile?.baristaScheduleHour || null,
            dietaryRestrictions: profile?.dietaryRestrictions || [],
            registeredCompanions: parseCompanions(profile?.registeredCompanions),
            bookings: historyItems,
        };

        return {
            user,
            row,
            detail,
        };
    });

    // Compute global KPIs & tier counts
    const imperialCount = allNormalized.filter(function (item) {
        return item.row.sovereignTier === 'IMPERIAL_HONORARY';
    }).length;
    const sovereignCount = allNormalized.filter(function (item) {
        return item.row.sovereignTier === 'SOVEREIGN_KEY';
    }).length;
    const explorerCount = allNormalized.filter(function (item) {
        return item.row.sovereignTier === 'EXPLORER';
    }).length;
    const inHouseCount = allNormalized.filter(function (item) {
        return item.row.isInHouse;
    }).length;

    const totalSpend = allNormalized.reduce(function (sum, item) {
        return sum + item.row.lifetimeSpendTotal;
    }, 0);
    const totalStays = allNormalized.reduce(function (sum, item) {
        return sum + item.row.lifetimeStaysCount;
    }, 0);

    const kpiMetrics: GuestCrmKpiMetrics = {
        totalPatronsCount: allNormalized.length,
        imperialAndSovereignCount: imperialCount + sovereignCount,
        currentlyInHouseCount: inHouseCount,
        lifetimePortfolioSpendEur: totalSpend,
        averageStayValueEur: totalStays > 0 ? totalSpend / totalStays : 0,
    };

    const tierCounts = {
        ALL: allNormalized.length,
        IMPERIAL_HONORARY: imperialCount,
        SOVEREIGN_KEY: sovereignCount,
        EXPLORER: explorerCount,
        IN_HOUSE: inHouseCount,
    };

    // Apply filters
    const filtered = allNormalized.filter(function (item) {
        if (activeTier === 'IN_HOUSE' && !item.row.isInHouse) return false;
        if (
            activeTier !== 'ALL' &&
            activeTier !== 'IN_HOUSE' &&
            item.row.sovereignTier !== activeTier
        ) {
            return false;
        }

        if (activeHostId === 'UNASSIGNED' && item.user.primaryMajordomoStaffId) {
            return false;
        }
        if (
            activeHostId !== 'ALL' &&
            activeHostId !== 'UNASSIGNED' &&
            item.user.primaryMajordomoStaffId !== activeHostId
        ) {
            return false;
        }

        if (activeQuery) {
            const q = activeQuery.toLowerCase();
            const matches =
                item.row.fullName.toLowerCase().includes(q) ||
                item.row.sovereignKeyNumber.toLowerCase().includes(q) ||
                item.row.email.toLowerCase().includes(q) ||
                item.row.nationality.toLowerCase().includes(q);
            if (!matches) return false;
        }

        return true;
    });

    // Apply sorting
    filtered.sort(function (a, b) {
        switch (activeSort) {
            case 'STAYS_DESC':
                return b.row.lifetimeStaysCount - a.row.lifetimeStaysCount;
            case 'NAME_ASC':
                return a.row.fullName.localeCompare(b.row.fullName);
            case 'RECENT_DESC':
                return b.user.createdAt.getTime() - a.user.createdAt.getTime();
            case 'SPEND_DESC':
            default:
                return b.row.lifetimeSpendTotal - a.row.lifetimeSpendTotal;
        }
    });

    const totalFilteredCount = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalFilteredCount / PAGE_SIZE));
    const currentPage = Math.min(requestedPage, totalPages);
    const startIdx = (currentPage - 1) * PAGE_SIZE;
    const paginated = filtered.slice(startIdx, startIdx + PAGE_SIZE);

    const rows = paginated.map(function (item) {
        return item.row;
    });

    const detailsById: Record<string, PatronDossierDetail> = {};
    paginated.forEach(function (item) {
        detailsById[item.row.id] = item.detail;
    });

    const exportRows: GuestCrmExportRow[] = filtered.map(function (item) {
        return {
            sovereignKeyNumber: item.row.sovereignKeyNumber,
            fullName: item.row.fullName,
            email: item.row.email,
            phoneNumber: item.row.phoneNumber || '',
            sovereignTier: item.row.sovereignTier,
            nationality: item.row.nationality,
            lifetimeStaysCount: item.row.lifetimeStaysCount,
            lifetimeSpendTotal: item.row.lifetimeSpendTotal,
            majordomoName: item.row.majordomoName || 'Unassigned',
        };
    });

    const lastSyncedDisplay = new Intl.DateTimeFormat('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
    }).format(new Date());

    return (
        <main className="min-h-screen bg-[#fcf9f4] text-[#1f1e1d] px-4 sm:px-8 py-6 sm:py-8 space-y-6 max-w-[1600px] mx-auto">
            <GuestCrmMastheadAndKpis
                sanctuaryName={sanctuaryName}
                sanctuaryCode={sanctuaryCode}
                lastSyncedDisplay={lastSyncedDisplay}
                metrics={kpiMetrics}
                exportRows={exportRows}
                majordomos={majordomos}
            />

            <GuestCrmFilterBar
                activeQuery={activeQuery}
                activeTier={activeTier}
                activeHostId={activeHostId}
                activeSort={activeSort}
                hostOptions={staffMembers.map(function (s) {
                    return {
                        id: s.id,
                        name: s.name,
                        role: s.role,
                    };
                })}
                tierCounts={tierCounts}
            />

            <GuestCrmInteractiveCoordinator
                rows={rows}
                detailsById={detailsById}
                currentPage={currentPage}
                totalPages={totalPages}
                totalFilteredCount={totalFilteredCount}
                sanctuaryName={sanctuaryName}
                imperialPatronsCount={imperialCount}
                sovereignPatronsCount={sovereignCount}
            />
        </main>
    );
}

