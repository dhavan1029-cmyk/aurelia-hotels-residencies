'use client';

import React from 'react';
import Image from 'next/image';
import { SettlementAccountMode } from './ExperienceCheckoutHeader';

// ============================================================================
// 1. TYPE CONTRACTS & VIEW MODELS
// ============================================================================

export interface SelectedProvisionSummary {
    id: string;
    title: string;
    price: number;
}

export interface ExperienceFolioRailProps {
    bookingType?: 'EXPERIENCE' | 'DINING_RESERVATION';
    experienceTitle?: string;
    categoryLabel?: string; // e.g. "FLAGSHIP MARITIME CHARTER" or "MICHELIN DINING"
    imageUrl?: string;
    durationLabel?: string; // e.g. "4 HOURS" or "2 HOURS"
    vesselBerth?: string; // e.g. "Sanctuary Positano • Pontoon Dock 01" or "Ristorante Il Belvedere"
    departureTimeDisplay?: string; // e.g. "Wed 28 Oct • 08:30 AM Sunrise"
    commanderName?: string; // e.g. "Capitano Matteo Rossi" or "Head Sommelier Roberto Donati"
    basePrice: number; // e.g. 1850 or 0
    guestsCount: number;
    selectedProvisions: SelectedProvisionSummary[];
    membershipTierLabel?: string; // e.g. "Sovereign Key"
    courtesyDiscountPercent?: number; // e.g. 15
    settlementMode: SettlementAccountMode;
    roomUnitNumber?: string; // e.g. "402"
    conciergePhoneDisplay?: string;
    conciergePhoneTel?: string;
    currencySymbol?: string;
    onConfirm: () => void;
    isSubmitting?: boolean;
    disabled?: boolean;
}

function isMaritimeLabel(categoryLabel: string): boolean {
    const normalized = categoryLabel.toLowerCase();
    return (
        normalized.includes('maritime') ||
        normalized.includes('marine') ||
        normalized.includes('yacht') ||
        normalized.includes('nautical') ||
        normalized.includes('sail') ||
        normalized.includes('riva') ||
        normalized.includes('cruise')
    );
}

// ============================================================================
// 2. EXPERIENCE & DINING STICKY FOLIO RAIL COMPONENT
// ============================================================================

