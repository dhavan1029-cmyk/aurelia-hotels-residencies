import React from 'react';
import {
    GuestCrmHeaderActions,
    GuestCrmExportRow,
} from './GuestCrmHeaderActions';
import type { MajordomoStaffOption } from './RegisterPatronDrawer';

export interface GuestCrmKpiMetrics {
    totalPatronsCount: number;
    imperialAndSovereignCount: number;
    currentlyInHouseCount: number;
    lifetimePortfolioSpendEur: number;
    averageStayValueEur: number;
}

export interface GuestCrmMastheadAndKpisProps {
    sanctuaryName: string;
    sanctuaryCode: string;
    lastSyncedDisplay: string;
    metrics: GuestCrmKpiMetrics;
    exportRows: GuestCrmExportRow[];
    majordomos?: MajordomoStaffOption[];
}

function formatEurCompact(amount: number): string {
    return new Intl.NumberFormat('en-IE', {
        style: 'currency',
        currency: 'EUR',
        maximumFractionDigits: 0,
    }).format(amount);
}

export function GuestCrmMastheadAndKpis({
    sanctuaryName,
    sanctuaryCode,
    lastSyncedDisplay,
    metrics,
    exportRows,
    majordomos = [],
}: GuestCrmMastheadAndKpisProps) {
    return (
        <section aria-label="Guest CRM Masthead and KPIs" className="space-y-6">
            {/* Top Utility & Masthead Row */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#e8e4dc] pb-6">
                <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5 text-[10px] font-mono uppercase tracking-[0.18em] text-[#8e763b]">
                        <span>{sanctuaryCode} • {sanctuaryName}</span>
                        <span className="text-[#ded9ce]">|</span>
                        <span>Swiss FADP Level IV</span>
                        <span className="text-[#ded9ce]">|</span>
                        <span className="text-[#78756d]">
                            Synced {lastSyncedDisplay}
                        </span>
                    </div>

                    <h1 className="font-serif text-3xl sm:text-4xl text-[#1f1e1d] tracking-tight">
                        Guest CRM &amp; VIP Patron Directory
                    </h1>

                    <p className="text-xs text-[#55524b] max-w-2xl leading-relaxed">
                        Centralized Sovereign Key dossier registry, sensory calibration
                        architectures, and lifetime folio telemetry across all Aurelia
                        sanctuaries.
                    </p>
                </div>

                <GuestCrmHeaderActions
                    exportRows={exportRows}
                    majordomos={majordomos}
                />
            </div>

            {/* Protocol Advisory Strip */}
            <div className="bg-[#f6f3ee] border border-[#e8e4dc] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#8e763b]" />
                    <span className="text-[10.5px] font-mono uppercase tracking-[0.14em] text-[#1f1e1d]">
                        Discretion Mandate: Verbal Concierge PINs &amp; dietary nuances are
                        restricted to assigned Majordomo staff.
                    </span>
                </div>
                <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                    Encrypted Ledger Active
                </span>
            </div>

            {/* 4-Card KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <article className="bg-white border border-[#e8e4dc] p-5 space-y-2">
                    <span className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#78756d]">
                        Registered Patrons
                    </span>
                    <div className="flex items-baseline justify-between gap-2">
                        <span className="font-serif text-3xl text-[#1f1e1d]">
                            {metrics.totalPatronsCount}
                        </span>
                        <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#8e763b]">
                            Active Dossiers
                        </span>
                    </div>
                </article>

                <article className="bg-white border border-[#e8e4dc] p-5 space-y-2">
                    <span className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#78756d]">
                        Sovereign &amp; Imperial
                    </span>
                    <div className="flex items-baseline justify-between gap-2">
                        <span className="font-serif text-3xl text-[#1f1e1d]">
                            {metrics.imperialAndSovereignCount}
                        </span>
                        <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#8e763b]">
                            Key Holders
                        </span>
                    </div>
                </article>

                <article className="bg-white border border-[#e8e4dc] p-5 space-y-2">
                    <span className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#78756d]">
                        Currently In-House
                    </span>
                    <div className="flex items-baseline justify-between gap-2">
                        <span className="font-serif text-3xl text-[#1f1e1d]">
                            {metrics.currentlyInHouseCount}
                        </span>
                        <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#3f6a4f]">
                            Checked-In
                        </span>
                    </div>
                </article>

                <article className="bg-white border border-[#e8e4dc] p-5 space-y-2">
                    <span className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#78756d]">
                        Lifetime Portfolio Spend
                    </span>
                    <div className="flex items-baseline justify-between gap-2">
                        <span className="font-serif text-3xl text-[#1f1e1d]">
                            {formatEurCompact(metrics.lifetimePortfolioSpendEur)}
                        </span>
                        <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#78756d]">
                            Avg {formatEurCompact(metrics.averageStayValueEur)}
                        </span>
                    </div>
                </article>
            </div>
        </section>
    );
}

export default GuestCrmMastheadAndKpis;
