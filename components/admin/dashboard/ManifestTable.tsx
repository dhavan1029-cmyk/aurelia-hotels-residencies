'use client';

import React from 'react';

export interface ManifestLineItemPill {
    id: string;
    title: string;
}

export interface ManifestBookingRow {
    id: string;
    bookingReference: string;
    bookingType: 'ACCOMMODATION' | 'EXPERIENCE' | 'DINING_RESERVATION' | string;
    sanctuaryCode: string;
    guestTitle?: string | null;
    guestFirstName: string;
    guestLastName: string;
    adultsCount: number;
    childrenCount: number;
    unitCode: string;
    housekeepingStatus: string;
    accommodationName: string;
    dateRangeDisplay: string;
    numberOfNights: number;
    lineItems: ManifestLineItemPill[];
    grandTotalDisplay: string;
    settlementStatus: string;
    balanceDueDisplay: string;
    sovereignTier: 'SOVEREIGN_KEY' | 'IMPERIAL_HONORARY' | 'EXPLORER' | string;
}

export interface ManifestTableProps {
    rows: ManifestBookingRow[];
    selectedBookingId?: string | null;
    onSelectBooking: (bookingId: string) => void;
    totalCount: number;
    currentPage: number;
    totalPages: number;
    onPageChange?: (page: number) => void;
}

function getHousekeepingBadgeClasses(status: string): string {
    if (status === 'CLEAN_INSPECTED') {
        return 'bg-[#e8f1ec] text-[#2f6f4e] border-[#cde2d6]';
    }
    if (status === 'OCCUPIED') {
        return 'bg-[#f3efe6] text-[#55524b] border-[#e2dcd0]';
    }
    if (status === 'DIRTY' || status === 'MAINTENANCE') {
        return 'bg-[#f9ecea] text-[#8f3a2e] border-[#eccbc6]';
    }
    return 'bg-[#f6f1e4] text-[#8e763b] border-[#e2d6b5]';
}

function getTierBadgeClasses(tier: string): string {
    if (tier === 'IMPERIAL_HONORARY') {
        return 'bg-[#1f1e1d] text-[#fcf9f4] border-[#1f1e1d]';
    }
    if (tier === 'SOVEREIGN_KEY') {
        return 'bg-[#f6f1e4] text-[#8e763b] border-[#e2d6b5]';
    }
    return 'bg-[#f3efe6] text-[#55524b] border-[#e2dcd0]';
}

function getBookingTypeBadge(bookingType: string): {
    label: string;
    className: string;
} {
    if (bookingType === 'EXPERIENCE') {
        return {
            label: 'EXPERIENCE',
            className: 'bg-[#f6f1e4] text-[#8e763b] border-[#e2d6b5]',
        };
    }
    if (bookingType === 'DINING_RESERVATION') {
        return {
            label: 'DINING',
            className: 'bg-[#1f1e1d] text-[#fcf9f4] border-[#1f1e1d]',
        };
    }
    return {
        label: 'SUITE STAY',
        className: 'bg-[#f3efe6] text-[#55524b] border-[#e2dcd0]',
    };
}

