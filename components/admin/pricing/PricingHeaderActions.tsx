'use client';

import React, { useState } from 'react';
import {
    NewRateRuleDrawer,
    type RateRuleSanctuaryOption,
} from './NewRateRuleDrawer';

export interface PricingExportRow {
    sanctuaryName: string;
    categoryName: string;
    slug: string;
    baseNightlyRate: number;
    effectiveNightlyRate: number;
    multiplier: number;
    currency: string;
    occupancyPercent: number;
    minNights: number;
    surgeActive: boolean;
}

export interface PricingHeaderActionsProps {
    exportRows: PricingExportRow[];
    sanctuaryCode: string;
    sanctuaries: RateRuleSanctuaryOption[];
    defaultSanctuaryId?: string;
    onOpenNewRule?: () => void;
}

export function PricingHeaderActions({
    exportRows,
    sanctuaryCode,
    sanctuaries,
    defaultSanctuaryId,
    onOpenNewRule,
}: PricingHeaderActionsProps) {
    const [isExported, setIsExported] = useState(false);
    const [isSyncing, setIsSyncing] = useState(false);
    const [isNewRuleOpen, setIsNewRuleOpen] = useState(false);

    function handleExportCsv() {
        if (exportRows.length === 0) return;

        const headers = [
            'Sanctuary',
            'Category',
            'Slug',
            'Currency',
            'Base Rate',
            'Effective Rate',
            'Multiplier',
            'Occupancy %',
            'Min Nights',
            'Surge Active',
        ];

        const csvLines = exportRows.map(function (row) {
            return [
                `"${row.sanctuaryName.replace(/"/g, '""')}"`,
                `"${row.categoryName.replace(/"/g, '""')}"`,
                row.slug,
                row.currency,
                row.baseNightlyRate.toFixed(2),
                row.effectiveNightlyRate.toFixed(2),
                row.multiplier.toFixed(2),
                String(row.occupancyPercent),
                String(row.minNights),
                row.surgeActive ? 'YES' : 'NO',
            ].join(',');
        });

        const csvContent = [headers.join(','), ...csvLines].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;
        link.setAttribute(
            'download',
            `aurelia-yield-matrix-${sanctuaryCode.toLowerCase()}.csv`
        );
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        setIsExported(true);
        setTimeout(() => setIsExported(false), 2500);
    }

    function handleSyncChannels() {
        setIsSyncing(true);
        setTimeout(() => setIsSyncing(false), 1800);
    }

    function handleOpenNewRule() {
        setIsNewRuleOpen(true);
        if (onOpenNewRule) {
            onOpenNewRule();
        }
    }

    return (
        <>
            <div className="flex flex-wrap items-center gap-2.5">
                <button
                    type="button"
                    onClick={handleExportCsv}
                    disabled={exportRows.length === 0}
                    className="px-4 py-2.5 bg-white border border-[#e8e4dc] text-xs font-medium text-[#1f1e1d] hover:border-[#8e763b] transition-colors disabled:opacity-40 cursor-pointer"
                >
                    {isExported ? '✦ Exported (CSV)' : 'Export Model (CSV)'}
                </button>

                <button
                    type="button"
                    onClick={handleSyncChannels}
                    className="px-4 py-2.5 bg-white border border-[#e8e4dc] text-xs font-medium text-[#1f1e1d] hover:border-[#8e763b] transition-colors flex items-center gap-2 cursor-pointer"
                >
                    <span>{isSyncing ? 'Syncing Channels...' : 'Sync OTAs & GDS'}</span>
                    <span className="px-1.5 py-0.5 bg-[#f5ebd6] text-[#8e763b] text-[10px] font-mono uppercase">
                        Live
                    </span>
                </button>

                <button
                    type="button"
                    onClick={handleOpenNewRule}
                    className="px-5 py-2.5 bg-[#1f1e1d] text-[#fcf9f4] text-xs font-medium hover:bg-[#8e763b] transition-colors cursor-pointer"
                >
                    + New Rate Rule
                </button>
            </div>

            <NewRateRuleDrawer
                isOpen={isNewRuleOpen}
                onClose={() => setIsNewRuleOpen(false)}
                sanctuaries={sanctuaries}
                defaultSanctuaryId={defaultSanctuaryId}
            />
        </>
    );
}

export default PricingHeaderActions;