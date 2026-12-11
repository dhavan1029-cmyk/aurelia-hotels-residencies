'use client';

import React from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';

export interface PatronRegistryRow {
    id: string;
    sovereignKeyNumber: string;
    title: string;
    firstName: string;
    lastName: string;
    fullName: string;
    email: string;
    phoneNumber: string | null;
    nationality: string;
    sovereignTier: 'EXPLORER' | 'SOVEREIGN_KEY' | 'IMPERIAL_HONORARY' | string;
    lifetimeStaysCount: number;
    lifetimeNightsCount: number;
    lifetimeSpendTotal: number;
    majordomoName: string | null;
    majordomoRole: string | null;
    isInHouse: boolean;
    currentSuiteCode: string | null;
    lastStayDisplay: string | null;
}

export interface PatronRegistryTableProps {
    rows: PatronRegistryRow[];
    selectedPatronId: string | null;
    onSelectPatron: (patronId: string) => void;
    currentPage: number;
    totalPages: number;
    totalFilteredCount: number;
}

function formatEur(amount: number): string {
    return new Intl.NumberFormat('en-IE', {
        style: 'currency',
        currency: 'EUR',
        maximumFractionDigits: 0,
    }).format(amount);
}

function resolveTierBadge(tier: string): {
    label: string;
    className: string;
} {
    switch (tier) {
        case 'IMPERIAL_HONORARY':
            return {
                label: 'Imperial Honorary',
                className: 'bg-[#1f1e1d] text-[#bfa76f] border-[#1f1e1d]',
            };
        case 'SOVEREIGN_KEY':
            return {
                label: 'Sovereign Key',
                className: 'bg-[#f6f3ee] text-[#8e763b] border-[#bfa76f]/50',
            };
        case 'EXPLORER':
        default:
            return {
                label: 'Explorer',
                className: 'bg-white text-[#55524b] border-[#ded9ce]',
            };
    }
}