export function ManifestTable({
    rows,
    selectedBookingId,
    onSelectBooking,
    totalCount,
    currentPage,
    totalPages,
    onPageChange,
}: ManifestTableProps) {
    return (
        <section
            aria-label="Reservations Manifest Table"
            className="bg-[#fcf9f4] border border-[#e8e4dc]"
        >
            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-245">
                    <thead>
                        <tr className="border-b border-[#e8e4dc] bg-[#f6f3ee]">
                            <th className="py-3.5 px-4 text-[10px] font-mono uppercase tracking-[0.14em] text-[#78756d] font-medium">
                                FOLIO REF
                            </th>
                            <th className="py-3.5 px-4 text-[10px] font-mono uppercase tracking-[0.14em] text-[#78756d] font-medium">
                                PATRON / GUESTS
                            </th>
                            <th className="py-3.5 px-4 text-[10px] font-mono uppercase tracking-[0.14em] text-[#78756d] font-medium">
                                SUITE / ALLOCATION
                            </th>
                            <th className="py-3.5 px-4 text-[10px] font-mono uppercase tracking-[0.14em] text-[#78756d] font-medium">
                                DATES / SCHEDULE
                            </th>
                            <th className="py-3.5 px-4 text-[10px] font-mono uppercase tracking-[0.14em] text-[#78756d] font-medium">
                                CURATED LINE ITEMS
                            </th>
                            <th className="py-3.5 px-4 text-[10px] font-mono uppercase tracking-[0.14em] text-[#78756d] font-medium">
                                SETTLEMENT
                            </th>
                            <th className="py-3.5 px-4 text-[10px] font-mono uppercase tracking-[0.14em] text-[#78756d] font-medium">
                                VIP TIER
                            </th>
                            <th className="py-3.5 px-4 text-right text-[10px] font-mono uppercase tracking-[0.14em] text-[#78756d] font-medium">
                                ACTIONS
                            </th>
                        </tr>
                    </thead>

                    <tbody className="divide-y divide-[#eeeae2] bg-white">
                        {rows.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={8}
                                    className="py-12 px-4 text-center text-xs font-sans text-[#78756d]"
                                >
                                    No reservations match the current manifest filters.
                                </td>
                            </tr>
                        ) : (
                            rows.map(function (row) {
                                const isSelected = selectedBookingId === row.id;
                                const isAccommodation =
                                    row.bookingType === 'ACCOMMODATION';
                                const typeBadge = getBookingTypeBadge(row.bookingType);

                                const fullName = [
                                    row.guestTitle,
                                    row.guestFirstName,
                                    row.guestLastName,
                                ]
                                    .filter(Boolean)
                                    .join(' ');

                                const isSettled =
                                    row.settlementStatus === 'SETTLED' ||
                                    row.settlementStatus === 'PAID';

                                return (
                                    <tr
                                        key={row.id}
                                        onClick={() => onSelectBooking(row.id)}
                                        className={`cursor-pointer transition-colors ${
                                            isSelected
                                                ? 'bg-[#fcf9f4] border-l-2 border-l-[#8e763b]'
                                                : !isAccommodation
                                                ? 'bg-[#faf8f4] hover:bg-[#f6f3ee]'
                                                : 'hover:bg-[#faf7f1]'
                                        }`}
                                    >
                                        {/* FOLIO REF */}
                                        <td className="py-4 px-4 align-top">
                                            <p className="text-xs font-mono font-semibold text-[#1f1e1d]">
                                                {row.bookingReference}
                                            </p>
                                            <div className="flex items-center gap-1.5 mt-1">
                                                <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#78756d]">
                                                    {row.sanctuaryCode}
                                                </span>
                                                <span
                                                    className={`text-[8.5px] font-mono uppercase tracking-[0.12em] px-1.5 py-0.5 border ${typeBadge.className}`}
                                                >
                                                    {typeBadge.label}
                                                </span>
                                            </div>
                                        </td>

                                        {/* PATRON / GUESTS */}
                                        <td className="py-4 px-4 align-top">
                                            <p className="text-[13px] font-medium text-[#1f1e1d] leading-snug">
                                                {fullName}
                                            </p>
                                            <p className="text-[11px] font-sans text-[#78756d] mt-1">
                                                {row.adultsCount}{' '}
                                                {row.adultsCount === 1 ? 'Adult' : 'Adults'},{' '}
                                                {row.childrenCount}{' '}
                                                {row.childrenCount === 1 ? 'Child' : 'Children'}
                                            </p>
                                        </td>

                                        {/* SUITE / ALLOCATION */}
                                        <td className="py-4 px-4 align-top">
                                            {isAccommodation ? (
                                                <>
                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                        <span className="text-xs font-medium text-[#1f1e1d]">
                                                            {row.unitCode}
                                                        </span>
                                                        <span
                                                            className={`text-[9px] font-mono uppercase tracking-widest px-1.5 py-0.5 border ${getHousekeepingBadgeClasses(
                                                                row.housekeepingStatus
                                                            )}`}
                                                        >
                                                            {row.housekeepingStatus}
                                                        </span>
                                                    </div>
                                                    <p className="text-[11px] font-sans text-[#78756d] mt-1">
                                                        {row.accommodationName}
                                                    </p>
                                                </>
                                            ) : (
                                                <>
                                                    <p className="text-xs font-medium text-[#1f1e1d]">
                                                        {row.accommodationName}
                                                    </p>
                                                    <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#8e763b] mt-1">
                                                        {row.bookingType === 'DINING_RESERVATION'
                                                            ? 'Table & Seating'
                                                            : 'Curated Activity'}
                                                    </p>
                                                </>
                                            )}
                                        </td>

                                        {/* DATES / SCHEDULE */}
                                        <td className="py-4 px-4 align-top whitespace-nowrap">
                                            <p className="text-xs font-medium text-[#1f1e1d]">
                                                {row.dateRangeDisplay}
                                            </p>
                                            <p className="text-[11px] font-sans text-[#78756d] mt-1">
                                                {isAccommodation
                                                    ? `${row.numberOfNights} ${
                                                          row.numberOfNights === 1
                                                              ? 'Night'
                                                              : 'Nights'
                                                      }`
                                                    : row.bookingType === 'DINING_RESERVATION'
                                                    ? 'Dining Reservation'
                                                    : 'Single-Day Charter'}
                                            </p>
                                        </td>

                                        {/* CURATED LINE ITEMS */}
                                        <td className="py-4 px-4 align-top">
                                            {row.lineItems.length === 0 ? (
                                                <span className="text-[11px] font-sans text-[#8c887f]">
                                                    —
                                                </span>
                                            ) : (
                                                <div className="flex flex-col items-start gap-1">
                                                    {row.lineItems.slice(0, 2).map(function (item) {
                                                        return (
                                                            <span
                                                                key={item.id}
                                                                className="text-[9px] font-mono uppercase tracking-widest px-2 py-0.5 bg-[#f6f1e4] border border-[#e8dfc8] text-[#6d5928]"
                                                            >
                                                                {item.title}
                                                            </span>
                                                        );
                                                    })}
                                                    {row.lineItems.length > 2 && (
                                                        <span className="text-[9.5px] font-mono text-[#78756d]">
                                                            +{row.lineItems.length - 2} more
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                        </td>

                                        {/* SETTLEMENT */}
                                        <td className="py-4 px-4 align-top whitespace-nowrap">
                                            <p className="text-xs font-semibold text-[#1f1e1d]">
                                                {row.grandTotalDisplay}
                                            </p>
                                            <p
                                                className={`text-[10px] font-mono uppercase tracking-[0.08em] mt-1 ${
                                                    isSettled ? 'text-[#2f6f4e]' : 'text-[#8e763b]'
                                                }`}
                                            >
                                                {row.settlementStatus} &bull; {row.balanceDueDisplay}
                                            </p>
                                        </td>

                                        {/* VIP TIER */}
                                        <td className="py-4 px-4 align-top whitespace-nowrap">
                                            <span
                                                className={`inline-block text-[9px] font-mono uppercase tracking-[0.12em] px-2 py-0.5 border ${getTierBadgeClasses(
                                                    row.sovereignTier
                                                )}`}
                                            >
                                                {row.sovereignTier}
                                            </span>
                                        </td>

                                        {/* ACTIONS */}
                                        <td className="py-4 px-4 align-top text-right whitespace-nowrap">
                                            <button
                                                type="button"
                                                onClick={function (e) {
                                                    e.stopPropagation();
                                                    onSelectBooking(row.id);
                                                }}
                                                className={`px-3 py-1.5 text-[10px] font-mono uppercase tracking-[0.14em] border transition-colors ${
                                                    isSelected
                                                        ? 'bg-[#1f1e1d] text-[#fcf9f4] border-[#1f1e1d]'
                                                        : 'bg-white text-[#1f1e1d] border-[#ded9ce] hover:border-[#1f1e1d]'
                                                }`}
                                            >
                                                {isSelected ? 'Inspecting' : 'Inspect'}
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination Footer */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 bg-[#fcf9f4] border-t border-[#e8e4dc]">
                <p className="text-xs font-sans text-[#55524b]">
                    Showing <span className="font-semibold text-[#1f1e1d]">{rows.length}</span> of{' '}
                    <span className="font-semibold text-[#1f1e1d]">{totalCount}</span> total active
                    folios
                </p>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        disabled={currentPage <= 1}
                        onClick={() => onPageChange && onPageChange(currentPage - 1)}
                        aria-label="Previous page"
                        className="px-2.5 py-1 border border-[#ded9ce] bg-white text-xs font-mono text-[#1f1e1d] disabled:opacity-40 hover:border-[#1f1e1d] transition-colors"
                    >
                        &lsaquo;
                    </button>
                    <span className="text-xs font-mono text-[#1f1e1d] px-2">
                        Page {currentPage} of {totalPages}
                    </span>
                    <button
                        type="button"
                        disabled={currentPage >= totalPages}
                        onClick={() => onPageChange && onPageChange(currentPage + 1)}
                        aria-label="Next page"
                        className="px-2.5 py-1 border border-[#ded9ce] bg-white text-xs font-mono text-[#1f1e1d] disabled:opacity-40 hover:border-[#1f1e1d] transition-colors"
                    >
                        &rsaquo;
                    </button>
                </div>
            </div>
        </section>
    );
}

export default ManifestTable;