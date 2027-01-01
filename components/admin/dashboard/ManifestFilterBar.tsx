'use client';

import React, { useState, useTransition } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import type { SanctuaryFilterOption } from '../pricing/PricingFilterBar';

export type ManifestStatusFilter =
    | 'ALL'
    | 'ARRIVING_TODAY'
    | 'IN_HOUSE'
    | 'CONFIRMED'
    | 'CHECKED_OUT';

export interface SuiteCategoryOption {
    slug: string;
    name: string;
}

export interface ManifestFilterBarProps {
    suiteCategories: SuiteCategoryOption[];
    sanctuaries?: SanctuaryFilterOption[];
    initialSanctuary?: string;
    initialSearch?: string;
    initialStatus?: ManifestStatusFilter;
    initialCategory?: string;
    initialDateWindow?: string;
    statusCounts?: {
        all: number;
        arrivingToday: number;
        inHouse: number;
        confirmed: number;
        checkedOut: number;
    };
}

interface StatusTabConfig {
    id: ManifestStatusFilter;
    label: string;
    countKey: keyof NonNullable<ManifestFilterBarProps['statusCounts']>;
}

const STATUS_TABS: StatusTabConfig[] = [
    { id: 'ALL', label: 'ALL', countKey: 'all' },
    { id: 'ARRIVING_TODAY', label: 'ARRIVING TODAY', countKey: 'arrivingToday' },
    { id: 'IN_HOUSE', label: 'CHECKED_IN', countKey: 'inHouse' },
    { id: 'CONFIRMED', label: 'CONFIRMED', countKey: 'confirmed' },
    { id: 'CHECKED_OUT', label: 'CHECKED_OUT', countKey: 'checkedOut' },
];

const DATE_WINDOWS = [
    { value: '7d', label: 'Next 7 Days' },
    { value: '14d', label: 'Next 14 Days' },
    { value: '30d', label: 'Next 30 Days' },
    { value: 'all', label: 'All Upcoming' },
];

