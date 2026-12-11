import React from 'react';
import { prisma } from '@/lib/config/prisma';
import {
    HousekeepingMastheadAndKpis,
    HousekeepingKpiMetrics,
} from '@/components/admin/housekeeping/HousekeepingMastheadAndKpis';
import {
    HousekeepingFilterBar,
    HousekeepingMode,
    FloorTierOption,
    StaffFilterOption,
} from '@/components/admin/housekeeping/HousekeepingFilterBar';
import {
    HousekeepingSuiteCardData,
    MatrixColumnKey,
} from '@/components/admin/housekeeping/HousekeepingSuiteCard';
import { HousekeepingMatrixCoordinator } from '@/components/admin/housekeeping/HousekeepingMatrixCoordinator';
import { HousekeepingPhilosophyStrip } from '@/components/admin/housekeeping/HousekeepingPhilosophyStrip';


interface HousekeepingPageProps {
    searchParams: Promise<{
        sanctuary?: string;
        floor?: string;
        staff?: string;
        mode?: string;
    }>;
}

function resolveColumnKey(
    status: string,
    maintenanceFlag: boolean
): MatrixColumnKey {
    if (maintenanceFlag || status === 'OUT_OF_ORDER') {
        return 'SPECIAL_PROTOCOLS';
    }
    if (status === 'CLEAN_INSPECTED') {
        return 'INSPECTED_READY';
    }
    if (status === 'CLEANING_IN_PROGRESS') {
        return 'CLEANING_IN_PROGRESS';
    }
    return 'AWAITING_DEPARTURE';
}

function resolveProgressPercent(status: string, maintenanceFlag: boolean): number {
    if (maintenanceFlag || status === 'OUT_OF_ORDER') return 0;
    if (status === 'CLEAN_INSPECTED') return 100;
    if (status === 'CLEANING_IN_PROGRESS') return 60;
    return 15;
}

function formatTimeShort(date: Date | null | undefined): string | null {
    if (!date) return null;
    return new Intl.DateTimeFormat('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
    }).format(date);
}

