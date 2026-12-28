'use client';

import React, { useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

export type HousekeepingMode = 'turnaround' | 'turndown';

export interface SanctuaryFilterOption {
    slug: string;
    name: string;
    code: string;
}

export interface FloorTierOption {
    value: string;
    label: string;
    count?: number;
}

export interface StaffFilterOption {
    id: string;
    name: string;
    role: string;
}

export interface HousekeepingFilterBarProps {
    sanctuaryOptions: SanctuaryFilterOption[];
    activeSanctuarySlug: string;
    floorOptions: FloorTierOption[];
    staffOptions: StaffFilterOption[];
    activeFloor: string;
    activeStaffId: string;
    activeMode: HousekeepingMode;
}

export function HousekeepingFilterBar({
    sanctuaryOptions,
    activeSanctuarySlug,
    floorOptions,
    staffOptions,
    activeFloor,
    activeStaffId,
    activeMode,
}: HousekeepingFilterBarProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [isPending, startTransition] = useTransition();

    function updateQueryParam(key: string, value: string) {
        const params = new URLSearchParams(searchParams.toString());

        if (!value || value === 'ALL') {
            params.delete(key);
        } else {
            params.set(key, value);
        }

        // Reset floor & staff when switching sanctuaries so stale filters don't hide suites
        if (key === 'sanctuary') {
            params.delete('floor');
            params.delete('staff');
        }

        const queryString = params.toString();
        const targetUrl = queryString ? `${pathname}?${queryString}` : pathname;

        startTransition(() => {
            router.push(targetUrl, { scroll: false });
        });
    }

    function handleResetFilters() {
        startTransition(() => {
            router.push(pathname, { scroll: false });
        });
    }

    const hasActiveFilters =
        activeSanctuarySlug !== 'ALL' ||
        activeFloor !== 'ALL' ||
        activeStaffId !== 'ALL' ||
        activeMode !== 'turnaround';

    return (
        <section
            aria-label="Housekeeping Matrix Filters"
            className="bg-[#fcf9f4] border border-[#e8e4dc] p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4 print:hidden"
        >
            {/* Left: Floor Tier Tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#78756d] mr-2">
                    Floor Tier:
                </span>

                <button
                    type="button"
                    onClick={() => updateQueryParam('floor', 'ALL')}
                    disabled={isPending}
                    className={`px-3 py-1.5 text-[10.5px] font-mono uppercase tracking-[0.12em] border transition-colors ${
                        activeFloor === 'ALL'
                            ? 'bg-[#1f1e1d] border-[#1f1e1d] text-[#fcf9f4]'
                            : 'bg-white border-[#ded9ce] text-[#55524b] hover:border-[#1f1e1d] hover:text-[#1f1e1d]'
                    }`}
                >
                    All Tiers
                </button>

                {floorOptions.map(function (option) {
                    const isSelected = activeFloor === option.value;

                    return (
                        <button
                            key={option.value}
                            type="button"
                            onClick={() => updateQueryParam('floor', option.value)}
                            disabled={isPending}
                            className={`px-3 py-1.5 text-[10.5px] font-mono uppercase tracking-[0.12em] border transition-colors flex items-center gap-1.5 ${
                                isSelected
                                    ? 'bg-[#1f1e1d] border-[#1f1e1d] text-[#fcf9f4]'
                                    : 'bg-white border-[#ded9ce] text-[#55524b] hover:border-[#1f1e1d] hover:text-[#1f1e1d]'
                            }`}
                        >
                            <span>{option.label}</span>
                            {typeof option.count === 'number' && (
                                <span
                                    className={`text-[9.5px] ${
                                        isSelected ? 'text-[#bfa76f]' : 'text-[#8e763b]'
                                    }`}
                                >
                                    ({option.count})
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>

            {/* Right: Sanctuary Filter, Staff Filter, Service Mode Toggle & Reset */}
            <div className="flex flex-wrap items-center gap-3">
                {/* Sanctuary Selector */}
                <div className="flex items-center gap-2">
                    <label
                        htmlFor="housekeeping-sanctuary-filter"
                        className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#78756d]"
                    >
                        Sanctuary:
                    </label>
                    <select
                        id="housekeeping-sanctuary-filter"
                        value={activeSanctuarySlug}
                        onChange={(e) => updateQueryParam('sanctuary', e.target.value)}
                        disabled={isPending}
                        className="bg-white border border-[#ded9ce] px-3 py-1.5 text-xs font-sans text-[#1f1e1d] focus:outline-none focus:border-[#1f1e1d] min-w-44"
                    >
                        <option value="ALL">All Sanctuaries</option>
                        {sanctuaryOptions.map(function (sanctuary) {
                            return (
                                <option key={sanctuary.slug} value={sanctuary.slug}>
                                    {sanctuary.name} ({sanctuary.code})
                                </option>
                            );
                        })}
                    </select>
                </div>

                {/* Staff Selector */}
                <div className="flex items-center gap-2">
                    <label
                        htmlFor="housekeeping-staff-filter"
                        className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#78756d]"
                    >
                        Staff:
                    </label>
                    <select
                        id="housekeeping-staff-filter"
                        value={activeStaffId}
                        onChange={(e) => updateQueryParam('staff', e.target.value)}
                        disabled={isPending}
                        className="bg-white border border-[#ded9ce] px-3 py-1.5 text-xs font-sans text-[#1f1e1d] focus:outline-none focus:border-[#1f1e1d] min-w-45"
                    >
                        <option value="ALL">All Floor Staff</option>
                        <option value="UNASSIGNED">Unassigned Suites</option>
                        {staffOptions.map(function (staff) {
                            return (
                                <option key={staff.id} value={staff.id}>
                                    {staff.name} ({staff.role})
                                </option>
                            );
                        })}
                    </select>
                </div>

                {/* Turnaround vs Turndown Mode Toggle */}
                <div
                    role="group"
                    aria-label="Service Mode"
                    className="inline-flex border border-[#ded9ce] bg-[#f6f3ee] p-0.5"
                >
                    <button
                        type="button"
                        onClick={() => updateQueryParam('mode', 'turnaround')}
                        disabled={isPending}
                        className={`px-3 py-1 text-[10px] font-mono uppercase tracking-[0.12em] transition-colors ${
                            activeMode === 'turnaround'
                                ? 'bg-[#1f1e1d] text-[#fcf9f4]'
                                : 'text-[#55524b] hover:text-[#1f1e1d]'
                        }`}
                    >
                        Turnaround
                    </button>
                    <button
                        type="button"
                        onClick={() => updateQueryParam('mode', 'turndown')}
                        disabled={isPending}
                        className={`px-3 py-1 text-[10px] font-mono uppercase tracking-[0.12em] transition-colors ${
                            activeMode === 'turndown'
                                ? 'bg-[#1f1e1d] text-[#fcf9f4]'
                                : 'text-[#55524b] hover:text-[#1f1e1d]'
                        }`}
                    >
                        Turndown
                    </button>
                </div>

                {hasActiveFilters && (
                    <button
                        type="button"
                        onClick={handleResetFilters}
                        disabled={isPending}
                        className="px-2.5 py-1.5 text-[10px] font-mono uppercase tracking-[0.12em] text-[#8e763b] hover:text-[#1f1e1d] transition-colors"
                    >
                        Reset
                    </button>
                )}
            </div>
        </section>
    );
}

export default HousekeepingFilterBar;