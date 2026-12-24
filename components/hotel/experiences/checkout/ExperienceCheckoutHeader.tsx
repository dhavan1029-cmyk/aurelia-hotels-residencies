import React from 'react';
import Link from 'next/link';
import Image from 'next/image';

// ============================================================================
// 1. TYPE CONTRACTS & VIEW MODELS
// ============================================================================

export type ExperienceCheckoutStep = 'encounter' | 'logistics' | 'guarantee';

export interface ExperienceCheckoutHeaderProps {
    currentStep?: ExperienceCheckoutStep;
    majordomoHotline?: string;
    majordomoHotlineDisplay?: string;
    sanctuarySlug?: string;
    accountAvatarUrl?: string;
    patronName?: string;
}

export interface ActiveStayFolioInfo {
    folioNumber: string; // e.g. "AUR-2026-8829"
    patronName: string; // e.g. "Julian Vane"
    suiteTitle: string; // e.g. "Azure Master Ocean Suite 402"
    roomUnitNumber: string; // e.g. "402"
    membershipTierLabel: string; // e.g. "PATRON SOVEREIGN KEY"
    courtesyDiscountPercent: number; // e.g. 15
    checkInIso: string; // e.g. "2026-10-24"
    checkOutIso: string; // e.g. "2026-10-31"
    checkInDateDisplay?: string; // e.g. "24 Oct 2026"
    checkOutDateDisplay?: string; // e.g. "31 Oct 2026"
}

export type SettlementAccountMode = 'INSCRIBE_ROOM_FOLIO' | 'STANDALONE_CARD';

export interface StayFolioDetectionBannerProps {
    activeStay?: ActiveStayFolioInfo | null;
    eligibleStays?: ActiveStayFolioInfo[];
    selectedFolioNumber?: string;
    onSelectStay?: (folioNumber: string) => void;
    selectedMode: SettlementAccountMode;
    onSelectMode?: (mode: SettlementAccountMode) => void;
    disabled?: boolean;
}

// ============================================================================
// 2. EXPERIENCE CHECKOUT HEADER (Pure Server / Lightweight Component)
// ============================================================================

