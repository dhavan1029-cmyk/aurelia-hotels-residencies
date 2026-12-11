import React from 'react';
import { HousekeepingHeaderActions } from './HousekeepingHeaderActions';

export interface HousekeepingKpiMetrics {
    readyForCheckInCount: number;
    activeCleansCount: number;
    awaitingTurnaroundCount: number;
    specialProtocolsCount: number;
    totalRoomsCount: number;
    efficiencyPercent: number;
}

export interface HousekeepingMastheadAndKpisProps {
    sanctuaryName: string;
    sanctuaryCode: string;
    lastSyncedDisplay: string;
    metrics: HousekeepingKpiMetrics;
}

export function HousekeepingMastheadAndKpis({
    sanctuaryName,
    sanctuaryCode,
    lastSyncedDisplay,
    metrics,
}: HousekeepingMastheadAndKpisProps) {
    const clampedEfficiency = Math.max(
        0,
        Math.min(100, Math.round(metrics.efficiencyPercent))
    );

    return (
        <section className="space-y-6">
            {/* Top Masthead */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-[#e8e4dc]">
                <div className="space-y-2">
                    <div className="flex items-center gap-2.5 text-[10px] font-mono uppercase tracking-[0.18em] text-[#8e763b]">
                        <span>{sanctuaryCode}</span>
                        <span className="text-[#ded9ce]">/</span>
                        <span>Operations &amp; PMS</span>
                        <span className="text-[#ded9ce]">/</span>
                        <span>Housekeeping Matrix</span>
                    </div>

                    <h1 className="font-serif text-3xl sm:text-4xl text-[#1f1e1d] tracking-tight">
                        Sanctuary Housekeeping &amp; Turnaround
                    </h1>

                    <p className="text-xs text-[#55524b] max-w-2xl leading-relaxed">
                        Real-time suite readiness, white-glove turnaround orchestration, and
                        engineering protocol tracking for{' '}
                        <span className="font-medium text-[#1f1e1d]">
                            {sanctuaryName}
                        </span>
                        . Last telemetry sync: {lastSyncedDisplay}.
                    </p>
                </div>

                <HousekeepingHeaderActions sanctuaryName={sanctuaryName} />
            </div>

            {/* 5-Card KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {/* 1. Ready for Check-In */}
                <article className="bg-[#fcf9f4] border border-[#e8e4dc] p-5 flex flex-col justify-between space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                            Ready for Check-In
                        </span>
                        <span className="w-2 h-2 rounded-full bg-[#3f6a4f]" />
                    </div>
                    <div className="flex items-baseline justify-between">
                        <span className="font-serif text-3xl text-[#1f1e1d]">
                            {metrics.readyForCheckInCount}
                        </span>
                        <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#3f6a4f]">
                            Inspected
                        </span>
                    </div>
                </article>

                {/* 2. Active Cleans */}
                <article className="bg-[#fcf9f4] border border-[#e8e4dc] p-5 flex flex-col justify-between space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                            Active Cleans
                        </span>
                        <span className="w-2 h-2 rounded-full bg-[#8e763b]" />
                    </div>
                    <div className="flex items-baseline justify-between">
                        <span className="font-serif text-3xl text-[#1f1e1d]">
                            {metrics.activeCleansCount}
                        </span>
                        <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#8e763b]">
                            In Progress
                        </span>
                    </div>
                </article>

                {/* 3. Awaiting Turnaround */}
                <article className="bg-[#fcf9f4] border border-[#e8e4dc] p-5 flex flex-col justify-between space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                            Awaiting Turnaround
                        </span>
                        <span className="w-2 h-2 rounded-full bg-[#b4653f]" />
                    </div>
                    <div className="flex items-baseline justify-between">
                        <span className="font-serif text-3xl text-[#1f1e1d]">
                            {metrics.awaitingTurnaroundCount}
                        </span>
                        <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#b4653f]">
                            Pending
                        </span>
                    </div>
                </article>

                {/* 4. Special Protocols */}
                <article className="bg-[#fcf9f4] border border-[#e8e4dc] p-5 flex flex-col justify-between space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                            Special Protocols
                        </span>
                        <span className="w-2 h-2 rounded-full bg-[#9e3f3f]" />
                    </div>
                    <div className="flex items-baseline justify-between">
                        <span className="font-serif text-3xl text-[#1f1e1d]">
                            {metrics.specialProtocolsCount}
                        </span>
                        <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#9e3f3f]">
                            Flagged
                        </span>
                    </div>
                </article>

                {/* 5. Dark Efficiency Index Card */}
                <article className="bg-[#1f1e1d] border border-[#1f1e1d] p-5 text-[#fcf9f4] flex flex-col justify-between space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#bfa76f]">
                            Efficiency Index
                        </span>
                        <span className="text-[10px] font-mono text-[#a8a298]">
                            {metrics.totalRoomsCount} Suites
                        </span>
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-baseline justify-between">
                            <span className="font-serif text-3xl text-[#fcf9f4]">
                                {clampedEfficiency}%
                            </span>
                            <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#bfa76f]">
                                Readiness
                            </span>
                        </div>

                        <div className="w-full h-1.5 bg-[#33312f] overflow-hidden">
                            <div
                                className="h-full bg-[#bfa76f] transition-all duration-300"
                                style={{ width: `${clampedEfficiency}%` }}
                            />
                        </div>
                    </div>
                </article>
            </div>
        </section>
    );
}

export default HousekeepingMastheadAndKpis;