export function ManifestFilterBar({
    suiteCategories,
    sanctuaries = [],
    initialSanctuary = '',
    initialSearch = '',
    initialStatus = 'ALL',
    initialCategory = '',
    initialDateWindow = '7d',
    statusCounts,
}: ManifestFilterBarProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [isPending, startTransition] = useTransition();

    const [searchInput, setSearchInput] = useState(initialSearch);

    function updateQueryParams(updates: Record<string, string>) {
        const params = new URLSearchParams((searchParams || '').toString());

        Object.entries(updates).forEach(function ([key, value]) {
            if (!value || value === 'ALL') {
                if (key === 'status' && value === 'ALL') {
                    params.delete(key);
                } else if (!value) {
                    params.delete(key);
                } else {
                    params.set(key, value);
                }
            } else {
                params.set(key, value);
            }
        });

        params.delete('page');

        const queryString = params.toString();
        const targetUrl = queryString ? `${pathname}?${queryString}` : pathname;

        startTransition(function () {
            router.push(targetUrl || '');
        });
    }

    function handleSearchSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        updateQueryParams({ q: searchInput.trim() });
    }

    function handleClearSearch() {
        setSearchInput('');
        updateQueryParams({ q: '' });
    }

    return (
        <section
            aria-label="Manifest Search and Filters"
            className="bg-[#fcf9f4] border border-[#e8e4dc] p-4 sm:p-5 space-y-4"
        >
            {/* Top Row: Search Input + Sanctuary + Date Window + Suite Category */}
            <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                <form
                    onSubmit={handleSearchSubmit}
                    className="flex-1 flex items-center gap-2 bg-white border border-[#ded9ce] px-3.5 py-2 focus-within:border-[#1f1e1d] transition-colors"
                >
                    <span
                        aria-hidden="true"
                        className="text-xs font-mono text-[#78756d]"
                    >
                        &#9906;
                    </span>
                    <input
                        type="text"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder="Search by guestLastName, bookingReference (AUR-...), or unitCode"
                        aria-label="Search reservations manifest"
                        className="w-full bg-transparent text-xs font-sans text-[#1f1e1d] placeholder:text-[#8c887f] focus:outline-none"
                    />
                    {searchInput && (
                        <button
                            type="button"
                            onClick={handleClearSearch}
                            className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#78756d] hover:text-[#1f1e1d]"
                        >
                            Clear
                        </button>
                    )}
                    <button
                        type="submit"
                        disabled={isPending}
                        className="px-3 py-1 bg-[#1f1e1d] text-[#fcf9f4] text-[10px] font-mono uppercase tracking-[0.14em] hover:bg-[#33312e] transition-colors shrink-0 disabled:opacity-60"
                    >
                        {isPending ? '...' : 'Find'}
                    </button>
                </form>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0">
                    {sanctuaries && sanctuaries.length > 1 && (
                        <div className="flex items-center gap-2 bg-white border border-[#ded9ce] px-3 py-2">
                            <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                                Sanctuary:
                            </span>
                            <select
                                aria-label="Filter by sanctuary"
                                value={initialSanctuary || ''}
                                onChange={(e) =>
                                    updateQueryParams({ sanctuary: e.target.value })
                                }
                                className="bg-transparent text-xs font-sans text-[#1f1e1d] focus:outline-none cursor-pointer max-w-45"
                            >
                                <option value="">All Sanctuaries</option>
                                {sanctuaries.map(function (s) {
                                    return (
                                        <option key={s.slug} value={s.slug}>
                                            {s.name} ({s.code})
                                        </option>
                                    );
                                })}
                            </select>
                        </div>
                    )}

                    {/* Date Window Select */}
                    <div className="flex items-center gap-2 bg-white border border-[#ded9ce] px-3 py-2">
                        <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                            Window:
                        </span>
                        <select
                            aria-label="Filter by date window"
                            value={initialDateWindow}
                            onChange={(e) =>
                                updateQueryParams({ window: e.target.value })
                            }
                            className="bg-transparent text-xs font-sans text-[#1f1e1d] focus:outline-none cursor-pointer"
                        >
                            {DATE_WINDOWS.map(function (win) {
                                return (
                                    <option key={win.value} value={win.value}>
                                        {win.label}
                                    </option>
                                );
                            })}
                        </select>
                    </div>

                    {/* Suite Category Select */}
                    <div className="flex items-center gap-2 bg-white border border-[#ded9ce] px-3 py-2">
                        <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                            Suite:
                        </span>
                        <select
                            aria-label="Filter by suite category"
                            value={initialCategory}
                            onChange={(e) =>
                                updateQueryParams({ category: e.target.value })
                            }
                            className="bg-transparent text-xs font-sans text-[#1f1e1d] focus:outline-none cursor-pointer max-w-45"
                        >
                            <option value="">All Suites &amp; Villas</option>
                            {suiteCategories.map(function (cat) {
                                return (
                                    <option key={cat.slug} value={cat.slug}>
                                        {cat.name}
                                    </option>
                                );
                            })}
                        </select>
                    </div>
                </div>
            </div>

            {/* Bottom Row: Status Pill Tabs */}
            <div
                role="tablist"
                aria-label="Reservation status filter"
                className="flex flex-wrap items-center gap-2 pt-1"
            >
                {STATUS_TABS.map(function (tab) {
                    const isActive = initialStatus === tab.id;
                    const countValue = statusCounts
                        ? statusCounts[tab.countKey]
                        : undefined;

                    return (
                        <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            disabled={isPending}
                            onClick={() => updateQueryParams({ status: tab.id })}
                            className={`px-3 py-1.5 text-[10px] font-mono uppercase tracking-[0.14em] border transition-colors ${
                                isActive
                                    ? 'bg-[#1f1e1d] text-[#fcf9f4] border-[#1f1e1d]'
                                    : 'bg-white text-[#55524b] border-[#ded9ce] hover:border-[#1f1e1d] hover:text-[#1f1e1d]'
                            }`}
                        >
                            <span>{tab.label}</span>
                            {typeof countValue === 'number' && (
                                <span
                                    className={`ml-1.5 ${
                                        isActive
                                            ? 'text-[#bfa76f]'
                                            : 'text-[#8c887f]'
                                    }`}
                                >
                                    ({countValue})
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>
        </section>
    );
}

export default ManifestFilterBar;