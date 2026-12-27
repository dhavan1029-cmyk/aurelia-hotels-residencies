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
    TableSeatingOption,
} from '@/components/hotel/experiences/checkout/ExperienceSchedulingForm';
import { CountryIso2 } from '@/app/generated/prisma/enums';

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
        sanctuarySlug?: string;
        seatingOptions?: TableSeatingOption[];
        priceFrom: number;
        imageUrl: string;
        durationLabel?: string;
        vesselBerth?: string;
        commanderName?: string;
        currency: string;
        maxPartySize?: number;
    };
    activeStay: ActiveStayFolioInfo | null;
    eligibleStays?: ActiveStayFolioInfo[];
    departureSlots: DepartureSlotOption[];
    slotBookingsByDate?: Record<string, Record<string, number>>;
    provisions: ExperienceProvisionOption[];
    operatingDays?: number[];
    fullyBookedDates?: string[];
    initialUser?: {
        name?: string;
        email?: string;
        phone?: string;
        countryIso?: CountryIso2;
    } | null;
}

// ============================================================================
// 2. MASTER PAGE ASSEMBLY COMPONENT
// ============================================================================

export function ExperienceCheckoutPage({
    bookingType = 'EXPERIENCE',
    sanctuarySlug,
    patronDisplayName,
    diningDetails,
    experience,
    activeStay,
    eligibleStays = [],
    departureSlots,
    slotBookingsByDate,
    provisions,
    operatingDays,
    fullyBookedDates,
    initialUser,
}: ExperienceCheckoutPageProps) {
    return (
        <div className="min-h-screen bg-[#fcf9f4] text-[#1f1e1d] flex flex-col">
            {/* 1. Institutional Checkout Header */}
            <ExperienceCheckoutHeader
                sanctuarySlug={sanctuarySlug}
                patronName={patronDisplayName}
            />

            {/* 2. Main Interactive Checkout Workspace */}
            <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 py-8 lg:py-12">
                <ExperienceCheckoutCoordinator
                    bookingType={bookingType}
                    diningDetails={diningDetails}
                    experience={{
                        ...experience,
                        sanctuarySlug: experience.sanctuarySlug || sanctuarySlug,
                    }}
                    activeStay={activeStay}
                    eligibleStays={eligibleStays}
                    departureSlots={departureSlots}
                    slotBookingsByDate={slotBookingsByDate}
                    provisions={provisions}
                    operatingDays={operatingDays}
                    fullyBookedDates={fullyBookedDates}
                    initialUser={initialUser}
                />
            </main>

            {/* 3. Global Sanctuary Footer */}
            <Footer />
        </div>
    );
}

export default ExperienceCheckoutPage;