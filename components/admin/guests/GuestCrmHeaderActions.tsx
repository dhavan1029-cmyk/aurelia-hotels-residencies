'use client';

import React, { useState } from 'react';
import {
    RegisterPatronDrawer,
    type MajordomoStaffOption,
} from './RegisterPatronDrawer';

export interface GuestCrmExportRow {
    sovereignKeyNumber: string;
    fullName: string;
    email: string;
    phoneNumber: string;
    sovereignTier: string;
    nationality: string;
    lifetimeStaysCount: number;
    lifetimeSpendTotal: number;
    majordomoName: string;
}

export interface GuestCrmHeaderActionsProps {
    exportRows: GuestCrmExportRow[];
    majordomos?: MajordomoStaffOption[];
}

export function GuestCrmHeaderActions({
    exportRows,
    majordomos = [],
}: GuestCrmHeaderActionsProps) {
    const [isRegisterOpen, setIsRegisterOpen] = useState(false);

    function handleExportCsv() {
        const headers = [
            'Sovereign Key',
            'Patron Name',
            'Email',
            'Phone',
            'Tier',
            'Nationality',
            'Lifetime Stays',
            'Lifetime Spend (EUR)',
            'Assigned Majordomo',
        ];

        const csvLines = [
            headers.join(','),
            ...exportRows.map(function (row) {
                return [
                    `"${row.sovereignKeyNumber}"`,
                    `"${row.fullName.replace(/"/g, '""')}"`,
                    `"${row.email}"`,
                    `"${row.phoneNumber || ''}"`,
                    `"${row.sovereignTier}"`,
                    `"${row.nationality}"`,
                    row.lifetimeStaysCount,
                    row.lifetimeSpendTotal.toFixed(2),
                    `"${row.majordomoName.replace(/"/g, '""')}"`,
                ].join(',');
            }),
        ];

        const blob = new Blob([csvLines.join('\n')], {
            type: 'text/csv;charset=utf-8;',
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', 'aurelia-patron-registry.csv');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }

    return (
        <>
            <div className="flex flex-wrap items-center gap-3 print:hidden">
                <button
                    type="button"
                    onClick={handleExportCsv}
                    className="px-4 py-2.5 border border-[#ded9ce] bg-white text-[10.5px] font-mono uppercase tracking-[0.14em] text-[#1f1e1d] hover:border-[#1f1e1d] transition-colors cursor-pointer"
                >
                    Export Registry CSV
                </button>

                <button
                    type="button"
                    onClick={() => setIsRegisterOpen(true)}
                    className="px-5 py-2.5 bg-[#1f1e1d] text-[#fcf9f4] text-[10.5px] font-mono uppercase tracking-[0.14em] hover:bg-[#33312f] transition-colors cursor-pointer"
                >
                    + Register Patron
                </button>
            </div>

            <RegisterPatronDrawer
                isOpen={isRegisterOpen}
                onClose={() => setIsRegisterOpen(false)}
                majordomos={majordomos}
            />
        </>
    );
}

export default GuestCrmHeaderActions;
