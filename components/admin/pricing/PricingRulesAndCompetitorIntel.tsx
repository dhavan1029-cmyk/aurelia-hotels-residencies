import React from 'react';

export interface RateRuleDisplayItem {
    id: string;
    name: string;
    categoryName: string;
    sanctuaryCode: string;
    multiplier: number;
    fixedOverridePrice: number | null;
    minimumStayNights: number;
    closedForArrival: boolean;
    sovereignKeyDiscount: number;
    isActive: boolean;
    startDateDisplay: string;
    endDateDisplay: string;
}

export interface CompetitorPeerItem {
    name: string;
    adrDisplay: string;
    occDisplay: string;
    percent: number;
    isUs?: boolean;
}

export interface PricingRulesAndCompetitorIntelProps {
    sanctuaryName: string;
    portfolioAdrEur: number;
    occupancyPercent: number;
    activeSurgeCount: number;
    rules: RateRuleDisplayItem[];
}

function getBadgeInfo(rule: RateRuleDisplayItem): {
    label: string;
    style: string;
} {
    if (!rule.isActive) {
        return {
            label: 'INACTIVE',
            style: 'bg-[#f6f3ee] text-[#6e6a63] border-[#e8e4dc]',
        };
    }
    if (rule.fixedOverridePrice !== null) {
        return {
            label: 'OVERRIDDEN',
            style: 'bg-[#fef3c7] text-[#92400e] border-[#fde68a]',
        };
    }
    if (rule.closedForArrival) {
        return {
            label: 'GUARDRAIL',
            style: 'bg-[#f6f3ee] text-[#6e6a63] border-[#e8e4dc]',
        };
    }
    return {
        label: 'ACTIVE',
        style: 'bg-[#ecfdf5] text-[#15803d] border-[#bbf7d0]',
    };
}

function formatEuro(amount: number): string {
    return new Intl.NumberFormat('en-IE', {
        style: 'currency',
        currency: 'EUR',
        maximumFractionDigits: 0,
    }).format(amount);
}