export function ExperienceFolioRail({
    bookingType = 'EXPERIENCE',
    experienceTitle = 'Private Riva Aquarama Faraglioni & Capri Expedition',
    categoryLabel = 'CURATED SANCTUARY EXPERIENCE',
    imageUrl = 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1200&q=80',
    durationLabel = '4 HOURS',
    vesselBerth = 'Sanctuary Private Concierge',
    departureTimeDisplay = 'Wed 28 Oct • 08:30 AM',
    commanderName = 'Sanctuary Liaison',
    basePrice = 1850,
    guestsCount = 2,
    selectedProvisions = [],
    membershipTierLabel = 'Sovereign Key',
    courtesyDiscountPercent = 15,
    settlementMode = 'INSCRIBE_ROOM_FOLIO',
    roomUnitNumber = '402',
    conciergePhoneDisplay = '+39 089 875 111',
    conciergePhoneTel = '+39089875111',
    currencySymbol = '€',
    onConfirm,
    isSubmitting = false,
    disabled = false,
}: ExperienceFolioRailProps) {
    const isDining = bookingType === 'DINING_RESERVATION';
    const isMaritime = !isDining && isMaritimeLabel(categoryLabel);

    // ------------------------------------------------------------------------
    // TARIFF COMPUTATIONS
    // ------------------------------------------------------------------------
    const provisionsSubtotal = selectedProvisions.reduce(function (sum, item) {
        return sum + item.price;
    }, 0);

    const grossSubtotal = basePrice + provisionsSubtotal;

    const isSovereignActive = courtesyDiscountPercent > 0 && grossSubtotal > 0;
    const discountAmount = isSovereignActive
        ? (grossSubtotal * courtesyDiscountPercent) / 100
        : 0;

    const netEstimatedTotal = Math.max(0, grossSubtotal - discountAmount);
    const isInscribeMode = settlementMode === 'INSCRIBE_ROOM_FOLIO';

    return (
        <aside
            aria-labelledby="folio-ledger-heading"
            className="w-full space-y-6 lg:sticky lg:top-28 transition-all"
        >
            {/* Master Card Enclave */}
            <div className="bg-[#fcf9f4] border border-[#e8e4dc] shadow-[0_4px_24px_rgba(31,30,29,0.04)] overflow-hidden">
                {/* 1. Vessel / Dining Room / Experience Banner Image */}
                <div className="relative aspect-16/10 w-full bg-[#1f1e1d] overflow-hidden">
                    <Image
                        src={`/experiencesAndDiningVenues${imageUrl}`}
                        alt={experienceTitle}
                        fill
                        className="object-cover opacity-90 transition-transform duration-700 hover:scale-105"
                        sizes="(max-width: 1024px) 100vw, 420px"
                        priority
                    />
                    <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/35 to-black/10" />

                    {/* Top Duration Badge */}
                    <div className="absolute top-4 right-4 bg-[#1f1e1d]/90 backdrop-blur-xs border border-white/20 text-[#fcf9f4] text-[9px] font-mono tracking-[0.22em] uppercase px-2.5 py-1">
                        {durationLabel}
                    </div>

                    {/* Bottom Title Lockup */}
                    <div className="absolute bottom-4 left-4 right-4 text-white space-y-1">
                        <span className="text-[9px] font-mono tracking-[0.24em] uppercase text-[#bfa76f] font-semibold block">
                            {categoryLabel}
                        </span>
                        <h3 className="font-serif text-lg leading-tight text-[#fcf9f4] font-normal">
                            {experienceTitle}
                        </h3>
                    </div>
                </div>

                {/* 2. Operational Location & Host Metadata */}
                <div className="p-5 lg:p-6 border-b border-[#e8e4dc] bg-white space-y-3.5 text-xs text-[#52504b]">
                    {/* Location / Berth / Dining Room */}
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2 text-[#716f6a]">
                            <svg className="w-3.5 h-3.5 text-[#8e763b] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="1.5" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                            </svg>
                            <span className="font-mono text-[10px] tracking-[0.16em] uppercase">
                                {isDining ? 'Dining Room' : isMaritime ? 'Vessel Berth' : 'Sanctuary'}
                            </span>
                        </div>
                        <span className="font-sans font-medium text-[#1f1e1d] text-right">
                            {vesselBerth}
                        </span>
                    </div>

                    {/* Departure / Seating / Session Slot */}
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2 text-[#716f6a]">
                            <svg className="w-3.5 h-3.5 text-[#8e763b] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="1.5" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span className="font-mono text-[10px] tracking-[0.16em] uppercase">
                                {isDining ? 'Seating' : isMaritime ? 'Departure' : 'Session'}
                            </span>
                        </div>
                        <span className="font-sans font-medium text-[#1f1e1d] text-right">
                            {departureTimeDisplay}
                        </span>
                    </div>

                    {/* Commander / Sommelier / Liaison on Duty */}
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2 text-[#716f6a]">
                            <svg className="w-3.5 h-3.5 text-[#8e763b] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="1.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                            <span className="font-mono text-[10px] tracking-[0.16em] uppercase">
                                {isDining ? 'Host / Sommelier' : isMaritime ? 'Commander' : 'Liaison'}
                            </span>
                        </div>
                        <span className="font-sans font-medium text-[#1f1e1d] text-right">
                            {commanderName}
                        </span>
                    </div>
                </div>

                {/* 3. Transparent Tariff Ledger */}
                <div className="p-5 lg:p-6 space-y-4 bg-[#fcf9f4]">
                    <span id="folio-ledger-heading" className="text-[10px] font-mono tracking-[0.24em] uppercase text-[#716f6a] block">
                        SETTLEMENT SPECIFICATION
                    </span>

                    <div className="space-y-3 font-mono text-xs">
                        {/* Base Tariff */}
                        <div className="flex items-center justify-between text-[#1f1e1d]">
                            <span className="text-[#52504b] font-sans">
                                {isDining
                                    ? `Table Reservation (${guestsCount} ${guestsCount === 1 ? 'Cover' : 'Covers'})`
                                    : isMaritime
                                    ? `Charter Base Tariff (${guestsCount} ${guestsCount === 1 ? 'Guest' : 'Guests'})`
                                    : `Experience Tariff (${guestsCount} ${guestsCount === 1 ? 'Guest' : 'Guests'})`}
                            </span>
                            <span className="font-semibold">
                                {isDining && basePrice === 0 ? (
                                    <span className="text-[10px] font-mono tracking-[0.16em] text-[#8e763b] uppercase">
                                        À LA CARTE
                                    </span>
                                ) : (
                                    <>
                                        {currencySymbol}
                                        {basePrice.toFixed(2)}
                                    </>
                                )}
                            </span>
                        </div>

                        {/* Selected Provisions / Cellar Add-Ons Line Items */}
                        {selectedProvisions.map(function (provision) {
                            return (
                                <div
                                    key={provision.id}
                                    className="flex items-start justify-between gap-2 text-[#1f1e1d]"
                                >
                                    <span className="text-[#716f6a] font-sans truncate pr-2">
                                        + {provision.title}
                                    </span>
                                    <span className="font-semibold shrink-0">
                                        +{currencySymbol}
                                        {provision.price.toFixed(2)}
                                    </span>
                                </div>
                            );
                        })}

                        {/* Sovereign Key Courtesy Discount */}
                        {isSovereignActive && (
                            <div className="flex items-start justify-between gap-2 text-[#8e763b] bg-[#f4ece1]/60 px-2 py-1.5 border border-[#bfa76f]/30">
                                <div className="space-y-0.5">
                                    <span className="block font-sans font-medium text-[11px]">
                                        ✦ {membershipTierLabel} Privilege (-{courtesyDiscountPercent}%)
                                    </span>
                                    <span className="block text-[9px] uppercase tracking-wider text-[#8e763b]/80">
                                        Courtesy Deduction
                                    </span>
                                </div>
                                <span className="font-semibold text-right">
                                    -{currencySymbol}
                                    {discountAmount.toFixed(2)}
                                </span>
                            </div>
                        )}

                        {/* Ecological Seal & Service Surcharge */}
                        <div className="flex items-center justify-between text-[11px] text-[#716f6a] border-t border-[#e8e4dc]/70 pt-2.5">
                            <span className="font-sans">
                                {isDining
                                    ? 'Sanctuary Table & Sommelier Service'
                                    : isMaritime
                                    ? 'Ecological Seal & Port Marine Surcharge'
                                    : 'Ecological Seal & Private Liaison Service'}
                            </span>
                            <span className="font-mono text-[#8e763b] uppercase">INCLUDED</span>
                        </div>

                        {/* Total Estimated Folio */}
                        <div className="pt-3 border-t border-[#1f1e1d]/20 flex items-baseline justify-between">
                            <div>
                                <span className="text-[10px] font-mono tracking-[0.2em] uppercase text-[#716f6a] block">
                                    {isInscribeMode ? 'TOTAL ESTIMATED FOLIO' : 'GUARANTEE TOTAL'}
                                </span>
                                <span className="text-[10px] text-[#716f6a] font-sans">
                                    {isInscribeMode
                                        ? 'Zero vat surcharges applied to stay folio'
                                        : isDining
                                        ? 'Direct table holding guarantee'
                                        : 'Direct corporate card authorization'}
                                </span>
                            </div>
                            <span className="font-serif text-2xl font-normal text-[#1f1e1d]">
                                {currencySymbol}
                                {netEstimatedTotal.toFixed(2)}
                            </span>
                        </div>
                    </div>

                    {/* 4. Primary Inscription CTA */}
                    <div className="pt-2">
                        <button
                            type="button"
                            onClick={onConfirm}
                            disabled={disabled || isSubmitting}
                            className="w-full bg-[#1f1e1d] hover:bg-[#34322e] disabled:opacity-50 text-[#fcf9f4] py-4 px-6 text-xs font-mono tracking-[0.22em] uppercase flex items-center justify-center gap-2.5 transition-all shadow-[0_4px_16px_rgba(31,30,29,0.15)] focus:outline-none cursor-pointer"
                        >
                            {isSubmitting ? (
                                <>
                                    <span className="w-2 h-2 rounded-full bg-[#bfa76f] animate-ping" />
                                    <span>INSCRIBING FOLIO...</span>
                                </>
                            ) : isInscribeMode ? (
                                <>
                                    <svg className="w-4 h-4 text-[#bfa76f]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="1.5" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                    </svg>
                                    <span>CONFIRM &amp; INSCRIBE TO ROOM {roomUnitNumber}</span>
                                </>
                            ) : (
                                <>
                                    <svg className="w-4 h-4 text-[#bfa76f]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="1.5" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                    </svg>
                                    <span>
                                        {isDining ? 'RATIFY TABLE RESERVATION' : 'RATIFY DIPLOMATIC GUARANTEE'}
                                    </span>
                                </>
                            )}
                        </button>
                    </div>

                    {/* Direct Concierge Desk Assistance Link */}
                    <div className="pt-2 text-center">
                        <a
                            href={`tel:${conciergePhoneTel}`}
                            className="inline-flex items-center gap-2 text-[11px] text-[#716f6a] hover:text-[#8e763b] transition-colors"
                        >
                            <svg className="w-3.5 h-3.5 text-[#8e763b]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="1.5" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                            </svg>
                            <span>Direct Concierge Desk:</span>
                            <span className="font-mono font-medium text-[#1f1e1d]">{conciergePhoneDisplay}</span>
                        </a>
                        <p className="text-[10px] text-[#a4a199] mt-0.5">
                            {isDining
                                ? `Extension ${roomUnitNumber} connects straight to Maître d' & Sommelier Desk`
                                : isMaritime
                                ? `Extension ${roomUnitNumber} connects straight to Harbor Pier Master`
                                : `Extension ${roomUnitNumber} connects straight to Sanctuary Concierge Desk`}
                        </p>
                    </div>
                </div>
            </div>

            {/* Swiss FADP Diplomatic Seal Box */}
            <div className="bg-[#ede8df]/50 border border-[#e8e4dc] p-4 flex items-start gap-3 text-xs text-[#716f6a]">
                <div className="w-5 h-5 border border-[#8e763b] flex items-center justify-center shrink-0 bg-white">
                    <span className="text-[10px] text-[#8e763b] font-bold">🛡</span>
                </div>
                <div className="space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono tracking-[0.2em] uppercase font-semibold text-[#1f1e1d]">
                            SWISS FADP DIPLOMATIC SEAL
                        </span>
                        <span className="text-[9px] font-mono text-[#8e763b]">256-BIT ENCLAVE</span>
                    </div>
                    <p className="text-[11px] leading-relaxed">
                        Immediate Majordomo notification sent to your Sanctuary Concierge Tablet upon ledger stamp.
                    </p>
                </div>
            </div>

            {/* Live Sanctuary / Gastronomic / Maritime Telemetry Strip */}
            <div className="bg-[#f6f3ee] border border-[#e8e4dc] p-4 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5">
                    <span className="text-base text-[#8e763b]">{isMaritime ? '♒' : '✦'}</span>
                    <div>
                        <span className="text-[9px] font-mono tracking-[0.2em] uppercase text-[#716f6a] block">
                            {isDining
                                ? 'GASTRONOMIC & CELLAR TELEMETRY'
                                : isMaritime
                                ? 'MARITIME WEATHER TELEMETRY'
                                : 'SANCTUARY CONDITIONS'}
                        </span>
                        <span className="text-[11px] font-medium text-[#1f1e1d]">
                            {isDining
                                ? 'Evening Service • Sommelier Vault Active'
                                : isMaritime
                                ? 'Tyrrhenian Sea Swell 0.2m • S-SW Wind 4 knots'
                                : 'Private Enclave • Bespoke Staging Ready'}
                        </span>
                    </div>
                </div>
                <span className="text-[11px] font-mono text-[#8e763b] font-semibold shrink-0">
                    {isDining ? 'Cellar 13°C' : isMaritime ? 'Water 22°C' : '24/7 Liaison'}
                </span>
            </div>
        </aside>
    );
}

export default ExperienceFolioRail;