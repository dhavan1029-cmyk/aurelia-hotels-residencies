'use client';

import React from 'react';
import type { SeasonFilterMode, HorizonWindowMode } from './PricingFilterBar';

export interface HeatmapDayColumn {
    isoDate: string;
    label: string;
    subLabel: string;
    isWeekend: boolean;
}

export interface HeatmapDayCell {
    isoDate: string;
    rate: number;
    multiplier: number;
    occupiedUnits: number;
    totalUnits: number;
    isSoldOut: boolean;
    isSurge: boolean;
}

export interface PricingMatrixRow {
    id: string;
    sanctuaryId: string;
    sanctuaryName: string;
    sanctuaryCode: string;
    categoryName: string;
    slug: string;
    currency: string;
    baseNightlyRate: number;
    effectiveNightlyRate: number;
    multiplier: number;
    seasonMode: Exclude<SeasonFilterMode, 'ALL'>;
    occupancyPercent: number;
    occupiedUnitsCount: number;
    totalUnitsCount: number;
    minNights: number;
    surgeActive: boolean;
    assignedKeysLabel?: string;
    lastUpdatedDisplay: string;
    dailyCells: HeatmapDayCell[];
}

export interface PricingMatrixTableProps {
    rows: PricingMatrixRow[];
    days: HeatmapDayColumn[];
    horizon: HorizonWindowMode;
    selectedCategoryId?: string | null;
    onSelectRow: (row: PricingMatrixRow) => void;
}

function formatMoney(amount: number, currency: string): string {
    try {
        return new Intl.NumberFormat('en-IE', {
            style: 'currency',
            currency: currency || 'EUR',
            maximumFractionDigits: 0,
        }).format(amount);
    } catch {
        return `${currency || 'EUR'} ${Math.round(amount).toLocaleString()}`;
    }
}

function getHorizonTitle(horizon: HorizonWindowMode): string {
    switch (horizon) {
        case '30D':
            return '30-Day Dynamic Pricing & Occupancy Heatmap';
        case 'Q4':
            return '90-Day Dynamic Pricing & Occupancy Heatmap';
        case 'YEAR':
            return '365-Day Dynamic Pricing & Occupancy Heatmap';
        case '14D':
        default:
            return '14-Day Dynamic Pricing & Occupancy Heatmap';
    }
}