export function ExperienceCheckoutHeader({
    majordomoHotline = '+39089875111',
    majordomoHotlineDisplay = '+39 089 875 111',
    sanctuarySlug = 'sanctuary-positano',
    patronName = 'Julian Vane',
}: ExperienceCheckoutHeaderProps) {
    return (
        <header className="w-full bg-[#fcf9f4]/95 backdrop-blur-md border-b border-[#e8e4dc] sticky top-0 z-30">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
                {/* Left: Brand Wordmark */}
                <div className="flex items-center gap-6 shrink-0">
                    <Link
                        href={`/experiences?sanctuary=${encodeURIComponent(sanctuarySlug)}`}
                        className="group flex flex-col focus:outline-none"
                        aria-label="Return to Curated Experiences"
                    >
                        <Image
                            src="/aurelia-logo-light.png"
                            alt="Aurelia Hotels & Residences"
                            width={200}
                            height={65}
                        />
                    </Link>
                </div>

                {/* Right: Majordomo Telephone & Patron Profile */}
                <div className="flex items-center gap-3.5 shrink-0">
                    <a
                        href={`tel:${majordomoHotline}`}
                        className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 border border-[#e8e4dc] bg-[#f6f3ee] hover:border-[#8e763b] text-[#1f1e1d] text-[10px] font-mono tracking-[0.16em] uppercase transition-colors"
                        title="Direct Majordomo Hotline"
                    >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#8e763b] animate-pulse" />
                        <span className="text-[#78756d]">MAJORDOMO:</span>
                        <span className="font-semibold text-[#1f1e1d]">
                            {majordomoHotlineDisplay}
                        </span>
                    </a>

                    <Link
                        href="/profile"
                        className="inline-flex items-center gap-2 px-3.5 py-2 border border-[#1f1e1d] bg-[#1f1e1d] hover:bg-[#2e2d2a] text-[#fcf9f4] text-[10px] font-sans font-semibold uppercase tracking-[0.18em] transition-colors"
                        aria-label={`Logged in as ${patronName}`}
                        title={`Sovereign Patron: ${patronName}`}
                    >
                        <span>DOSSIER</span>
                    </Link>
                </div>
            </div>
        </header>
    );
}

// ============================================================================
// 3. STAY FOLIO DETECTION BANNER (Interactive Leaf-Client / Controlled)
// ============================================================================

export function StayFolioDetectionBanner({
    activeStay,
    eligibleStays = [],
    selectedFolioNumber,
    onSelectStay,
    selectedMode,
    onSelectMode,
    disabled = false,
}: StayFolioDetectionBannerProps) {
    const staysList =
        eligibleStays.length > 0
            ? eligibleStays
            : activeStay
            ? [activeStay]
            : [];

    const resolvedStay =
        staysList.find(function (s) {
            return s.folioNumber === selectedFolioNumber;
        }) ||
        staysList[0] ||
        null;

    const hasActiveStay = Boolean(resolvedStay && resolvedStay.folioNumber);
    const hasMultipleStays = staysList.length > 1;

    return (
        <section
            aria-labelledby="settlement-account-heading"
            className="w-full bg-[#f6f3ee] border border-[#e8e4dc] p-6 lg:p-7 space-y-5 transition-all"
        >
            {/* Top Status Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#e8e4dc]/70 pb-4">
                <div className="flex items-center gap-2.5">
                    {/* Golden Verified Shield Icon */}
                    <div className="w-6 h-6 border border-[#bfa76f] bg-[#fcf9f4] flex items-center justify-center shrink-0">
                        <svg className="w-3.5 h-3.5 text-[#8e763b]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                        </svg>
                    </div>

                    <div>
                        <span id="settlement-account-heading" className="text-[10px] font-mono tracking-[0.24em] uppercase text-[#716f6a] block">
                            {hasActiveStay
                                ? hasMultipleStays
                                    ? `${staysList.length} ELIGIBLE SANCTUARY FOLIOS DETECTED`
                                    : 'SOVEREIGN FOLIO DETECTED'
                                : 'SETTLEMENT PROTOCOL'}
                        </span>
                        <h2 className="font-serif text-base sm:text-lg text-[#1f1e1d] font-normal leading-snug">
                            {hasActiveStay ? (
                                <>
                                    Folio <span className="font-mono font-medium text-[#8e763b]">#{resolvedStay?.folioNumber}</span> • {resolvedStay?.patronName} ({resolvedStay?.suiteTitle})
                                </>
                            ) : (
                                'Direct Settlement & Diplomatic Reservation Guarantee'
                            )}
                        </h2>
                    </div>
                </div>

                {/* Membership Privilege Badge */}
                {hasActiveStay && (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#ede8df] border border-[#bfa76f]/50 text-[#8e763b] text-[10px] font-mono tracking-[0.16em] uppercase shrink-0">
                        <span>✦</span>
                        <span className="font-semibold">{resolvedStay?.membershipTierLabel || 'PATRON SOVEREIGN KEY'}</span>
                    </div>
                )}
            </div>

            {/* Multiple Eligible Stays Selector */}
            {hasMultipleStays && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#fcf9f4] border border-[#e8e4dc] px-4 py-3">
                    <label
                        htmlFor="eligible-stay-select"
                        className="text-[10px] font-mono tracking-[0.2em] uppercase text-[#716f6a] shrink-0"
                    >
                        Target Stay Folio
                    </label>
                    <select
                        id="eligible-stay-select"
                        value={resolvedStay?.folioNumber || ''}
                        disabled={disabled}
                        onChange={(e) => onSelectStay && onSelectStay(e.target.value)}
                        className="w-full sm:w-auto min-w-65 bg-white border border-[#e8e4dc] focus:border-[#8e763b] focus:outline-none px-3 py-1.5 text-xs font-mono text-[#1f1e1d]"
                    >
                        {staysList.map(function (stay) {
                            const dateWindow =
                                stay.checkInDateDisplay && stay.checkOutDateDisplay
                                    ? ` (${stay.checkInDateDisplay} – ${stay.checkOutDateDisplay})`
                                    : '';
                            return (
                                <option key={stay.folioNumber} value={stay.folioNumber}>
                                    #{stay.folioNumber} • {stay.suiteTitle}{dateWindow}
                                </option>
                            );
                        })}
                    </select>
                </div>
            )}

            {/* Privilege Directive Explanation */}
            <p className="text-xs text-[#52504b] leading-relaxed font-sans">
                {hasActiveStay ? (
                    <>
                        Patron tier <strong className="text-[#1f1e1d] font-semibold">{resolvedStay?.membershipTierLabel}</strong> automatically activates an exclusive{' '}
                        <strong className="text-[#8e763b] font-semibold">{resolvedStay?.courtesyDiscountPercent}% courtesy privilege</strong> on all curated sanctuary experiences, dining, and bespoke provisions. Charges are inscribed with zero deposit upon departure.
                    </>
                ) : (
                    'Authenticate as a registered Sovereign Keyholder to unlock preferential sanctuary tariffs and consolidated suite folio inscription.'
                )}
            </p>

            {/* Selection Radios Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
                {/* OPTION 1: Inscribe to Active Folio */}
                <label
                    className={`relative p-4 border flex flex-col justify-between cursor-pointer transition-all ${
                        !hasActiveStay
                            ? 'opacity-50 cursor-not-allowed bg-[#ede8df]/50 border-[#e8e4dc]'
                            : selectedMode === 'INSCRIBE_ROOM_FOLIO'
                            ? 'bg-white border-[#1f1e1d] shadow-[0_2px_12px_rgba(31,30,29,0.05)] ring-1 ring-[#1f1e1d]'
                            : 'bg-[#fcf9f4] border-[#e8e4dc] hover:border-[#bfa76f]'
                    }`}
                >
                    <div className="flex items-start gap-3">
                        <input
                            type="radio"
                            name="settlementMode"
                            value="INSCRIBE_ROOM_FOLIO"
                            checked={selectedMode === 'INSCRIBE_ROOM_FOLIO'}
                            disabled={!hasActiveStay || disabled}
                            onChange={() => onSelectMode && onSelectMode('INSCRIBE_ROOM_FOLIO')}
                            className="mt-1 w-4 h-4 text-[#1f1e1d] focus:ring-[#8e763b] border-[#e8e4dc] accent-[#1f1e1d]"
                        />
                        <div className="space-y-1">
                            <div className="flex items-center gap-2">
                                <span className="text-[11px] font-mono tracking-[0.18em] uppercase font-semibold text-[#1f1e1d]">
                                    {resolvedStay?.folioNumber
                                        ? `INSCRIBE TO ${resolvedStay.folioNumber} STAY FOLIO`
                                        : 'INSCRIBE TO ACTIVE STAY FOLIO'}
                                </span>
                                <span className="text-[9px] font-mono uppercase bg-[#f4ece1] text-[#8e763b] px-1.5 py-0.5 font-bold">
                                    0 UPFRONT
                                </span>
                            </div>
                            <p className="text-[11px] text-[#716f6a] leading-relaxed">
                                Consolidated with suite charges upon departure. Sovereign concierge keyholder discount applied automatically.
                            </p>
                        </div>
                    </div>
                </label>

                {/* OPTION 2: Standalone Card Guarantee */}
                <label
                    className={`relative p-4 border flex flex-col justify-between cursor-pointer transition-all ${
                        selectedMode === 'STANDALONE_CARD'
                            ? 'bg-white border-[#1f1e1d] shadow-[0_2px_12px_rgba(31,30,29,0.05)] ring-1 ring-[#1f1e1d]'
                            : 'bg-[#fcf9f4] border-[#e8e4dc] hover:border-[#bfa76f]'
                    }`}
                >
                    <div className="flex items-start gap-3">
                        <input
                            type="radio"
                            name="settlementMode"
                            value="STANDALONE_CARD"
                            checked={selectedMode === 'STANDALONE_CARD'}
                            disabled={disabled}
                            onChange={() => onSelectMode && onSelectMode('STANDALONE_CARD')}
                            className="mt-1 w-4 h-4 text-[#1f1e1d] focus:ring-[#8e763b] border-[#e8e4dc] accent-[#1f1e1d]"
                        />
                        <div className="space-y-1">
                            <div className="flex items-center gap-2">
                                <span className="text-[11px] font-mono tracking-[0.18em] uppercase font-semibold text-[#1f1e1d]">
                                    STANDALONE CARD GUARANTEE
                                </span>
                                <span className="text-[9px] font-mono uppercase bg-[#ede8df] text-[#716f6a] px-1.5 py-0.5">
                                    Standard Rate
                                </span>
                            </div>
                            <p className="text-[11px] text-[#716f6a] leading-relaxed">
                                Immediate authorization via Apple Pay or private international corporate card for sanctuary confirmation.
                            </p>
                        </div>
                    </div>
                </label>
            </div>
        </section>
    );
}