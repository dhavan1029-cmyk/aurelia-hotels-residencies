import React from 'react';
import Link from 'next/link';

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
    checkOutDateDisplay?: string; // e.g. "31 Oct 2026"
}

export type SettlementAccountMode = 'INSCRIBE_ROOM_FOLIO' | 'STANDALONE_CARD';

export interface StayFolioDetectionBannerProps {
    activeStay?: ActiveStayFolioInfo | null;
    selectedMode: SettlementAccountMode;
    onSelectMode?: (mode: SettlementAccountMode) => void;
    disabled?: boolean;
}

// ============================================================================
// 2. EXPERIENCE CHECKOUT HEADER (Pure Server / Lightweight Component)
// ============================================================================

export function ExperienceCheckoutHeader({
    currentStep = 'logistics',
    majordomoHotline = '+39089875111',
    majordomoHotlineDisplay = '+39 089 875 111',
    sanctuarySlug = 'sanctuary-positano',
    patronName = 'Julian Vane',
}: ExperienceCheckoutHeaderProps) {
    const steps: { id: ExperienceCheckoutStep; stepNumber: string; label: string }[] = [
        { id: 'encounter', stepNumber: '01', label: 'SANCTUARY ENCOUNTER' },
        { id: 'logistics', stepNumber: '02', label: 'LOGISTICS & SEATING' },
        { id: 'guarantee', stepNumber: '03', label: 'GUARANTEE' },
    ];

    return (
        <header className="w-full bg-[#fcf9f4] border-b border-[#e8e4dc] sticky top-0 z-30 transition-all">
            {/* Top Operational Navigation Strip */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
                
                {/* Brand Monogram & Wordmark */}
                <div className="flex items-center gap-6 shrink-0">
                    <Link
                        href={`/experiences?sanctuary=${encodeURIComponent(sanctuarySlug)}`}
                        className="group flex items-center gap-3 focus:outline-none"
                        aria-label="Return to Curated Experiences"
                    >
                        {/* Refined Back Chevron */}
                        <div className="w-9 h-9 border border-[#e8e4dc] bg-white group-hover:border-[#8e763b] flex items-center justify-center transition-colors">
                            <svg className="w-4 h-4 text-[#1f1e1d] group-hover:text-[#8e763b] transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="1.5" d="M15 19l-7-7 7-7" />
                            </svg>
                        </div>

                        {/* Brand Logo Lockup */}
                        <div className="flex flex-col">
                            <span className="font-serif text-lg tracking-[0.22em] text-[#1f1e1d] font-bold uppercase leading-none">
                                AURELIA
                            </span>
                            <span className="text-[9px] font-mono tracking-[0.28em] text-[#8e763b] uppercase mt-1">
                                HOTELS &amp; RESIDENCES
                            </span>
                        </div>
                    </Link>

                    {/* Sanctuary Descriptor Tag */}
                    <div className="hidden md:flex items-center pl-6 border-l border-[#e8e4dc] h-8">
                        <span className="text-[10px] font-mono tracking-[0.24em] text-[#716f6a] uppercase">
                            FOLIO EXPEDITION INSCRIPTION
                        </span>
                    </div>
                </div>

                {/* Center: Stage Wayfinding Protocol */}
                <nav className="hidden lg:flex items-center gap-8" aria-label="Checkout Progress">
                    {steps.map(function(s, idx) {
                        const isCurrent = s.id === currentStep;
                        const isPast = (currentStep === 'logistics' && s.id === 'encounter') || (currentStep === 'guarantee');

                        return (
                            <div key={s.id} className="flex items-center gap-2 text-[11px] font-mono tracking-[0.2em] uppercase">
                                <span className={isCurrent ? 'text-[#8e763b] font-bold border-b border-[#8e763b] pb-0.5' : isPast ? 'text-[#1f1e1d]' : 'text-[#a4a199]'}>
                                    {s.stepNumber} {s.label}
                                </span>
                                {idx < steps.length - 1 && (
                                    <span className="text-[#dcdad5] ml-4 font-light">•</span>
                                )}
                            </div>
                        );
                    })}
                </nav>

                {/* Right: Majordomo Telephone & Patron Badge */}
                <div className="flex items-center gap-4 shrink-0">
                    <a
                        href={`tel:${majordomoHotline}`}
                        className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 border border-[#e8e4dc] bg-white hover:border-[#8e763b] text-[#1f1e1d] text-[10px] font-mono tracking-[0.16em] uppercase transition-colors"
                        title="Direct Majordomo Hotline"
                    >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#8e763b] animate-pulse"></span>
                        <span className="text-[#716f6a]">Majordomo:</span>
                        <span className="font-semibold">{majordomoHotlineDisplay}</span>
                    </a>

                    {/* Patron Profile Silhouette Button */}
                    <Link
                        href="/profile"
                        className="w-9 h-9 border border-[#1f1e1d] bg-[#1f1e1d] hover:bg-[#2e2d2a] text-[#fcf9f4] flex items-center justify-center transition-colors"
                        aria-label={`Logged in as ${patronName}`}
                        title={`Sovereign Patron: ${patronName}`}
                    >
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                        </svg>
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
    selectedMode,
    onSelectMode,
    disabled = false,
}: StayFolioDetectionBannerProps) {
    const hasActiveStay = Boolean(activeStay && activeStay.folioNumber);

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
                            {hasActiveStay ? 'SOVEREIGN FOLIO DETECTED' : 'SETTLEMENT PROTOCOL'}
                        </span>
                        <h2 className="font-serif text-base sm:text-lg text-[#1f1e1d] font-normal leading-snug">
                            {hasActiveStay ? (
                                <>
                                    Folio <span className="font-mono font-medium text-[#8e763b]">#{activeStay?.folioNumber}</span> • {activeStay?.patronName} ({activeStay?.suiteTitle})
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
                        <span className="font-semibold">{activeStay?.membershipTierLabel || 'PATRON SOVEREIGN KEY'}</span>
                    </div>
                )}
            </div>

            {/* Privilege Directive Explanation */}
            <p className="text-xs text-[#52504b] leading-relaxed font-sans">
                {hasActiveStay ? (
                    <>
                        Patron tier <strong className="text-[#1f1e1d] font-semibold">{activeStay?.membershipTierLabel}</strong> automatically activates an exclusive{' '}
                        <strong className="text-[#8e763b] font-semibold">{activeStay?.courtesyDiscountPercent}% courtesy privilege</strong> on all private maritime charters and dockside provisions. Charges are inscribed with zero deposit upon departure.
                    </>
                ) : (
                    'Authenticate as a registered Sovereign Keyholder to unlock preferential dockside tariffs and consolidated suite folio inscription.'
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
                                    INSCRIBE TO ROOM {activeStay?.roomUnitNumber || '402'} STAY FOLIO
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
                                Immediate authorization via Apple Pay or private international corporate card for nautical port clearance.
                            </p>
                        </div>
                    </div>
                </label>
            </div>
        </section>
    );
}