export function PricingMatrixTable({
    rows,
    days,
    horizon,
    selectedCategoryId,
    onSelectRow,
}: PricingMatrixTableProps) {
    if (rows.length === 0) {
        return (
            <section className="bg-white border border-[#e8e4dc] p-10 text-center space-y-2">
                <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#8e763b]">
                    NO MATCHING TARIFF RULES
                </p>
                <h2 className="font-serif text-2xl text-[#1f1e1d]">
                    No suite categories match your current yield filters
                </h2>
                <p className="text-xs text-[#6e6a63] max-w-md mx-auto">
                    Adjust your sanctuary selection, seasonality window, or horizon
                    filter to inspect active rate multipliers.
                </p>
            </section>
        );
    }

    return (
        <section className="bg-white border border-[#e8e4dc]">
            {/* Heatmap Header & Legend */}
            <div className="p-5 border-b border-[#e8e4dc] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                    <h2 className="font-serif text-xl text-[#1f1e1d]">
                        {getHorizonTitle(horizon)}
                    </h2>
                    <p className="text-xs text-[#6e6a63]">
                        Click any suite tier row to calibrate base tariff, surge
                        multiplier, and minimum length of stay.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#6e6a63]">
                    <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 bg-[#f6f3ee] border border-[#e8e4dc] inline-block" />
                        Standard
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 bg-[#f5ebd6] border border-[#e6d5b8] inline-block" />
                        Surge Applied (&gt;1.0x)
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 bg-[#1f1e1d] inline-block" />
                        100% Sold Out
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#8e763b] inline-block" />
                        3+ Night MLOS Rule
                    </span>
                </div>
            </div>

            {/* Desktop Heatmap Table (horizontally scrollable for 30D/Q4/YEAR) */}
            <div className="hidden lg:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="border-b border-[#e8e4dc] bg-[#fcf9f4]/70 text-[10px] font-mono uppercase tracking-[0.14em] text-[#6e6a63]">
                            <th className="py-3.5 px-5 font-medium min-w-62.5 sticky left-0 bg-[#fcf9f4] z-10 border-r border-[#e8e4dc]">
                                ROOM TIER &amp; ASSIGNED KEYS
                            </th>
                            <th className="py-3.5 px-3 font-medium text-right min-w-22.5">
                                BASE
                            </th>
                            {days.map((day) => (
                                <th
                                    key={day.isoDate}
                                    className={`py-3.5 px-2 font-medium text-center min-w-23 ${
                                        day.isWeekend ? 'text-[#1f1e1d]' : ''
                                    }`}
                                >
                                    <span className="block">{day.label}</span>
                                    <span className="block text-[9px] text-[#8e763b]">
                                        {day.subLabel}
                                    </span>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f0ece3]">
                        {rows.map((row) => {
                            const isSelected = selectedCategoryId === row.id;

                            return (
                                <tr
                                    key={row.id}
                                    onClick={() => onSelectRow(row)}
                                    className={`transition-colors cursor-pointer ${
                                        isSelected
                                            ? 'bg-[#fcf9f4] border-l-2 border-l-[#8e763b]'
                                            : 'hover:bg-[#fcf9f4]/60'
                                    }`}
                                >
                                    <td className="py-4 px-5 sticky left-0 bg-white z-10 border-r border-[#f0ece3]">
                                        <p className="font-serif text-base text-[#1f1e1d]">
                                            {row.categoryName}
                                        </p>
                                        <p className="text-[11px] font-mono text-[#6e6a63]">
                                            {row.assignedKeysLabel ||
                                                `${row.sanctuaryName} (${row.sanctuaryCode}) • ${row.occupiedUnitsCount}/${row.totalUnitsCount} occ`}
                                        </p>
                                    </td>

                                    <td className="py-4 px-3 text-right font-mono text-xs text-[#6e6a63]">
                                        {formatMoney(row.baseNightlyRate, row.currency)}
                                    </td>

                                    {row.dailyCells.map((cell) => {
                                        const tileClasses = cell.isSoldOut
                                            ? 'bg-[#1f1e1d] text-[#fcf9f4] border-[#1f1e1d]'
                                            : cell.isSurge
                                            ? 'bg-[#f5ebd6] text-[#1f1e1d] border-[#e6d5b8]'
                                            : 'bg-[#f6f3ee] text-[#1f1e1d] border-[#e8e4dc]';

                                        return (
                                            <td
                                                key={cell.isoDate}
                                                className="py-2.5 px-1.5"
                                            >
                                                <div
                                                    className={`relative p-2 border text-center space-y-0.5 ${tileClasses}`}
                                                >
                                                    {row.minNights >= 3 && (
                                                        <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#8e763b]" />
                                                    )}
                                                    <span className="block font-mono text-xs font-medium">
                                                        {formatMoney(
                                                            cell.rate,
                                                            row.currency
                                                        )}
                                                    </span>
                                                    <span
                                                        className={`block text-[9px] font-mono ${
                                                            cell.isSoldOut
                                                                ? 'text-[#dcdad5]'
                                                                : 'text-[#6e6a63]'
                                                        }`}
                                                    >
                                                        {cell.isSoldOut
                                                            ? 'SOLD OUT'
                                                            : cell.isSurge
                                                            ? `${cell.multiplier.toFixed(
                                                                  2
                                                              )}x`
                                                            : `${cell.occupiedUnits}/${cell.totalUnits} occ`}
                                                    </span>
                                                </div>
                                            </td>
                                        );
                                    })}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* Mobile Card Stack */}
            <div className="lg:hidden divide-y divide-[#e8e4dc]">
                {rows.map((row) => {
                    const isSelected = selectedCategoryId === row.id;
                    return (
                        <article
                            key={row.id}
                            onClick={() => onSelectRow(row)}
                            className={`p-4 space-y-3 cursor-pointer ${
                                isSelected ? 'bg-[#fcf9f4]' : 'bg-white'
                            }`}
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <p className="font-serif text-lg text-[#1f1e1d]">
                                        {row.categoryName}
                                    </p>
                                    <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                        {row.assignedKeysLabel ||
                                            `${row.sanctuaryName} (${row.sanctuaryCode})`}
                                    </p>
                                </div>
                                <span
                                    className={`px-2 py-0.5 text-[10px] font-mono border ${
                                        row.surgeActive
                                            ? 'bg-[#f5ebd6] text-[#1f1e1d] border-[#e6d5b8]'
                                            : 'bg-[#f6f3ee] text-[#6e6a63] border-[#e8e4dc]'
                                    }`}
                                >
                                    {row.multiplier.toFixed(2)}x
                                </span>
                            </div>

                            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#f0ece3]">
                                <div>
                                    <span className="block text-[9px] font-mono text-[#6e6a63]">
                                        BASE
                                    </span>
                                    <span className="font-mono text-xs text-[#6e6a63]">
                                        {formatMoney(row.baseNightlyRate, row.currency)}
                                    </span>
                                </div>
                                <div>
                                    <span className="block text-[9px] font-mono text-[#6e6a63]">
                                        EFFECTIVE
                                    </span>
                                    <span className="font-serif text-base text-[#1f1e1d]">
                                        {formatMoney(
                                            row.effectiveNightlyRate,
                                            row.currency
                                        )}
                                    </span>
                                </div>
                                <div className="text-right">
                                    <span className="block text-[9px] font-mono text-[#6e6a63]">
                                        OCCUPANCY
                                    </span>
                                    <span className="font-mono text-xs text-[#1f1e1d]">
                                        {row.occupancyPercent}%
                                    </span>
                                </div>
                            </div>
                        </article>
                    );
                })}
            </div>

            {/* Heatmap Footer */}
            <div className="px-5 py-3.5 border-t border-[#e8e4dc] bg-[#fcf9f4] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <span className="text-[#6e6a63]">
                    Showing {days.length} days ahead • Select any tier row above to
                    open the Yield Calibration Drawer.
                </span>
                <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#8e763b]">
                    {rows.length} ACTIVE {rows.length === 1 ? 'TIER' : 'TIERS'}
                </span>
            </div>
        </section>
    );
}

export default PricingMatrixTable;
