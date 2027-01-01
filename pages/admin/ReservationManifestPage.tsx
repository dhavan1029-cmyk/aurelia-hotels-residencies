import React from 'react';
import {
    ManifestUtilityHeader,
    type ManifestUtilityHeaderProps,
} from '@/components/admin/dashboard/ManifestUtilityHeader';
import {
    ManifestMastheadAndKpis,
    type ManifestKpiMetrics,
} from '@/components/admin/dashboard/ManifestMastheadAndKpis';
import {
    ManifestFilterBar,
    type ManifestStatusFilter,
    type SuiteCategoryOption,
} from '@/components/admin/dashboard/ManifestFilterBar';
import { ManifestInteractiveCoordinator } from '@/components/admin/dashboard/ManifestInteractiveCoordinator';
import { OperationalDispatchStrip } from '@/components/admin/dashboard/OperationalDispatchStrip';
import type { ManifestBookingRow } from '@/components/admin/dashboard/ManifestTable';
import type { GuestFolioDrawerData } from '@/components/admin/dashboard/GuestFolioDrawer';
import type { ManualReservationSanctuaryOption } from '@/components/admin/dashboard/NewManualReservationDrawer';
import type { SanctuaryFilterOption } from '@/components/admin/pricing/PricingFilterBar';

export interface ReservationsManifestPageProps {
    header: ManifestUtilityHeaderProps;
    drawerSanctuaries: ManualReservationSanctuaryOption[];
    defaultSanctuaryId?: string;
    sanctuaryLabel: string;
    metrics: ManifestKpiMetrics;
    suiteCategories: SuiteCategoryOption[];
    sanctuaries?: SanctuaryFilterOption[];
    initialSanctuary?: string;
    initialSearch: string;
    initialStatus: ManifestStatusFilter;
    initialCategory: string;
    initialDateWindow: string;
    statusCounts: {
        all: number;
        arrivingToday: number;
        inHouse: number;
        confirmed: number;
        checkedOut: number;
    };
    rows: ManifestBookingRow[];
    drawerDataById: Record<string, GuestFolioDrawerData>;
    totalCount: number;
    currentPage: number;
    totalPages: number;
}

export function ReservationsManifestPage({
    header,
    drawerSanctuaries,
    defaultSanctuaryId,
    sanctuaryLabel,
    metrics,
    suiteCategories,
    sanctuaries,
    initialSanctuary = '',
    initialSearch,
    initialStatus,
    initialCategory,
    initialDateWindow,
    statusCounts,
    rows,
    drawerDataById,
    totalCount,
    currentPage,
    totalPages,
}: ReservationsManifestPageProps) {
    return (
        <main className="min-h-screen bg-[#f6f3ee] text-[#1f1e1d]">
            <ManifestUtilityHeader {...header} />

            <div className="max-w-360 mx-auto px-4 sm:px-8 py-8 space-y-6">
                <ManifestMastheadAndKpis
                    sanctuaries={drawerSanctuaries}
                    defaultSanctuaryId={defaultSanctuaryId}
                    metrics={metrics}
                    sanctuaryLabel={sanctuaryLabel}
                />

                <ManifestFilterBar
                    suiteCategories={suiteCategories}
                    sanctuaries={sanctuaries}
                    initialSanctuary={initialSanctuary}
                    initialSearch={initialSearch}
                    initialStatus={initialStatus}
                    initialCategory={initialCategory}
                    initialDateWindow={initialDateWindow}
                    statusCounts={statusCounts}
                />

                <ManifestInteractiveCoordinator
                    rows={rows}
                    drawerDataById={drawerDataById}
                    totalCount={totalCount}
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

export default ReservationsManifestPage;