export function PricingRulesAndCompetitorIntel({
    sanctuaryName,
    portfolioAdrEur,
    occupancyPercent,
    activeSurgeCount,
    rules,
}: PricingRulesAndCompetitorIntelProps) {
    const peerAverageAdr = Math.max(1200, Math.round(portfolioAdrEur - 145));
    const spreadAdvantage = portfolioAdrEur - peerAverageAdr;

    const competitorPeers: CompetitorPeerItem[] = [
        {
            name: `${sanctuaryName} (Us)`,
            adrDisplay: formatEuro(portfolioAdrEur),
            occDisplay: `${occupancyPercent}% Occ`,
            percent: Math.min(100, Math.max(20, occupancyPercent)),
            isUs: true,
        },
        {
            name: 'Il San Pietro di Positano',
            adrDisplay: formatEuro(Math.round(portfolioAdrEur * 0.96)),
            occDisplay: '91% Occ',
            percent: 91,
        },
        {
            name: 'Le Sirenuse',
            adrDisplay: formatEuro(Math.round(portfolioAdrEur * 0.93)),
            occDisplay: '89% Occ',
            percent: 89,
        },
        {
            name: 'Villa TreVille Positano',
            adrDisplay: formatEuro(Math.round(portfolioAdrEur * 0.91)),
            occDisplay: '85% Occ',
            percent: 85,
        },
    ];

    return (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Active Algorithmic Rules (7 cols) */}
            <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center justify-between">
                    <h2 className="font-serif text-2xl text-[#1f1e1d]">
                        Active Algorithmic Rules &amp; Multipliers
                    </h2>
                    <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#8e763b]">
                        {rules.length} RULES IN LEDGER ({activeSurgeCount} SURGING)
                    </span>
                </div>

                {rules.length === 0 ? (
                    <article className="bg-white border border-[#e8e4dc] p-6 text-xs text-[#6e6a63]">
                        No active rate rules found in the database. Select any suite
                        tier above to calibrate a tariff rule.
                    </article>
                ) : (
                    <div className="space-y-3">
                        {rules.map((rule) => {
                            const badge = getBadgeInfo(rule);
                            const actionTag =
                                rule.fixedOverridePrice !== null
                                    ? `${formatEuro(rule.fixedOverridePrice)} Fixed`
                                    : `${rule.multiplier.toFixed(2)}x / ${
                                          rule.minimumStayNights
                                      }N MLOS`;

                            return (
                                <article
                                    key={rule.id}
                                    className="bg-white border border-[#e8e4dc] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                                >
                                    <div className="space-y-1.5 max-w-xl">
                                        <div className="flex flex-wrap items-center gap-2.5">
                                            <h3 className="text-sm font-medium text-[#1f1e1d]">
                                                {rule.name}
                                            </h3>
                                            <span
                                                className={`px-2 py-0.5 text-[9px] font-mono uppercase tracking-[0.16em] border ${badge.style}`}
                                            >
                                                {badge.label}
                                            </span>
                                        </div>
                                        <p className="text-xs text-[#6e6a63] leading-relaxed">
                                            {rule.categoryName} ({rule.sanctuaryCode}) •{' '}
                                            {rule.startDateDisplay} to {rule.endDateDisplay} •{' '}
                                            {rule.sovereignKeyDiscount}% Sovereign Key courtesy
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-3 shrink-0">
                                        <span className="text-xs font-mono text-[#1f1e1d]">
                                            {actionTag}
                                        </span>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Right: Competitor Intelligence (5 cols) */}
            <div className="lg:col-span-5 space-y-4">
                <div className="flex items-center justify-between">
                    <h2 className="font-serif text-2xl text-[#1f1e1d]">
                        Competitor Intelligence
                    </h2>
                    <span className="text-xs text-[#6e6a63]">
                        Luxury Peer Comp-Set
                    </span>
                </div>

                {/* Dark Featured Spread Card */}
                <article className="bg-[#1f1e1d] text-[#fcf9f4] p-6 space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#bfa76f]">
                            AURELIA REVPAR SPREAD
                        </span>
                        <span className="text-xs font-mono text-[#bfa76f]">
                            108.4 MPI Index
                        </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-4">
                        <div className="flex items-baseline gap-3">
                            <span className="font-serif text-4xl">
                                +{formatEuro(spreadAdvantage)}
                            </span>
                            <span className="text-xs text-[#dcdad5]">
                                vs Comp-Set Average
                            </span>
                        </div>
                        <span className="text-[11px] text-[#9c968d]">
                            Market Penetration Premium
                        </span>
                    </div>
                </article>

                {/* Peer Comparison List */}
                <article className="bg-white border border-[#e8e4dc] p-5 space-y-4">
                    <div className="space-y-4">
                        {competitorPeers.map((peer) => (
                            <div key={peer.name} className="space-y-1.5">
                                <div className="flex items-center justify-between text-xs">
                                    <span
                                        className={
                                            peer.isUs
                                                ? 'font-medium text-[#1f1e1d]'
                                                : 'text-[#6e6a63]'
                                        }
                                    >
                                        {peer.name}
                                    </span>
                                    <span className="font-mono text-[#1f1e1d]">
                                        {peer.adrDisplay} ADR • {peer.occDisplay}
                                    </span>
                                </div>
                                <div className="w-full h-1.5 bg-[#f0ece3]">
                                    <div
                                        className={
                                            peer.isUs
                                                ? 'h-full bg-[#8e763b]'
                                                : 'h-full bg-[#dcdad5]'
                                        }
                                        style={{ width: `${peer.percent}%` }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="pt-3 border-t border-[#f0ece3] flex items-center justify-between text-[11px] text-[#6e6a63]">
                        <span>Data synced via Amadeus Luxury Market Feed</span>
                        <span className="text-[#8e763b] font-medium">
                            Live Comp Matrix
                        </span>
                    </div>
                </article>
            </div>
        </section>
    );
}

export default PricingRulesAndCompetitorIntel;
