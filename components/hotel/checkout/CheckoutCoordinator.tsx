'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
    CurrencyCode,
    PaymentMethod,
    PillowType,
    SovereignTier,
} from '@/app/generated/prisma/enums';
import { calculateNights } from '@/components/ui/DateRangeCalendar';
import {
    CheckoutPatronAndArrival,
    type PatronAndArrivalValues,
} from './CheckoutPatronAndArrival';
import {
    CheckoutSensoryAndAddOns,
    type CheckoutAddOnOption,
    type SensoryAndAddOnsValues,
} from './CheckoutSensoryAndAddOns';
import {
    CheckoutPaymentSection,
    type PaymentSectionValues,
} from './CheckoutPaymentSection';
import {
    CheckoutFolioRail,
    type FolioHostLiaison,
    type SelectedFolioAddOn,
} from './CheckoutFolioRail';
import type { CountryIso2 } from '@/lib/data/phoneValidator';
import type { BookedDateRange } from '@/lib/utils/availability';

// ============================================================================
// 1. DATA CONTRACTS
// ============================================================================

export interface CheckoutInitialPatron {
    title: string;
    firstName: string;
    lastName: string;
    email: string;
    phoneCountryIso: CountryIso2;
    phoneNumber: string;
    countryOfResidence: CountryIso2;
    sovereignTier?: SovereignTier;
    preferredPillow: PillowType;
    targetTemperatureCelsius: number;
    dietaryRestrictions: string;
}

export interface ConfirmReservationActionInput {
    accommodationCategoryId: string;
    roomUnitId?: string;
    sanctuaryId: string;
    checkInDate: string;
    checkOutDate: string;
    guestsCount: number;
    patron: PatronAndArrivalValues;
    sensory: SensoryAndAddOnsValues;
    payment: PaymentSectionValues;
}

export interface ConfirmReservationActionResult {
    success: boolean;
    redirectUrl?: string;
    message?: string;
}

export interface CheckoutCoordinatorProps {
    accommodationCategoryId: string;
    roomUnitId?: string;
    sanctuaryId: string;
    sanctuaryName: string;
    suiteName: string;
    suiteCategoryLabel: string;
    suiteHeroImageUrl: string;
    arrivalHubLabel: string;
    currency: CurrencyCode | string;
    nightlyRate: number;
    taxRatePercent: number;
    cleaningFee: number | null;
    cityTaxPerGuest: number;
    initialCheckInDate: string | null;
    initialCheckOutDate: string | null;
    bookedRanges?: BookedDateRange[];
    guestsCount: number;
    maxGuests?: number;
    addOnOptions: CheckoutAddOnOption[];
    hostLiaison: FolioHostLiaison;
    returnHref: string;
    isAuthenticated: boolean;
    initialPatron: CheckoutInitialPatron;
    confirmReservationAction: (
        payload: ConfirmReservationActionInput
    ) => Promise<ConfirmReservationActionResult>;
}

// ============================================================================
// 2. COMPONENT
// ============================================================================

