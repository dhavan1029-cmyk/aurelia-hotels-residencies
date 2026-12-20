import React from 'react';
import Link from 'next/link';
import Image from 'next/image';

// ============================================================================
// 1. DATA CONTRACTS
// ============================================================================

export type CheckoutStepNumber = 1 | 2 | 3;

export interface CheckoutHeaderProps {
    currentStep: CheckoutStepNumber;
    currencyCode: string;
    conciergePhoneDisplay: string;
    folioReferenceLabel: string;
    rateGuaranteeLabel: string;
    brandLogoUrl?: string;
}

const CHECKOUT_STEPS: { step: CheckoutStepNumber; code: string; label: string }[] = [
    { step: 1, code: '01', label: 'Guest Details' },
    { step: 2, code: '02', label: 'Bespoke Add-Ons' },
    { step: 3, code: '03', label: 'Payment & Guarantee' },
];

// ============================================================================
// 2. COMPONENT
// ============================================================================

export function CheckoutHeader({
    currentStep,
    currencyCode,
    conciergePhoneDisplay,
    folioReferenceLabel,
    rateGuaranteeLabel,
    brandLogoUrl,
}: CheckoutHeaderProps) {
    const cleanTel = conciergePhoneDisplay.replace(/\s+/g, '');

    return (
        <header className="w-full bg-[#fcf9f4] border-b border-[#e8e4dc]">
            {/* Top Navigation Bar */}
            <div className="max-w-7xl mx-auto px-6 lg:px-10 h-18 flex items-center justify-between gap-4">
                {/* Brand Wordmark */}
                <Link
                    href="/"
                    className="flex items-center gap-3 shrink-0 group"
                    aria-label="Aurelia Hotels & Residences Home"
                >
                    {brandLogoUrl ? (
                        <Image
                            src={brandLogoUrl}
                            alt="Aurelia Hotels & Residences"
                            width={250}
                            height={100}
                            className="h-12 w-auto object-contain"
                            priority
                        />
                    ) : (
                        <span className="font-serif text-lg sm:text-xl tracking-[0.28em] text-[#1f1e1d] uppercase">
                            Aurelia
                        </span>
                    )}
                </Link>

                {/* Right Utility: Currency & Concierge */}
                <div className="flex items-center gap-4 shrink-0">
                    <span className="px-2.5 py-1 bg-[#f6f3ee] border border-[#e8e4dc] text-[10px] font-mono uppercase tracking-[0.18em] text-[#1f1e1d]">
                        {currencyCode}
                    </span>

                    <a
                        href={`tel:${cleanTel}`}
                        className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.14em] text-[#636059] hover:text-[#1f1e1d] transition-colors"
                    >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#8e763b]" aria-hidden="true" />
                        <span>Concierge {conciergePhoneDisplay}</span>
                    </a>
                </div>
            </div>

            {/* Institutional Folio Reference Sub-Bar */}
            <div className="bg-[#f6f3ee] border-t border-[#e8e4dc]">
                <div className="max-w-7xl mx-auto px-6 lg:px-10 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-[0.18em]">
                    <div className="flex items-center gap-2 text-[#636059]">
                        <span className="text-[#8e763b]">✦</span>
                        <span>Aurelia Sanctuary Folio Ref:</span>
                        <span className="text-[#1f1e1d] font-semibold">
                            {folioReferenceLabel}
                        </span>
                    </div>

                    <div className="text-[#78756e]">
                        {rateGuaranteeLabel}
                    </div>
                </div>
            </div>
        </header>
    );
}

export default CheckoutHeader;
