import React from 'react';
import {
    HousekeepingMastheadAndKpis,
    HousekeepingKpiMetrics,
} from '@/components/admin/housekeeping/HousekeepingMastheadAndKpis';
import {
    HousekeepingFilterBar,
    HousekeepingMode,
    FloorTierOption,
    StaffFilterOption,
    SanctuaryFilterOption,
} from '@/components/admin/housekeeping/HousekeepingFilterBar';
import { HousekeepingSuiteCardData } from '@/components/admin/housekeeping/HousekeepingSuiteCard';
import { HousekeepingMatrixCoordinator } from '@/components/admin/housekeeping/HousekeepingMatrixCoordinator';
import { HousekeepingPhilosophyStrip } from '@/components/admin/housekeeping/HousekeepingPhilosophyStrip';

export interface HousekeepingPageProps {
    sanctuaryName: string;
    sanctuaryCode: string;
    lastSyncedDisplay: string;
    kpiMetrics: HousekeepingKpiMetrics;
    sanctuaryOptions: SanctuaryFilterOption[];
    activeSanctuarySlug: string;
    floorOptions: FloorTierOption[];
    staffOptions: StaffFilterOption[];
    activeFloor: string;
    activeStaffId: string;
    activeMode: HousekeepingMode;
    suites: HousekeepingSuiteCardData[];
    canAssignStaff: boolean;
}

export function HousekeepingPage({
    sanctuaryName,
    sanctuaryCode,
    lastSyncedDisplay,
    kpiMetrics,
    sanctuaryOptions,
    activeSanctuarySlug,
    floorOptions,
    staffOptions,
    activeFloor,
    activeStaffId,
    activeMode,
    suites,
    canAssignStaff,
}: HousekeepingPageProps) {
    return (
        <main className="p-6 lg:p-8 space-y-6 max-w-[1600px] mx-auto w-full">
            <HousekeepingMastheadAndKpis
                sanctuaryName={sanctuaryName}
                sanctuaryCode={sanctuaryCode}
                lastSyncedDisplay={lastSyncedDisplay}
                metrics={kpiMetrics}
            />

            <HousekeepingFilterBar
                sanctuaryOptions={sanctuaryOptions}
                activeSanctuarySlug={activeSanctuarySlug}
                floorOptions={floorOptions}
                staffOptions={staffOptions}
                activeFloor={activeFloor}
                activeStaffId={activeStaffId}
                activeMode={activeMode}
            />

            <HousekeepingMatrixCoordinator
                suites={suites}
                staffOptions={staffOptions}
                activeMode={activeMode}
                canAssignStaff={canAssignStaff}
            />

            <HousekeepingPhilosophyStrip sanctuaryName={sanctuaryName} />
        </main>
    );
}

export default HousekeepingPage;