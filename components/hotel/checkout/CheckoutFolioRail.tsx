'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { CurrencyCode, SovereignTier } from '@/app/generated/prisma/enums';
import {
    DateRangeCalendar,
    formatDateDisplay,
} from '@/components/ui/DateRangeCalendar';
import { formatTariff } from '@/lib/data/currencyCatalog';
import {
    hasBookedDateOverlap,
    type BookedDateRange,
} from '@/lib/utils/availability';

// ============================================================================
// 1. DATA CONTRACTS
// ============================================================================

export interface SelectedFolioAddOn {
    id: string;
    title: string;
    basePricePerPerson: number;
    extrasTotal: number;
    kind: 'EXPERIENCE' | 'DINING_RESERVATION';
    scheduledDate: string;
}

export interface FolioHostLiaison {
    name: string;
    roleTitle: string;
    estateLocation: string;
    phoneDisplay: string;
    phoneTel: string;
    email: string;
    avatarUrl: string;
}

export interface CheckoutFolioRailProps {
    suiteName: string;
    suiteCategoryLabel: string;
    suiteHeroImageUrl: string;
    sanctuaryName: string;
    currency: CurrencyCode | string;
    checkInDate: string | null;
    checkOutDate: string | null;
    bookedRanges?: BookedDateRange[];
    nightsCount: number;
    guestsCount: number;
    maxGuests?: number;
    nightlyRate: number;
    cleaningFee?: number | null;
    selectedAddOns: SelectedFolioAddOn[];
    sovereignTier?: SovereignTier;
    isAuthenticated: boolean;
    taxRatePercent: number;
    cityTaxPerGuest: number;
    hostLiaison: FolioHostLiaison;
    onApplyDates: (range: { checkIn: string; checkOut: string; nights: number }) => void;
    onGuestsChange: (nextGuests: number) => void;
    isSubmitting: boolean;
    canSubmit: boolean;
    submitError: string | null;
}

// ============================================================================
// 2. HELPERS
// ============================================================================

function getSovereignDiscountPercent(
    tier?: SovereignTier,
    isAuthenticated?: boolean
): number {
    if (!isAuthenticated) return 0;
    switch (tier) {
        case SovereignTier.IMPERIAL_HONORARY:
            return 20;
        case SovereignTier.SOVEREIGN_KEY:
            return 15;
        case SovereignTier.EXPLORER:
            return 10;
        default:
            return 0;
    }
}

// ============================================================================
// 3. COMPONENT
// ============================================================================

