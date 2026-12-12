'use client';

import React from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';

export type SeasonFilterMode = 'ALL' | 'PEAK_SUMMER' | 'SHOULDER' | 'FESTIVE';
export type SurgeFilterMode = 'ALL' | 'SURGE_ACTIVE' | 'BASE_RATE';
export type HorizonWindowMode = '14D' | '30D' | 'Q4' | 'YEAR';

export interface SanctuaryFilterOption {
    id: string;
    slug: string;
    name: string;
    code: string;
}

export interface PricingFilterBarProps {
    sanctuaries: SanctuaryFilterOption[];
    activeSanctuarySlug: string;
    activeSeason: SeasonFilterMode;
    activeHorizon?: HorizonWindowMode;
    totalMatchingCount: number;
    dateRangeLabel?: string;
}

const SEASON_PILLS: { id: SeasonFilterMode; label: string }[] = [
    { id: 'ALL', label: 'All Sanctuary Tiers' },
    { id: 'PEAK_SUMMER', label: 'Peak Summer' },
    { id: 'FESTIVE', label: 'Festive & Regatta' },
    { id: 'SHOULDER', label: 'Shoulder Season' },
];

const HORIZON_TABS: { id: HorizonWindowMode; label: string }[] = [
    { id: '14D', label: 'Next 14 Days' },
    { id: '30D', label: '30 Days' },
    { id: 'Q4', label: 'Q4' },
    { id: 'YEAR', label: 'Full Year' },
];

export function PricingFilterBar({
    sanctuaries,
    activeSanctuarySlug,
    activeSeason,
    activeHorizon = '14D',
    totalMatchingCount,
    dateRangeLabel = '14-Day Live Window',
}: PricingFilterBarProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    function pushQueryParams(updates: Record<string, string | null>) {
        const params = new URLSearchParams(searchParams.toString());

        Object.entries(updates).forEach(([key, value]) => {
            if (!value || value === 'ALL') {
                params.delete(key);
            } else {
                params.set(key, value);
            }
        });

        const queryString = params.toString();
        router.push(queryString ? `${pathname}?${queryString}` : pathname);
    }

    return (
        <section className="bg-white border border-[#e8e4dc] px-4 py-3 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            {/* Left: Tier / Season Filter Pills */}
            <div className="flex flex-wrap items-center gap-2">
                {SEASON_PILLS.map((pill) => {
                    const isActive = activeSeason === pill.id;
                    return (
                        <button
                            key={pill.id}
                            type="button"
                            onClick={() => pushQueryParams({ season: pill.id })}
                            className={`px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                                isActive
                                    ? 'bg-[#1f1e1d] text-[#fcf9f4]'
                                    : 'bg-[#fcf9f4] text-[#6e6a63] hover:text-[#1f1e1d]'
                            }`}
                        >
                            {pill.label}
                            {pill.id === 'ALL' ? ` (${totalMatchingCount})` : ''}
                        </button>
                    );
                })}
            </div>

            {/* Right: Sanctuary Selector, Horizon Switcher & Date Range */}
            <div className="flex flex-wrap items-center gap-2.5">
                <select
                    aria-label="Filter by sanctuary"
                    value={activeSanctuarySlug || 'ALL'}
                    onChange={(e) =>
                        pushQueryParams({
                            sanctuary:
                                e.target.value === 'ALL' ? null : e.target.value,
                        })
                    }
                    className="px-3 py-1.5 bg-[#fcf9f4] border border-[#e8e4dc] text-xs text-[#1f1e1d] focus:outline-none focus:border-[#8e763b] cursor-pointer"
                >
                    <option value="ALL">All Sanctuaries</option>
                    {sanctuaries.map((sanctuary) => (
                        <option key={sanctuary.id} value={sanctuary.slug}>
                            {sanctuary.name} ({sanctuary.code})
                        </option>
                    ))}
                </select>

                <div className="flex items-center bg-[#f6f3ee] p-1 border border-[#e8e4dc]">
                    {HORIZON_TABS.map((tab) => {
                        const isActive = activeHorizon === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() =>
                                    pushQueryParams({ horizon: tab.id })
                                }
                                className={`px-3 py-1 text-xs transition-colors cursor-pointer ${
                                    isActive
                                        ? 'bg-white text-[#1f1e1d] font-medium shadow-xs'
                                        : 'text-[#6e6a63] hover:text-[#1f1e1d]'
                                }`}
                            >
                                {tab.label}
                            </button>
                        );
                    })}
                </div>

                <span className="px-3 py-1.5 bg-[#fcf9f4] border border-[#e8e4dc] text-xs font-mono text-[#1f1e1d]">
                    {dateRangeLabel}
                </span>
            </div>
        </section>
    );
}

export default PricingFilterBar;