export function CheckoutCoordinator({
    accommodationCategoryId,
    roomUnitId,
    sanctuaryId,
    sanctuaryName,
    suiteName,
    suiteCategoryLabel,
    suiteHeroImageUrl,
    arrivalHubLabel,
    currency,
    nightlyRate,
    taxRatePercent,
    cleaningFee,
    cityTaxPerGuest,
    initialCheckInDate,
    initialCheckOutDate,
    bookedRanges = [],
    guestsCount,
    maxGuests = 8,
    addOnOptions,
    hostLiaison,
    returnHref,
    isAuthenticated,
    initialPatron,
    confirmReservationAction,
}: CheckoutCoordinatorProps) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [submitError, setSubmitError] = useState<string | null>(null);

    const [checkInDate, setCheckInDate] = useState<string | null>(initialCheckInDate);
    const [checkOutDate, setCheckOutDate] = useState<string | null>(initialCheckOutDate);
    const [activeGuestsCount, setActiveGuestsCount] = useState<number>(guestsCount);

    const [patronValues, setPatronValues] = useState<PatronAndArrivalValues>({
        title: initialPatron.title,
        firstName: initialPatron.firstName,
        lastName: initialPatron.lastName,
        email: initialPatron.email,
        phoneCountryIso: initialPatron.phoneCountryIso,
        phoneNumber: initialPatron.phoneNumber,
        isPhoneValid: Boolean(initialPatron.phoneNumber),
        countryOfResidence: initialPatron.countryOfResidence,
        accompanyingGuestName: '',
        selectedArrivalWindowId: 'window-sunset',
        transportDesignation: '',
        dietaryAndCellarNuances: initialPatron.dietaryRestrictions,
        specialRequests: '',
    });

    const [sensoryValues, setSensoryValues] = useState<SensoryAndAddOnsValues>({
        selectedPillowId: initialPatron.preferredPillow,
        targetTemperatureCelsius: initialPatron.targetTemperatureCelsius || 20,
        selectedExperiences: [],
    });

    const [paymentValues, setPaymentValues] = useState<PaymentSectionValues>({
        paymentMethodType: PaymentMethod.CARD_GUARANTEE,
        cardHolderName: '',
        cardNumber: '',
        cardExpiry: '',
        cardCvc: '',
        voucherCodeApplied: '',
        agreeToPolicies: false,
    });

    const nightsCount =
        checkInDate && checkOutDate ? calculateNights(checkInDate, checkOutDate) : 0;

    const selectedAddOns: SelectedFolioAddOn[] = sensoryValues.selectedExperiences
        .map(function (sel) {
            const opt = addOnOptions.find(function (o) {
                return o.id === sel.experienceId;
            });
            if (!opt) return null;

            const extrasTotal = (opt.optionalAddOns || [])
                .filter(function (ex) {
                    return sel.selectedAddOnIds.includes(ex.id);
                })
                .reduce(function (sum, ex) {
                    return sum + ex.price;
                }, 0);

            return {
                id: opt.id,
                title: opt.title,
                basePricePerPerson: opt.pricePerPerson,
                extrasTotal,
                kind: sel.kind,
                scheduledDate: sel.scheduledDate,
            };
        })
        .filter(function (item): item is SelectedFolioAddOn {
            return item !== null;
        });

    const canSubmit =
        Boolean(checkInDate) &&
        Boolean(checkOutDate) &&
        nightsCount > 0 &&
        activeGuestsCount > 0 &&
        patronValues.firstName.trim().length > 0 &&
        patronValues.lastName.trim().length > 0 &&
        patronValues.email.trim().length > 0 &&
        patronValues.isPhoneValid &&
        paymentValues.agreeToPolicies;

    function handleApplyDates(range: { checkIn: string; checkOut: string; nights: number }) {
        setCheckInDate(range.checkIn);
        setCheckOutDate(range.checkOut);
    }

    function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setSubmitError(null);

        if (!checkInDate || !checkOutDate || nightsCount <= 0) {
            setSubmitError('Please select valid arrival and departure dates.');
            return;
        }
        if (!patronValues.isPhoneValid) {
            setSubmitError('Please enter a valid direct mobile number.');
            return;
        }
        if (!paymentValues.agreeToPolicies) {
            setSubmitError('Please ratify the Sanctuary Cancellation & Privacy Charter.');
            return;
        }

        startTransition(async function () {
            const res = await confirmReservationAction({
                accommodationCategoryId,
                roomUnitId,
                sanctuaryId,
                checkInDate,
                checkOutDate,
                guestsCount: activeGuestsCount,
                patron: patronValues,
                sensory: sensoryValues,
                payment: paymentValues,
            });

            if (res.success && res.redirectUrl) {
                router.push(res.redirectUrl);
                return;
            }

            setSubmitError(
                res.message || 'Unable to ratify your reservation. Please verify your details.'
            );
        });
    }

    return (
        <form
            onSubmit={handleSubmit}
            className="max-w-7xl mx-auto px-6 lg:px-10 pb-20"
        >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Left 7 Columns: Numbered Form Sections */}
                <div className="lg:col-span-7 space-y-6">
                    <CheckoutPatronAndArrival
                        values={patronValues}
                        onChange={function (patch) {
                            setPatronValues(function (prev) {
                                return { ...prev, ...patch };
                            });
                        }}
                        checkInDate={checkInDate}
                        checkOutDate={checkOutDate}
                        onApplyDates={handleApplyDates}
                        arrivalHubLabel={arrivalHubLabel}
                        isAuthenticated={isAuthenticated}
                    />

                    <CheckoutSensoryAndAddOns
                        values={sensoryValues}
                        onChange={function (patch) {
                            setSensoryValues(function (prev) {
                                return { ...prev, ...patch };
                            });
                        }}
                        addOnOptions={addOnOptions}
                        checkInDate={checkInDate || ''}
                        checkOutDate={checkOutDate || ''}
                        guestsCount={activeGuestsCount}
                        sanctuaryName={sanctuaryName}
                        sanctuaryCurrency={currency}
                        sovereignTier={initialPatron.sovereignTier}
                        isAuthenticated={isAuthenticated}
                    />

                    <CheckoutPaymentSection
                        values={paymentValues}
                        onChange={function (patch) {
                            setPaymentValues(function (prev) {
                                return { ...prev, ...patch };
                            });
                        }}
                        sanctuaryName={sanctuaryName}
                        returnHref={returnHref}
                        isAuthenticated={isAuthenticated}
                    />
                </div>

                {/* Right 5 Columns: Sticky Sovereign Folio Rail */}
                <div className="lg:col-span-5 lg:sticky lg:top-8">
                    <CheckoutFolioRail
                        suiteName={suiteName}
                        suiteCategoryLabel={suiteCategoryLabel}
                        suiteHeroImageUrl={suiteHeroImageUrl}
                        sanctuaryName={sanctuaryName}
                        currency={currency}
                        checkInDate={checkInDate}
                        checkOutDate={checkOutDate}
                        bookedRanges={bookedRanges}
                        nightsCount={nightsCount}
                        guestsCount={activeGuestsCount}
                        maxGuests={maxGuests}
                        nightlyRate={nightlyRate}
                        selectedAddOns={selectedAddOns}
                        sovereignTier={initialPatron.sovereignTier}
                        isAuthenticated={isAuthenticated}
                        taxRatePercent={taxRatePercent}
                        cityTaxPerGuest={cityTaxPerGuest}
                        cleaningFee={cleaningFee}
                        hostLiaison={hostLiaison}
                        onApplyDates={handleApplyDates}
                        onGuestsChange={setActiveGuestsCount}
                        isSubmitting={isPending}
                        canSubmit={canSubmit}
                        submitError={submitError}
                    />
                </div>
            </div>
        </form>
    );
}

export default CheckoutCoordinator;