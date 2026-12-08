import React from 'react';
import { Footer } from '@/components/layout/Footer';
import {
    ExperienceCheckoutHeader,
    ActiveStayFolioInfo,
} from '@/components/hotel/experiences/checkout/ExperienceCheckoutHeader';
import { ExperienceCheckoutCoordinator } from '@/components/hotel/experiences/checkout/ExperienceCheckoutCoordinator';
import type {
    DepartureSlotOption,
    ExperienceProvisionOption,
    DiningVenueContextDetails,
} from '@/components/hotel/experiences/checkout/ExperienceSchedulingForm';

// ============================================================================
// 1. TYPE CONTRACTS & PROPS
// ============================================================================

export interface ExperienceCheckoutPageProps {
    bookingType?: 'EXPERIENCE' | 'DINING_RESERVATION';
    sanctuarySlug: string;
    sanctuaryName: string;
    patronDisplayName: string;
    michelinStars?: number | null;
    diningVenueName?: string;
    diningDetails?: DiningVenueContextDetails;
    experience: {
        id: string;
        slug: string;
        title: string;
        category: string;
        priceFrom: number;
        imageUrl: string;
        durationLabel?: string;
        vesselBerth?: string;
        commanderName?: string;
        currency: string;
        maxPartySize?: number;
    };
    activeStay: ActiveStayFolioInfo | null;
    departureSlots: DepartureSlotOption[];
    provisions: ExperienceProvisionOption[];
    initialUser?: {
        name?: string;
        email?: string;
        phone?: string;
    } | null;
}

// ============================================================================
// 2. MASTER PAGE ASSEMBLY COMPONENT
// ============================================================================

export function ExperienceCheckoutPage({
    bookingType = 'EXPERIENCE',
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
}: ExperienceCheckoutPageProps) {
    return (
        <div className="min-h-screen bg-[#fcf9f4] text-[#1f1e1d] flex flex-col">
            {/* 1. Institutional Checkout Header */}
            <ExperienceCheckoutHeader
                // bookingType={bookingType}
                sanctuarySlug={sanctuarySlug}
                // sanctuaryName={sanctuaryName}
                patronName={patronDisplayName}
                // michelinStars={michelinStars}
                // diningVenueName={diningVenueName}
            />

            {/* 2. Main Interactive Checkout Workspace */}
            <main className="flex-1 w-full max-w-360 mx-auto px-4 sm:px-8 lg:px-12 py-8 lg:py-12">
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

            {/* 3. Global Sanctuary Footer */}
            <Footer />
        </div>
    );
}

export default ExperienceCheckoutPage;