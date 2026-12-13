import React from 'react';
import {
    PricingHeaderActions,
    PricingExportRow,
} from './PricingHeaderActions';
import { type RateRuleSanctuaryOption } from './NewRateRuleDrawer';

export interface PricingKpiMetrics {
    portfolioAdrEur: number;
    projectedRevParEur: number;
    activeSurgeCount: number;
    totalCategoriesCount: number;
    occupancyPercent: number;
    occupiedUnitsCount: number;
    totalUnitsCount: number;
}

export interface PricingMastheadAndKpisProps {
    sanctuaryName: string;
    sanctuaryCode: string;
    lastSyncedDisplay: string;
    metrics: PricingKpiMetrics;
    exportRows: PricingExportRow[];
    sanctuaries: RateRuleSanctuaryOption[];
    defaultSanctuaryId?: string;
}

function formatCurrencyEur(amount: number): string {
    return new Intl.NumberFormat('en-IE', {
        style: 'currency',
        currency: 'EUR',
        maximumFractionDigits: 0,
    }).format(amount);
}

export function PricingMastheadAndKpis({
    sanctuaryName,
    sanctuaryCode,
    lastSyncedDisplay,
    metrics,
    exportRows,
    sanctuaries,
    defaultSanctuaryId,
}: PricingMastheadAndKpisProps) {
    return (
        <section className="space-y-6">
            {/* Masthead */}
            <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                <div className="space-y-2 max-w-2xl">
                    <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#8e763b]">
                        • REVENUE STRATEGY &amp; ALGORITHMIC YIELD MANAGEMENT •{' '}
                        {sanctuaryName.toUpperCase()} ({sanctuaryCode}) • SYNCED{' '}
                        {lastSyncedDisplay}
                    </p>
                    <h1 className="font-serif text-4xl sm:text-5xl text-[#1f1e1d] leading-[1.08] tracking-tight">
                        Dynamic Yield &amp; Pricing Matrix
                    </h1>
                    <p className="text-sm text-[#6e6a63] leading-relaxed">
                        Real-time room tier pricing engines, dynamic surge multipliers,
                        seasonal length-of-stay controls, and automated RevPAR optimization.
                    </p>
                </div>

                <PricingHeaderActions
                    exportRows={exportRows}
                    sanctuaryCode={sanctuaryCode}
                    sanctuaries={sanctuaries}
                    defaultSanctuaryId={defaultSanctuaryId}
                />
            </header>

            {/* 4-Card KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {/* Card 1: Portfolio ADR */}
                <article className="bg-white border border-[#e8e4dc] p-5 space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#6e6a63]">
                            PORTFOLIO ADR
                        </span>
                        <span className="px-2 py-0.5 bg-[#ecfdf5] text-[#15803d] text-[10px] font-mono">
                            ↑ +12.4%
                        </span>
                    </div>
                    <div className="flex items-baseline gap-1.5">
                        <span className="font-serif text-3xl text-[#1f1e1d]">
                            {formatCurrencyEur(metrics.portfolioAdrEur)}
                        </span>
                        <span className="text-xs text-[#6e6a63]">/ room night</span>
                    </div>
                    <div className="pt-2 border-t border-[#f0ece3] flex items-center justify-between text-[11px] text-[#6e6a63]">
                        <span>{metrics.totalCategoriesCount} Active Tiers</span>
                        <span className="text-[#8e763b] font-medium">
                            Target &gt; €1,750
                        </span>
                    </div>
                </article>

                {/* Card 2: RevPAR Total */}
                <article className="bg-white border border-[#e8e4dc] p-5 space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#6e6a63]">
                            REVPAR TOTAL
                        </span>
                        <span className="px-2 py-0.5 bg-[#ecfdf5] text-[#15803d] text-[10px] font-mono">
                            +18.2% vs peer
                        </span>
                    </div>
                    <div className="flex items-baseline gap-1.5">
                        <span className="font-serif text-3xl text-[#1f1e1d]">
                            {formatCurrencyEur(metrics.projectedRevParEur)}
                        </span>
                        <span className="text-xs text-[#6e6a63]">Net Rev</span>
                    </div>
                    <div className="pt-2 border-t border-[#f0ece3] flex items-center justify-between text-[11px] text-[#6e6a63]">
                        <span>{metrics.occupancyPercent}% Occ. Index</span>
                        <span className="text-[#1f1e1d] font-medium">
                            {metrics.occupiedUnitsCount}/{metrics.totalUnitsCount} suites
                        </span>
                    </div>
                </article>

                {/* Card 3: Dynamic Surge State */}
                <article className="bg-white border border-[#e8e4dc] p-5 space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#6e6a63]">
                            DYNAMIC SURGE STATE
                        </span>
                        <span className="w-2 h-2 rounded-full bg-[#8e763b]" />
                    </div>
                    <div className="flex items-baseline gap-1.5">
                        <span className="font-serif text-3xl text-[#1f1e1d]">
                            {metrics.activeSurgeCount > 0 ? '1.28x Surge' : '1.00x Base'}
                        </span>
                    </div>
                    <div className="pt-2 border-t border-[#f0ece3] flex items-center justify-between text-[11px] text-[#6e6a63]">
                        <span>{metrics.activeSurgeCount} tiers surging</span>
                        <span className="px-2 py-0.5 bg-[#f5ebd6] text-[#8e763b] text-[10px] font-mono">
                            14-Day Window
                        </span>
                    </div>
                </article>

                {/* Card 4: Yield Automation */}
                <article className="bg-white border border-[#e8e4dc] p-5 space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#6e6a63]">
                            YIELD AUTOMATION
                        </span>
                        <span className="px-2 py-0.5 bg-[#f6f3ee] border border-[#e8e4dc] text-[#1f1e1d] text-[10px] font-mono">
                            Guardrails On
                        </span>
                    </div>
                    <div className="flex items-baseline gap-1.5">
                        <span className="font-serif text-3xl text-[#1f1e1d]">
                            Autonomous
                        </span>
                    </div>
                    <div className="pt-2 border-t border-[#f0ece3] flex items-center justify-between text-[11px] text-[#6e6a63]">
                        <span>Active Limits</span>
                        <span className="text-[#1f1e1d] font-medium">
                            Floor €1,100 / Cap €6,500
                        </span>
                    </div>
                </article>
            </div>
        </section>
    );
}

export default PricingMastheadAndKpis;

