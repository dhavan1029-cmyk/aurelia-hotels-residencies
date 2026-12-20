import React from 'react';
import type { CheckoutStepNumber } from './CheckoutHeader';

// ============================================================================
// 1. DATA CONTRACTS
// ============================================================================

export interface CheckoutMastheadProps {
    currentStep: CheckoutStepNumber;
    sanctuaryName: string;
    sanctuaryRegion: string;
    suiteName: string;
}

// ============================================================================
// 2. COMPONENT
// ============================================================================

export function CheckoutMasthead({
    currentStep,
    sanctuaryName,
    sanctuaryRegion,
    suiteName,
}: CheckoutMastheadProps) {
    const phaseLabel = `PHASE 0${currentStep} / 03`;

    return (
        <section className="max-w-7xl mx-auto px-6 lg:px-10 pt-10 pb-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[#e8e4dc]">
                {/* Left: Eyebrow + Playfair Title */}
                <div className="space-y-3">

                    <h1 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-normal text-[#1f1e1d] tracking-tight leading-[1.12]">
                        Bespoke Guest Checkout &amp; Reservation
                    </h1>

                    <p className="text-sm text-[#636059] max-w-2xl">
                        Ratifying your private dossier for{' '}
                        <span className="text-[#1f1e1d] font-medium">{suiteName}</span> at{' '}
                        <span className="text-[#1f1e1d] font-medium">
                            {sanctuaryName} ({sanctuaryRegion})
                        </span>
                        .
                    </p>
                </div>

            </div>
        </section>
    );
}

export default CheckoutMasthead;
