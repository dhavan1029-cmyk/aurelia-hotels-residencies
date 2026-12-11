'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';

export type PatronTierFilter =
    | 'ALL'
    | 'IMPERIAL_HONORARY'
    | 'SOVEREIGN_KEY'
    | 'EXPLORER'
    | 'IN_HOUSE';

export type PatronSortOption =
    | 'SPEND_DESC'
    | 'STAYS_DESC'
    | 'NAME_ASC'
    | 'RECENT_DESC';

export interface MajordomoHostOption {
    id: string;
    name: string;
    role: string;
}

export interface GuestCrmFilterBarProps {
    activeQuery: string;
    activeTier: PatronTierFilter;
    activeHostId: string;
    activeSort: PatronSortOption;
    hostOptions: MajordomoHostOption[];
    tierCounts: {
        ALL: number;
        IMPERIAL_HONORARY: number;
        SOVEREIGN_KEY: number;
        EXPLORER: number;
        IN_HOUSE: number;
    };
}

interface TierTabConfig {
    key: PatronTierFilter;
    label: string;
}

const TIER_TABS: TierTabConfig[] = [
    { key: 'ALL', label: 'All Patrons' },
    { key: 'IMPERIAL_HONORARY', label: 'Imperial Honorary' },
    { key: 'SOVEREIGN_KEY', label: 'Sovereign Key' },
    { key: 'EXPLORER', label: 'Explorer' },
    { key: 'IN_HOUSE', label: 'Currently In-House' },
];

export function GuestCrmFilterBar({
    activeQuery,
    activeTier,
    activeHostId,
    activeSort,
    hostOptions,
    tierCounts,
}: GuestCrmFilterBarProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const [searchInput, setSearchInput] = useState<string>(activeQuery);

    useEffect(() => {
        setSearchInput(activeQuery);
    }, [activeQuery]);

    function updateUrlParams(updates: Record<string, string | null>) {
        const params = new URLSearchParams(searchParams.toString());

        Object.entries(updates).forEach(function ([key, value]) {
            if (!value || value === 'ALL' || (key === 'sort' && value === 'SPEND_DESC')) {
                params.delete(key);
            } else {
                params.set(key, value);
            }
        });

        // Reset pagination when any filter changes
        params.delete('page');

        const queryString = params.toString();
        router.push(queryString ? `${pathname}?${queryString}` : pathname, {
            scroll: false,
        });
    }

    function handleSearchSubmit(e: React.FormEvent) {
        e.preventDefault();
        updateUrlParams({ q: searchInput.trim() || null });
    }

    function handleClearFilters() {
        setSearchInput('');
        router.push(pathname, { scroll: false });
    }

    const hasActiveFilters =
        activeQuery.length > 0 ||
        activeTier !== 'ALL' ||
        activeHostId !== 'ALL' ||
        activeSort !== 'SPEND_DESC';

    return (
        <section
            aria-label="Patron Directory Search and Filters"
            className="bg-[#fcf9f4] border border-[#e8e4dc] p-4 sm:p-5 space-y-4"
        >
            {/* Top Row: Search Input, Majordomo Host Filter, Sort Selector */}
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
                {/* Search Form */}
                <form
                    onSubmit={handleSearchSubmit}
                    className="flex-1 flex items-center gap-2"
                >
                    <div className="relative flex-1">
                        <input
                            type="search"
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            placeholder="Search by patron name, Sovereign Key (AUR-...), email, or nationality..."
                            aria-label="Search patron directory"
                            className="w-full bg-white border border-[#ded9ce] px-3.5 py-2.5 text-xs text-[#1f1e1d] placeholder:text-[#78756d] focus:outline-none focus:border-[#1f1e1d]"
                        />
                    </div>
                    <button
                        type="submit"
                        className="px-4 py-2.5 bg-[#1f1e1d] text-[#fcf9f4] text-[10.5px] font-mono uppercase tracking-[0.14em] hover:bg-[#33312f] transition-colors shrink-0"
                    >
                        Search
                    </button>
                </form>

                {/* Host & Sort Controls */}
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
                    <div className="flex items-center gap-2 flex-1 sm:flex-initial">
                        <label
                            htmlFor="crm-host-filter"
                            className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#78756d] shrink-0"
                        >
                            Host
                        </label>
                        <select
                            id="crm-host-filter"
                            value={activeHostId}
                            onChange={(e) =>
                                updateUrlParams({ host: e.target.value })
                            }
                            className="w-full sm:w-48 bg-white border border-[#ded9ce] px-3 py-2 text-xs text-[#1f1e1d] focus:outline-none focus:border-[#1f1e1d]"
                        >
                            <option value="ALL">All Majordomos</option>
                            <option value="UNASSIGNED">Unassigned</option>
                            {hostOptions.map(function (host) {
                                return (
                                    <option key={host.id} value={host.id}>
                                        {host.name}
                                    </option>
                                );
                            })}
                        </select>
                    </div>

                    <div className="flex items-center gap-2 flex-1 sm:flex-initial">
                        <label
                            htmlFor="crm-sort-select"
                            className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#78756d] shrink-0"
                        >
                            Sort
                        </label>
                        <select
                            id="crm-sort-select"
                            value={activeSort}
                            onChange={(e) =>
                                updateUrlParams({ sort: e.target.value })
                            }
                            className="w-full sm:w-44 bg-white border border-[#ded9ce] px-3 py-2 text-xs text-[#1f1e1d] focus:outline-none focus:border-[#1f1e1d]"
                        >
                            <option value="SPEND_DESC">Lifetime Spend (High)</option>
                            <option value="STAYS_DESC">Lifetime Stays (High)</option>
                            <option value="NAME_ASC">Patron Name (A–Z)</option>
                            <option value="RECENT_DESC">Recently Enrolled</option>
                        </select>
                    </div>

                    {hasActiveFilters && (
                        <button
                            type="button"
                            onClick={handleClearFilters}
                            className="px-3 py-2 border border-[#ded9ce] bg-[#f6f3ee] text-[10px] font-mono uppercase tracking-[0.12em] text-[#55524b] hover:border-[#1f1e1d] hover:text-[#1f1e1d] transition-colors shrink-0"
                        >
                            Reset
                        </button>
                    )}
                </div>
            </div>

            {/* Bottom Row: Sovereign Tier Pill Tabs */}
            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#e8e4dc]">
                {TIER_TABS.map(function (tab) {
                    const isActive = activeTier === tab.key;
                    const count = tierCounts[tab.key];

                    return (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => updateUrlParams({ tier: tab.key })}
                            className={`px-3.5 py-1.5 text-[10.5px] font-mono uppercase tracking-[0.12em] border transition-colors flex items-center gap-2 ${
                                isActive
                                    ? 'bg-[#1f1e1d] text-[#fcf9f4] border-[#1f1e1d]'
                                    : 'bg-white text-[#55524b] border-[#ded9ce] hover:border-[#8e763b] hover:text-[#1f1e1d]'
                            }`}
                        >
                            <span>{tab.label}</span>
                            <span
                                className={`text-[9.5px] px-1.5 py-0.5 ${
                                    isActive
                                        ? 'bg-white/15 text-[#fcf9f4]'
                                        : 'bg-[#f6f3ee] text-[#78756d]'
                                }`}
                            >
                                {count}
                            </span>
                        </button>
                    );
                })}
            </div>
        </section>
    );
}

export default GuestCrmFilterBar;