export default async function HousekeepingPage({
    searchParams,
}: HousekeepingPageProps) {
    const resolvedParams = await searchParams;
    const activeFloor = resolvedParams.floor || 'ALL';
    const activeStaffId = resolvedParams.staff || 'ALL';
    const activeMode: HousekeepingMode =
        resolvedParams.mode === 'turndown' ? 'turndown' : 'turnaround';

    // 1. Resolve Active Sanctuary
    const sanctuary = await prisma.sanctuary.findFirst({
        where: resolvedParams.sanctuary
            ? { slug: resolvedParams.sanctuary || 'positano' }
            : undefined,
        orderBy: { createdAt: 'asc' },
    });

    if (!sanctuary) {
        return (
            <main className="p-8">
                <div className="bg-[#fcf9f4] border border-[#e8e4dc] p-8 text-center">
                    <h1 className="font-serif text-2xl text-[#1f1e1d]">
                        No Sanctuary Found
                    </h1>
                    <p className="text-xs text-[#55524b] mt-2">
                        Please seed a sanctuary record to view the housekeeping matrix.
                    </p>
                </div>
            </main>
        );
    }

    const now = new Date();
    const startOfToday = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        0,
        0,
        0
    );
    const endOfToday = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        23,
        59,
        59
    );

    // 2. Fetch RoomUnits & StaffMembers in parallel
    const [roomUnits, staffMembers] = await Promise.all([
        prisma.roomUnit.findMany({
            where: { sanctuaryId: sanctuary.id },
            include: {
                accommodationCategory: {
                    select: {
                        name: true,
                        category: true,
                    },
                },
                assignedStaff: {
                    select: {
                        id: true,
                        name: true,
                        role: true,
                    },
                },
                bookings: {
                    where: {
                        status: {
                            in: ['CONFIRMED', 'CHECKED_IN'],
                        },
                        OR: [
                            {
                                checkOutDate: {
                                    gte: startOfToday,
                                    lte: endOfToday,
                                },
                            },
                            {
                                checkInDate: {
                                    gte: startOfToday,
                                    lte: endOfToday,
                                },
                            },
                        ],
                    },
                    include: {
                        user: {
                            select: {
                                sovereignTier: true,
                            },
                        },
                    },
                    orderBy: { checkInDate: 'asc' },
                },
            },
            orderBy: [{ floorLevel: 'asc' }, { unitCode: 'asc' }],
        }),
        prisma.staffMember.findMany({
            where: {
                sanctuaryId: sanctuary.id,
                isActive: true,
            },
            select: {
                id: true,
                name: true,
                role: true,
            },
            orderBy: { name: 'asc' },
        }),
    ]);



    // 3. Map RoomUnits to HousekeepingSuiteCardData
    const allMappedSuites: HousekeepingSuiteCardData[] = roomUnits.map(
        function (unit) {
            const departingBooking = unit.bookings.find(function (b) {
                return (
                    b.checkOutDate >= startOfToday && b.checkOutDate <= endOfToday
                );
            });

            const arrivingBooking = unit.bookings.find(function (b) {
                return b.checkInDate >= startOfToday && b.checkInDate <= endOfToday;
            });

            let priorityLabel: HousekeepingSuiteCardData['priorityLabel'] =
                'STANDARD';
            if (unit.maintenanceFlag || unit.status === 'OUT_OF_ORDER') {
                priorityLabel = 'MAINTENANCE';
            } else if (departingBooking && arrivingBooking) {
                priorityLabel = 'RUSH_ARRIVAL';
            } else if (
                arrivingBooking?.user?.sovereignTier === 'SOVEREIGN_KEY' ||
                arrivingBooking?.user?.sovereignTier === 'IMPERIAL_HONORARY'
            ) {
                priorityLabel = 'VIP_ARRIVAL';
            }

            return {
                id: unit.id,
                unitCode: unit.unitCode,
                floorLevel: unit.floorLevel,
                wing: unit.wing,
                accommodationName: unit.accommodationCategory.name,
                accommodationCategory: unit.accommodationCategory.category,
                status: unit.status,
                columnKey: resolveColumnKey(unit.status, unit.maintenanceFlag),
                isOccupied: unit.isOccupied,
                maintenanceFlag: unit.maintenanceFlag,
                maintenanceReason: unit.maintenanceReason,
                lastInspectedDisplay: formatTimeShort(unit.lastInspectedAt),
                assignedStaffId: unit.assignedStaff?.id || null,
                assignedStaffName: unit.assignedStaff?.name || null,
                assignedStaffRole: unit.assignedStaff?.role || null,
                progressPercent: resolveProgressPercent(
                    unit.status,
                    unit.maintenanceFlag
                ),
                priorityLabel,
                departingGuestName: departingBooking
                    ? `${departingBooking.guestFirstName || ''} ${departingBooking.guestLastName || ''}`.trim()
                    : null,
                departingTimeDisplay: departingBooking ? '11:00' : null,
                arrivingGuestName: arrivingBooking
                    ? `${arrivingBooking.guestFirstName || ''} ${arrivingBooking.guestLastName || ''}`.trim()
                    : null,
                arrivingTimeDisplay: arrivingBooking ? '15:00' : null,
                targetTemperatureCelsius:
                    arrivingBooking?.targetTemperatureCelsius ?? null,
            };
        }
    );

    // 4. Compute KPI Metrics across all suites in the sanctuary
    const totalRoomsCount = allMappedSuites.length;
    const readyForCheckInCount = allMappedSuites.filter(function (s) {
        return s.columnKey === 'INSPECTED_READY';
    }).length;
    const activeCleansCount = allMappedSuites.filter(function (s) {
        return s.columnKey === 'CLEANING_IN_PROGRESS';
    }).length;
    const awaitingTurnaroundCount = allMappedSuites.filter(function (s) {
        return s.columnKey === 'AWAITING_DEPARTURE';
    }).length;
    const specialProtocolsCount = allMappedSuites.filter(function (s) {
        return s.columnKey === 'SPECIAL_PROTOCOLS';
    }).length;

    const kpiMetrics: HousekeepingKpiMetrics = {
        readyForCheckInCount,
        activeCleansCount,
        awaitingTurnaroundCount,
        specialProtocolsCount,
        totalRoomsCount,
        efficiencyPercent:
            totalRoomsCount > 0
                ? (readyForCheckInCount / totalRoomsCount) * 100
                : 0,
    };

    // 5. Build Floor Tier Options
    const floorCountMap = new Map<string, number>();
    allMappedSuites.forEach(function (s) {
        floorCountMap.set(s.floorLevel, (floorCountMap.get(s.floorLevel) || 0) + 1);
    });

    const floorOptions: FloorTierOption[] = Array.from(
        floorCountMap.entries()
    ).map(function ([floor, count]) {
        return {
            value: floor,
            label: floor,
            count,
        };
    });

    const staffOptions: StaffFilterOption[] = staffMembers.map(function (st) {
        return {
            id: st.id,
            name: st.name,
            role: st.role,
        };
    });

    // 6. Apply URL Filters
    const filteredSuites = allMappedSuites.filter(function (suite) {
        if (activeFloor !== 'ALL' && suite.floorLevel !== activeFloor) {
            return false;
        }
        if (activeStaffId === 'UNASSIGNED' && suite.assignedStaffId !== null) {
            return false;
        }
        if (
            activeStaffId !== 'ALL' &&
            activeStaffId !== 'UNASSIGNED' &&
            suite.assignedStaffId !== activeStaffId
        ) {
            return false;
        }
        return true;
    });

    const lastSyncedDisplay = new Intl.DateTimeFormat('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    }).format(now);

    return (
        <main className="p-6 lg:p-8 space-y-6 max-w-[1600px] mx-auto w-full">
            <HousekeepingMastheadAndKpis
                sanctuaryName={sanctuary.name}
                sanctuaryCode={sanctuary.code}
                lastSyncedDisplay={lastSyncedDisplay}
                metrics={kpiMetrics}
            />

            <HousekeepingFilterBar
                floorOptions={floorOptions}
                staffOptions={staffOptions}
                activeFloor={activeFloor}
                activeStaffId={activeStaffId}
                activeMode={activeMode}
            />

            <HousekeepingMatrixCoordinator
                suites={allMappedSuites}
                staffOptions={staffOptions}
            />

            <HousekeepingPhilosophyStrip sanctuaryName={sanctuary.name} />
        </main>
    );
}