import React from 'react';
import { Footer } from '@/components/layout/Footer';
import { CheckoutHeader } from '@/components/hotel/checkout/CheckoutHeader';
import { CheckoutMasthead } from '@/components/hotel/checkout/CheckoutMasthead';
import {
    CheckoutCoordinator,
    type CheckoutInitialPatron,
} from '@/components/hotel/checkout/CheckoutCoordinator';
import type { CheckoutAddOnOption } from '@/components/hotel/checkout/CheckoutSensoryAndAddOns';
import type { FolioHostLiaison } from '@/components/hotel/checkout/CheckoutFolioRail';
import type { BookedDateRange } from '@/lib/utils/availability';
import type { CurrencyCode } from '@/app/generated/prisma/enums';
import type { confirmReservationAction } from '@/lib/hotel/actions/checkout';

// ============================================================================
// 1. TYPE CONTRACTS & PROPS
// ============================================================================

export interface CheckoutPageProps {
    currentStep?: 1 | 2 | 3;
    currencyCode: CurrencyCode;
    conciergePhoneDisplay: string;
    folioReferenceLabel: string;
    sanctuaryName: string;
    sanctuaryRegion: string;
    suiteName: string;
    accommodationCategoryId: string;
    roomUnitId?: string;
    sanctuaryId: string;
    suiteCategoryLabel: string;
    suiteHeroImageUrl: string;
    arrivalHubLabel: string;
    nightlyRate: number;
    taxRatePercent: number;
    cityTaxPerGuest: number;
    cleaningFee: number;
    initialCheckInDate: string;
    initialCheckOutDate: string;
    bookedRanges: BookedDateRange[];
    guestsCount: number;
    addOnOptions: CheckoutAddOnOption[];
    hostLiaison: FolioHostLiaison;
    returnHref: string;
    isAuthenticated: boolean;
    initialPatron: CheckoutInitialPatron;
    confirmReservationAction: typeof confirmReservationAction;
    maxGuests: number;
}

// ============================================================================
// 2. MASTER PAGE ASSEMBLY COMPONENT
// ============================================================================

export function CheckoutPage({
    currentStep = 1,
    currencyCode,
    conciergePhoneDisplay,
    folioReferenceLabel,
    sanctuaryName,
    sanctuaryRegion,
    suiteName,
    accommodationCategoryId,
    roomUnitId,
    sanctuaryId,
    suiteCategoryLabel,
    suiteHeroImageUrl,
    arrivalHubLabel,
    nightlyRate,
    taxRatePercent,
    cityTaxPerGuest,
    cleaningFee,
    initialCheckInDate,
    initialCheckOutDate,
    bookedRanges,
    guestsCount,
    addOnOptions,
    hostLiaison,
    returnHref,
    isAuthenticated,
    initialPatron,
    confirmReservationAction,
    maxGuests,
}: CheckoutPageProps) {
    return (
        <div className="min-h-screen bg-[#fcf9f4] text-[#1f1e1d] flex flex-col">
            <CheckoutHeader
                currentStep={currentStep}
                currencyCode={currencyCode}
                conciergePhoneDisplay={conciergePhoneDisplay}
                folioReferenceLabel={folioReferenceLabel}
                rateGuaranteeLabel="Best Direct Sanctuary Rate Guaranteed"
                brandLogoUrl="/aurelia-logo-light.png"
            />

            <main className="flex-1">
                <CheckoutMasthead
                    currentStep={currentStep}
                    sanctuaryName={sanctuaryName}
                    sanctuaryRegion={sanctuaryRegion}
                    suiteName={suiteName}
                />

                <CheckoutCoordinator
                    accommodationCategoryId={accommodationCategoryId}
                    roomUnitId={roomUnitId}
                    sanctuaryId={sanctuaryId}
                    sanctuaryName={sanctuaryName}
                    suiteName={suiteName}
                    suiteCategoryLabel={suiteCategoryLabel}
                    suiteHeroImageUrl={suiteHeroImageUrl}
                    arrivalHubLabel={arrivalHubLabel}
                    currency={currencyCode}
                    nightlyRate={nightlyRate}
                    taxRatePercent={taxRatePercent}
                    cityTaxPerGuest={cityTaxPerGuest}
                    cleaningFee={cleaningFee}
                    initialCheckInDate={initialCheckInDate}
                    initialCheckOutDate={initialCheckOutDate}
                    bookedRanges={bookedRanges}
                    guestsCount={guestsCount}
                    addOnOptions={addOnOptions}
                    hostLiaison={hostLiaison}
                    returnHref={returnHref}
                    isAuthenticated={isAuthenticated}
                    initialPatron={initialPatron}
                    confirmReservationAction={confirmReservationAction}
                    maxGuests={maxGuests}
                />
            </main>

            <Footer />
        </div>
    );
}

export default CheckoutPage;