export function PatronRegistryTable({
    rows,
    selectedPatronId,
    onSelectPatron,
    currentPage,
    totalPages,
    totalFilteredCount,
}: PatronRegistryTableProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    function handlePageChange(nextPage: number) {
        if (nextPage < 1 || nextPage > totalPages) return;
        const params = new URLSearchParams(searchParams.toString());
        if (nextPage === 1) {
            params.delete('page');
        } else {
            params.set('page', String(nextPage));
        }
        const query = params.toString();
        router.push(query ? `${pathname}?${query}` : pathname, {
            scroll: false,
        });
    }

    if (rows.length === 0) {
        return (
            <div className="bg-[#fcf9f4] border border-[#e8e4dc] p-10 text-center space-y-2">
                <span className="block text-[10px] font-mono uppercase tracking-[0.18em] text-[#8e763b]">
                    Registry Query Empty
                </span>
                <h2 className="font-serif text-xl text-[#1f1e1d]">
                    No Matching Patron Dossiers
                </h2>
                <p className="text-xs text-[#55524b] max-w-md mx-auto">
                    Adjust your search criteria, Sovereign tier filter, or assigned
                    Majordomo host to view patron records.
                </p>
            </div>
        );
    }

    return (
        <section
            aria-label="Master Patron Registry"
            className="bg-[#fcf9f4] border border-[#e8e4dc]"
        >
            {/* Table Header Bar */}
            <div className="px-5 py-3.5 border-b border-[#e8e4dc] flex items-center justify-between gap-4 bg-[#f6f3ee]">
                <div className="flex items-center gap-2.5">
                    <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#1f1e1d]">
                        Master Patron Registry
                    </span>
                    <span className="text-[10px] font-mono text-[#78756d]">
                        ({totalFilteredCount} dossiers)
                    </span>
                </div>
                <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                    Click row to inspect dossier
                </span>
            </div>

            {/* Responsive Table */}
            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="border-b border-[#e8e4dc] text-[10px] font-mono uppercase tracking-[0.14em] text-[#78756d] bg-white">
                            <th className="py-3 px-4 font-normal">Patron &amp; Key</th>
                            <th className="py-3 px-4 font-normal">Tier</th>
                            <th className="py-3 px-4 font-normal">Status</th>
                            <th className="py-3 px-4 font-normal text-right">Stays</th>
                            <th className="py-3 px-4 font-normal text-right">
                                Lifetime Spend
                            </th>
                            <th className="py-3 px-4 font-normal">Assigned Host</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e8e4dc]">
                        {rows.map(function (row) {
                            const isSelected = row.id === selectedPatronId;
                            const tierBadge = resolveTierBadge(row.sovereignTier);

                            return (
                                <tr
                                    key={row.id}
                                    onClick={() => onSelectPatron(row.id)}
                                    className={`cursor-pointer transition-colors ${
                                        isSelected
                                            ? 'bg-[#f6f3ee] border-l-2 border-l-[#8e763b]'
                                            : 'bg-[#fcf9f4] hover:bg-white'
                                    }`}
                                >
                                    {/* Patron Name & Sovereign Key */}
                                    <td className="py-3.5 px-4">
                                        <div className="space-y-0.5">
                                            <div className="flex items-center gap-2">
                                                <span className="font-serif text-sm text-[#1f1e1d]">
                                                    {row.fullName}
                                                </span>
                                                <span className="text-[10px] font-mono uppercase text-[#78756d]">
                                                    {row.nationality}
                                                </span>
                                            </div>
                                            <div className="text-[10.5px] font-mono text-[#8e763b]">
                                                {row.sovereignKeyNumber}
                                            </div>
                                        </div>
                                    </td>

                                    {/* Tier Badge */}
                                    <td className="py-3.5 px-4">
                                        <span
                                            className={`inline-block px-2 py-0.5 text-[9.5px] font-mono uppercase tracking-widest border ${tierBadge.className}`}
                                        >
                                            {tierBadge.label}
                                        </span>
                                    </td>

                                    {/* In-House / Last Stay Status */}
                                    <td className="py-3.5 px-4">
                                        {row.isInHouse ? (
                                            <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-[#3f6a4f]">
                                                <span className="w-1.5 h-1.5 rounded-full bg-[#3f6a4f]" />
                                                In-House
                                                {row.currentSuiteCode
                                                    ? ` • ${row.currentSuiteCode}`
                                                    : ''}
                                            </span>
                                        ) : (
                                            <span className="text-[10.5px] font-mono text-[#78756d]">
                                                {row.lastStayDisplay || 'Awaiting Horizon'}
                                            </span>
                                        )}
                                    </td>

                                    {/* Stays & Nights */}
                                    <td className="py-3.5 px-4 text-right">
                                        <div className="text-xs font-mono text-[#1f1e1d]">
                                            {row.lifetimeStaysCount}
                                        </div>
                                        <div className="text-[10px] font-mono text-[#78756d]">
                                            {row.lifetimeNightsCount}n
                                        </div>
                                    </td>

                                    {/* Lifetime Spend */}
                                    <td className="py-3.5 px-4 text-right font-mono text-xs text-[#1f1e1d]">
                                        {formatEur(row.lifetimeSpendTotal)}
                                    </td>

                                    {/* Assigned Majordomo */}
                                    <td className="py-3.5 px-4">
                                        <span className="text-xs text-[#1f1e1d]">
                                            {row.majordomoName || 'Unassigned'}
                                        </span>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* Pagination Footer */}
            {totalPages > 1 && (
                <div className="px-5 py-3 border-t border-[#e8e4dc] bg-white flex items-center justify-between gap-4">
                    <span className="text-[10.5px] font-mono uppercase tracking-[0.12em] text-[#78756d]">
                        Page {currentPage} of {totalPages}
                    </span>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => handlePageChange(currentPage - 1)}
                            disabled={currentPage <= 1}
                            className="px-3 py-1.5 border border-[#ded9ce] bg-[#fcf9f4] text-[10px] font-mono uppercase tracking-[0.12em] text-[#1f1e1d] hover:border-[#1f1e1d] disabled:opacity-40 disabled:pointer-events-none"
                        >
                            Previous
                        </button>
                        <button
                            type="button"
                            onClick={() => handlePageChange(currentPage + 1)}
                            disabled={currentPage >= totalPages}
                            className="px-3 py-1.5 border border-[#ded9ce] bg-[#fcf9f4] text-[10px] font-mono uppercase tracking-[0.12em] text-[#1f1e1d] hover:border-[#1f1e1d] disabled:opacity-40 disabled:pointer-events-none"
                        >
                            Next
                        </button>
                    </div>
                </div>
            )}
        </section>
    );
}

export default PatronRegistryTable;
