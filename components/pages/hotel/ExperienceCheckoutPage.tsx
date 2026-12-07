import React from 'react';
import { Footer } from '@/components/layout/Footer';
import {
    ExperienceCheckoutHeader,
    ActiveStayFolioInfo,
} from '@/components/hotel/experiences/checkout/ExperienceCheckoutHeader';
import {
    ExperienceCheckoutCoordinator,
    ExperienceCheckoutCoordinatorProps,
} from '@/components/hotel/experiences/checkout/ExperienceCheckoutCoordinator';
import {
    DepartureSlotOption,
    ExperienceProvisionOption,
    DiningVenueContextDetails,
} from '@/components/hotel/experiences/checkout/ExperienceSchedulingForm';

// ============================================================================
// 1. TYPE CONTRACTS
// ============================================================================

export interface ExperienceCheckoutPageComponentProps {
    bookingType: 'EXPERIENCE' | 'DINING_RESERVATION';
    sanctuarySlug: string;
    sanctuaryName: string;
    patronDisplayName: string;
    michelinStars?: number | null;
    diningVenueName?: string;
    diningDetails?: DiningVenueContextDetails;
    experience: ExperienceCheckoutCoordinatorProps['experience'];
    activeStay: ActiveStayFolioInfo | null;
    departureSlots: DepartureSlotOption[];
    provisions: ExperienceProvisionOption[];
    initialUser: {
        name?: string;
        email?: string;
        phone?: string;
    } | null;
}

// ============================================================================
// 2. MASTER PAGE COMPONENT
// ============================================================================

export function ExperienceCheckoutPage({
    bookingType,
    sanctuarySlug,
    sanctuaryName,
    patronDisplayName,
    michelinStars,
    diningVenueName,
    diningDetails,
    experience,
    activeStay,
    departureSlots,
    provisions,
    initialUser,
}: ExperienceCheckoutPageComponentProps) {
    const isDining = bookingType === 'DINING_RESERVATION';

    return (
        <div className="min-h-screen bg-[#fcf9f4] text-[#1f1e1d] flex flex-col font-sans selection:bg-[#bfa76f] selection:text-white">
            {/* 1. Header Navigation */}
            <ExperienceCheckoutHeader
                currentStep="logistics"
                sanctuarySlug={sanctuarySlug}
                patronName={patronDisplayName}
            />

            {/* 2. Main Checkout Dossier Layout */}
            <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
                {/* Page Breadcrumb & Title */}
                <div className="space-y-3 mb-8 lg:mb-10">
                    <div className="flex items-center gap-3 text-[10px] font-mono tracking-[0.24em] text-[#8e763b] uppercase">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#8e763b]" />
                        <span>AURELIA SANCTUARY {sanctuaryName.toUpperCase()}</span>
                        <span className="text-[#a4a199]">•</span>
                        <span>
                            {isDining ? 'GASTRONOMIC SEATING DOCKET #402' : 'ENCLAVE MARITIME DOCKET #8829'}
                        </span>
                        <span className="text-[#a4a199]">•</span>
                        <span className="hidden sm:inline">40°37&apos;40.8&quot;N 14°29&apos;09.6&quot;E</span>
                    </div>

                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#e8e4dc] pb-6">
                        <div className="space-y-2">
                            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal tracking-tight text-[#1f1e1d]">
                                {isDining
                                    ? 'Bespoke Dining Reservation & Ledger Inscription'
                                    : 'Bespoke Experience Reservation & Ledger Inscription'}
                            </h1>
                            <p className="text-xs sm:text-sm text-[#716f6a] max-w-2xl leading-relaxed">
                                {isDining
                                    ? `Michelin-ratified gastronomic excellence at ${diningVenueName}. Inscribe directly to your active residential folio or confirm with diplomatic table holding guarantee.`
                                    : 'Curated signature maritime expedition chiseled into Amalfi limestone waters. Inscribe directly to your active residential folio or confirm with diplomatic payment guarantee.'}
                            </p>
                        </div>

                        {/* Status / Clearance Badge */}
                        <div className="shrink-0 bg-[#f6f3ee] border border-[#e8e4dc] px-3.5 py-2 flex items-center gap-2">
                            <span className="text-sm text-[#8e763b]">{isDining ? '✦' : '⛵'}</span>
                            <div>
                                <span className="text-[9px] font-mono uppercase tracking-[0.2em] text-[#716f6a] block">
                                    {isDining ? 'SEATING RATIFICATION' : 'HARBOR CLEARANCE'}
                                </span>
                                <span className="text-[11px] font-mono font-semibold text-[#1f1e1d]">
                                    {isDining
                                        ? `${michelinStars || 3}-STAR MICHELIN • RATIFIED`
                                        : 'GRADE A • BLUE HORIZON'}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 3. Interactive Coordinator Component */}
                <ExperienceCheckoutCoordinator
                    bookingType={bookingType}
                    diningDetails={diningDetails}
                    experience={experience}
                    activeStay={activeStay}
                    departureSlots={departureSlots}
                    provisions={provisions}
                    initialUser={initialUser}
                />
            </main>

            {/* 4. Global Footer */}
            <Footer />
        </div>
    );
}

export default ExperienceCheckoutPage;