export function CheckoutFolioRail({
    suiteName,
    suiteCategoryLabel,
    suiteHeroImageUrl,
    sanctuaryName,
    currency,
    checkInDate,
    checkOutDate,
    bookedRanges = [],
    nightsCount,
    guestsCount,
    maxGuests = 8,
    nightlyRate,
    cleaningFee = null,
    selectedAddOns,
    sovereignTier,
    isAuthenticated,
    taxRatePercent,
    cityTaxPerGuest,
    hostLiaison,
    onApplyDates,
    onGuestsChange,
    isSubmitting,
    canSubmit,
    submitError,
}: CheckoutFolioRailProps) {
    const [isCalendarOpen, setIsCalendarOpen] = useState<boolean>(false);

    const effectiveNights = Math.max(1, nightsCount);
    const accommodationSubtotal = nightlyRate * effectiveNights;

    const addOnsSubtotal = selectedAddOns.reduce(function (sum, item) {
        return sum + item.basePricePerPerson * guestsCount + item.extrasTotal;
    }, 0);

    const discountPercent = getSovereignDiscountPercent(sovereignTier, isAuthenticated);
    const discountAmount = Math.round(((accommodationSubtotal + addOnsSubtotal) * discountPercent) / 100);

    const cleaningFeeAmount = cleaningFee && cleaningFee > 0 ? Math.round(cleaningFee) : 0;
    const cityTaxTotal = Math.round(cityTaxPerGuest * guestsCount * effectiveNights);

    const taxableBase = accommodationSubtotal + addOnsSubtotal + cleaningFeeAmount - discountAmount;
    const vatAmount = Math.round((taxableBase * taxRatePercent) / 100);
    const grandTotal = taxableBase + vatAmount + cityTaxTotal;

    const hasConflict = Boolean(
        checkInDate &&
        checkOutDate &&
        hasBookedDateOverlap(checkInDate, checkOutDate, bookedRanges)
    );

    return (
        <aside className="lg:sticky lg:top-4 space-y-3">
            {/* ============================================================== */}
            {/* MAIN FOLIO LEDGER CARD                                         */}
            {/* ============================================================== */}
            <div className="bg-white border border-[#e8e4dc]">
                {/* Compact Hero Image with Gradient Overlay */}
                <div className="relative h-60 w-full overflow-hidden bg-[#1f1e1d]">
                    <Image
                        src={`/accommodations${suiteHeroImageUrl}`}
                        alt={suiteName}
                        fill
                        sizes="(max-width: 1024px) 100vw, 420px"
                        className="object-cover"
                    />
                    <div
                        className="absolute inset-0 bg-linear-to-t from-[#1f1e1d]/90 via-[#1f1e1d]/30 to-transparent"
                        aria-hidden="true"
                    />
                    <div className="absolute bottom-3 left-4 right-4 text-[#fcf9f4]">
                        <span className="inline-block px-1.5 py-0.5 bg-[#8e763b] text-[#fcf9f4] text-[9px] font-mono uppercase tracking-[0.18em]">
                            {suiteCategoryLabel}
                        </span>
                        <h3 className="font-serif text-lg leading-tight mt-1 truncate">
                            {suiteName}
                        </h3>
                        <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#fcf9f4]/75">
                            {sanctuaryName}
                        </p>
                    </div>
                </div>

                {/* Sanctuary Dates, Stay Duration & Party Stepper */}
                <div className="relative p-3.5 border-b border-[#e8e4dc] bg-[#fcf9f4] space-y-2">
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#8e763b]">
                            Sanctuary Dates
                        </span>
                        <button
                            type="button"
                            onClick={function () {
                                setIsCalendarOpen(function (prev) {
                                    return !prev;
                                });
                            }}
                            className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#1f1e1d] underline underline-offset-4 hover:text-[#8e763b] cursor-pointer"
                        >
                            {nightsCount > 0 ? `${nightsCount} Nights Stay` : 'Select Dates'}
                        </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 bg-white border border-[#e8e4dc] px-3 py-2">
                        <div>
                            <span className="block text-[9px] font-mono uppercase tracking-[0.16em] text-[#8c867c]">
                                Arrival
                            </span>
                            <span className="text-xs font-medium text-[#1f1e1d] block">
                                {formatDateDisplay(checkInDate)}
                            </span>
                        </div>
                        <div className="border-l border-[#e8e4dc] pl-2.5">
                            <span className="block text-[9px] font-mono uppercase tracking-[0.16em] text-[#8c867c]">
                                Departure
                            </span>
                            <span className="text-xs font-medium text-[#1f1e1d] block">
                                {formatDateDisplay(checkOutDate)}
                            </span>
                        </div>
                    </div>

                    {/* Updatable Patrons / Guests Stepper */}
                    <div className="flex items-center justify-between bg-white border border-[#e8e4dc] px-3 py-1.5">
                        <div>
                            <span className="block text-[9px] font-mono uppercase tracking-[0.16em] text-[#8c867c]">
                                Party Complement
                            </span>
                            <span className="text-xs font-medium text-[#1f1e1d] block">
                                {guestsCount} {guestsCount === 1 ? 'Patron' : 'Patrons'}
                            </span>
                        </div>

                        <div className="inline-flex items-center border border-[#e8e4dc] bg-[#f6f3ee]">
                            <button
                                type="button"
                                aria-label="Decrease guests"
                                disabled={guestsCount <= 1}
                                onClick={function () {
                                    onGuestsChange(Math.max(1, guestsCount - 1));
                                }}
                                className="w-7 h-7 flex items-center justify-center text-sm text-[#1f1e1d] hover:bg-[#e8e4dc]/60 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                            >
                                −
                            </button>
                            <span className="w-7 text-center text-xs font-mono text-[#1f1e1d]">
                                {guestsCount}
                            </span>
                            <button
                                type="button"
                                aria-label="Increase guests"
                                disabled={guestsCount >= maxGuests}
                                onClick={function () {
                                    onGuestsChange(Math.min(maxGuests, guestsCount + 1));
                                }}
                                className="w-7 h-7 flex items-center justify-center text-sm text-[#1f1e1d] hover:bg-[#e8e4dc]/60 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                            >
                                +
                            </button>
                        </div>
                    </div>

                    {isCalendarOpen && (
                        <div className="absolute right-0 top-full mt-2 z-50">
                            <DateRangeCalendar
                                isOpen={isCalendarOpen}
                                onClose={function () {
                                    setIsCalendarOpen(false);
                                }}
                                checkIn={checkInDate}
                                checkOut={checkOutDate}
                                bookedRanges={bookedRanges}
                                onApplyDates={onApplyDates}
                            />
                        </div>
                    )}
                </div>

                {/* Itemized Ledger */}
                <div className="p-4 space-y-3">
                    <div className="space-y-1.5 text-xs">
                        <div className="flex items-center justify-between text-[#1f1e1d]">
                            <span>
                                Residence Tariff ({effectiveNights}{' '}
                                {effectiveNights === 1 ? 'night' : 'nights'})
                            </span>
                            <span className="font-mono">
                                {formatTariff(accommodationSubtotal, currency)}
                            </span>
                        </div>

                        {selectedAddOns.map(function (addon) {
                            const lineTotal =
                                addon.basePricePerPerson * guestsCount + addon.extrasTotal;
                            return (
                                <div
                                    key={addon.id}
                                    className="flex items-center justify-between text-[#636059]"
                                >
                                    <span className="truncate pr-3">{addon.title}</span>
                                    <span className="font-mono shrink-0">
                                        {lineTotal === 0 && addon.kind === 'DINING_RESERVATION'
                                            ? 'À la carte'
                                            : formatTariff(lineTotal, currency)}
                                    </span>
                                </div>
                            );
                        })}

                        {discountAmount > 0 && (
                            <div className="flex items-center justify-between text-[#8e763b]">
                                <span>Sovereign Courtesy ({discountPercent}%)</span>
                                <span className="font-mono">
                                    −{formatTariff(discountAmount, currency)}
                                </span>
                            </div>
                        )}

                        {cleaningFeeAmount > 0 && (
                            <div className="flex items-center justify-between text-[#636059]">
                                <span>Sanctuary Preparation Fee</span>
                                <span className="font-mono">
                                    {formatTariff(cleaningFeeAmount, currency)}
                                </span>
                            </div>
                        )}

                        <div className="flex items-center justify-between text-[#636059]">
                            <span>VAT &amp; Estate Service ({taxRatePercent}%)</span>
                            <span className="font-mono">
                                {formatTariff(vatAmount, currency)}
                            </span>
                        </div>

                        {cityTaxTotal > 0 && (
                            <div className="flex items-center justify-between text-[#636059]">
                                <span>
                                    Municipal City Tax ({guestsCount} × {effectiveNights}{' '}
                                    {effectiveNights === 1 ? 'night' : 'nights'})
                                </span>
                                <span className="font-mono">
                                    {formatTariff(cityTaxTotal, currency)}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Grand Total */}
                    <div className="pt-2.5 border-t border-[#e8e4dc] flex items-end justify-between gap-4">
                        <div>
                            <span className="block text-[9px] font-mono uppercase tracking-[0.2em] text-[#8e763b]">
                                Total Sovereign Investment
                            </span>
                            <span className="text-[11px] text-[#78756e]">
                                {guestsCount} {guestsCount === 1 ? 'Patron' : 'Patrons'} •{' '}
                                {currency}
                            </span>
                        </div>
                        <span className="font-serif text-xl text-[#1f1e1d]">
                            {formatTariff(grandTotal, currency)}
                        </span>
                    </div>

                    {/* Conflict Advisory */}
                    {hasConflict && (
                        <div
                            role="alert"
                            className="p-2.5 bg-[#fdf3f2] border border-[#d9a39f] text-[11px] text-[#8f2d27]"
                        >
                            Selected dates overlap an existing reservation for this sanctuary category. Please adjust your stay horizon above.
                        </div>
                    )}

                    {/* Error Banner */}
                    {submitError && (
                        <div
                            role="alert"
                            className="p-2.5 bg-[#fdf3f2] border border-[#d9a39f] text-[11px] text-[#8f2d27]"
                        >
                            {submitError}
                        </div>
                    )}

                    {/* Primary Ratification CTA */}
                    <button
                        type="submit"
                        disabled={!canSubmit || isSubmitting || hasConflict}
                        className="w-full h-10 bg-[#1f1e1d] hover:bg-[#33312f] disabled:bg-[#c5bfb4] text-[#fcf9f4] text-[11px] font-mono uppercase tracking-[0.2em] transition-colors cursor-pointer disabled:cursor-not-allowed"
                    >
                        {isSubmitting
                            ? 'Ratifying Sovereign Folio...'
                            : 'Confirm & Ratify Reservation'}
                    </button>

                    {/* 3-Point Guarantee Box */}
                    <div className="p-2.5 bg-[#f6f3ee] border border-[#e8e4dc] space-y-1 text-[10px] text-[#636059]">
                        <div className="flex items-center gap-2">
                            <span className="text-[#8e763b]">✦</span>
                            <span>256-Bit Encrypted Folio &amp; Key Issuance</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="text-[#8e763b]">✦</span>
                            <span>No Immediate Charge • Settled at Departure</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="text-[#8e763b]">✦</span>
                            <span>Complimentary Modification up to 7 Days Prior</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* ============================================================== */}
            {/* PATRON HOST ON DUTY CARD                                       */}
            {/* ============================================================== */}
            <div className="bg-white border border-[#e8e4dc] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                    <span className="text-[9px] font-mono uppercase tracking-[0.2em] text-[#8e763b]">
                        Patron Host on Duty
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[9px] font-mono uppercase tracking-[0.14em] text-[#636059]">
                        <span
                            className="w-1.5 h-1.5 rounded-full bg-emerald-600"
                            aria-hidden="true"
                        />
                        <span>Available</span>
                    </span>
                </div>

                <div className="flex items-center gap-3">
                    <div className="relative w-10 h-10 overflow-hidden bg-[#f6f3ee] border border-[#e8e4dc] shrink-0">
                        <Image
                            src={hostLiaison.avatarUrl}
                            alt={hostLiaison.name}
                            fill
                            sizes="40px"
                            className="object-cover"
                        />
                    </div>
                    <div className="min-w-0">
                        <p className="font-serif text-sm text-[#1f1e1d] truncate">
                            {hostLiaison.name}
                        </p>
                        <p className="text-[9px] font-mono uppercase tracking-[0.14em] text-[#78756e] truncate">
                            {hostLiaison.roleTitle}
                        </p>
                        <p className="text-[10px] text-[#636059] truncate">
                            {hostLiaison.estateLocation}
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                    <a
                        href={`tel:${hostLiaison.phoneTel}`}
                        className="h-8 flex items-center justify-center bg-[#f6f3ee] border border-[#e8e4dc] hover:border-[#8e763b] text-[10px] font-mono uppercase tracking-[0.16em] text-[#1f1e1d] transition-colors"
                    >
                        Direct Call
                    </a>
                    <a
                        href={`mailto:${hostLiaison.email}`}
                        className="h-8 flex items-center justify-center bg-[#f6f3ee] border border-[#e8e4dc] hover:border-[#8e763b] text-[10px] font-mono uppercase tracking-[0.16em] text-[#1f1e1d] transition-colors"
                    >
                        Message Desk
                    </a>
                </div>
            </div>
        </aside>
    );
}

export default CheckoutFolioRail;