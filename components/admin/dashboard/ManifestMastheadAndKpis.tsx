import React from 'react';
import {
    NewReservationDrawerTrigger,
} from './NewReservationDrawerTrigger';
import type {
    ManualReservationSanctuaryOption,
    ManualReservationPatronOption,
} from './NewManualReservationDrawer';

export interface ManifestKpiMetrics {
    totalBookings: number;
    arrivingToday: number;
    inHouse: number;
    departingToday: number;
    projectedRevenueDisplay: string;
    occupancyCapacityNote?: string;
    arrivalTransferNote?: string;
    inHouseBreakdownNote?: string;
    departureNote?: string;
    revenueDeltaNote?: string;
}

export interface ManifestMastheadAndKpisProps {
    metrics: ManifestKpiMetrics;
    sanctuaryLabel?: string;
    exportCsvHref?: string;
    sanctuaries: ManualReservationSanctuaryOption[];
    patrons?: ManualReservationPatronOption[];
    defaultSanctuaryId?: string;
}

export function ManifestMastheadAndKpis({
    metrics,
    sanctuaryLabel = 'Positano, Italy (POS-01)',
    exportCsvHref = '/api/dashboard/manifest/export',
    sanctuaries,
    patrons = [],
    defaultSanctuaryId,
}: ManifestMastheadAndKpisProps) {
    return (
        <section aria-labelledby="manifest-heading" className="space-y-6">
            {/* Masthead Row */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="space-y-1.5">
                    <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#8e763b]">
                        SOVEREIGN ALLOCATIONS &bull; LIVE FOLIO LEDGER
                    </p>
                    <h1
                        id="manifest-heading"
                        className="font-serif text-3xl sm:text-5xl font-normal tracking-tight text-[#1f1e1d]"
                    >
                        Reservations Manifest
                    </h1>
                    <p className="text-sm font-sans text-[#55524b]">
                        Live guest ledger, sovereign allocations &amp; arrival coordination for{' '}
                        <span className="text-[#1f1e1d] font-medium">{sanctuaryLabel}</span>.
                    </p>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <a
                        href={exportCsvHref}
                        className="px-4 py-2.5 border border-[#ded9ce] bg-[#fcf9f4] text-[10.5px] font-mono uppercase tracking-[0.16em] text-[#1f1e1d] hover:border-[#1f1e1d] transition-colors"
                    >
                        Export CSV
                    </a>
                    <NewReservationDrawerTrigger
                        sanctuaries={sanctuaries}
                        patrons={patrons}
                        defaultSanctuaryId={defaultSanctuaryId}
                    />
                </div>
            </div>

            {/* 5-Card KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {/* 1. Total Bookings */}
                <article className="bg-[#fcf9f4] border border-[#e8e4dc] p-5 space-y-3">
                    <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#78756d]">
                        TOTAL BOOKINGS
                    </p>
                    <div className="flex items-baseline justify-between gap-2">
                        <span className="font-serif text-3xl text-[#1f1e1d]">
                            {metrics.totalBookings}
                        </span>
                        <span className="text-[11px] font-sans text-[#55524b]">
                            {metrics.occupancyCapacityNote || 'Active ledger'}
                        </span>
                    </div>
                </article>

                {/* 2. Arriving Today */}
                <article className="bg-[#fcf9f4] border border-[#e8e4dc] p-5 space-y-3">
                    <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#78756d]">
                        ARRIVING TODAY
                    </p>
                    <div className="flex items-baseline justify-between gap-2">
                        <span className="font-serif text-3xl text-[#1f1e1d]">
                            {metrics.arrivingToday}
                        </span>
                        <span className="text-[11px] font-sans text-[#55524b]">
                            {metrics.arrivalTransferNote || 'Pier M2 & Helipad'}
                        </span>
                    </div>
                </article>

                {/* 3. In-House (CHECKED_IN) */}
                <article className="bg-[#fcf9f4] border border-[#e8e4dc] p-5 space-y-3">
                    <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#78756d]">
                        IN-HOUSE (CHECKED_IN)
                    </p>
                    <div className="flex items-baseline justify-between gap-2">
                        <span className="font-serif text-3xl text-[#1f1e1d]">
                            {metrics.inHouse}
                        </span>
                        <span className="text-[11px] font-sans text-[#55524b]">
                            {metrics.inHouseBreakdownNote || 'Occupied suites'}
                        </span>
                    </div>
                </article>

                {/* 4. Departing Today */}
                <article className="bg-[#fcf9f4] border border-[#e8e4dc] p-5 space-y-3">
                    <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#78756d]">
                        DEPARTING TODAY
                    </p>
                    <div className="flex items-baseline justify-between gap-2">
                        <span className="font-serif text-3xl text-[#1f1e1d]">
                            {metrics.departingToday}
                        </span>
                        <span className="text-[11px] font-sans text-[#55524b]">
                            {metrics.departureNote || 'Scheduled check-outs'}
                        </span>
                    </div>
                </article>

                {/* 5. Projected Revenue */}
                <article className="bg-[#fcf9f4] border border-[#e8e4dc] p-5 space-y-3">
                    <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#78756d]">
                        PROJECTED REVENUE
                    </p>
                    <div className="flex items-baseline justify-between gap-2">
                        <span className="font-serif text-3xl text-[#1f1e1d]">
                            {metrics.projectedRevenueDisplay}
                        </span>
                        {metrics.revenueDeltaNote && (
                            <span className="text-[11px] font-mono text-[#2f6f4e]">
                                {metrics.revenueDeltaNote}
                            </span>
                        )}
                    </div>
                </article>
            </div>
        </section>
    );
}

export default ManifestMastheadAndKpis;




