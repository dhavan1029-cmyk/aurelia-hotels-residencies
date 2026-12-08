'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
    StayFolioDetectionBanner,
    ActiveStayFolioInfo,
    SettlementAccountMode,
} from './ExperienceCheckoutHeader';
import {
    ExperienceSchedulingForm,
    DepartureSlotOption,
    ExperienceProvisionOption,
    ExperienceSchedulingFormValues,
    DiningVenueContextDetails,
} from './ExperienceSchedulingForm';
import { ExperienceFolioRail } from './ExperienceFolioRail';
import bookExperienceAction, { BookExperiencePayload } from '@/lib/hotel/actions/bookExperience';
import { CountryIso2 } from '@/lib/data/phoneValidator';

// ============================================================================
// 1. TYPE CONTRACTS & PROPS
// ============================================================================

export interface ExperienceCheckoutCoordinatorProps {
    bookingType?: 'EXPERIENCE' | 'DINING_RESERVATION';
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
        currency: CountryIso2 | string;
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
// 2. COORDINATOR COMPONENT
// ============================================================================

export function ExperienceCheckoutCoordinator({
    bookingType = 'EXPERIENCE',
    diningDetails,
    experience,
    activeStay,
    departureSlots,
    provisions,
    initialUser,
}: ExperienceCheckoutCoordinatorProps) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [actionError, setActionError] = useState<string | null>(null);

    const isDining = bookingType === 'DINING_RESERVATION';
    const resolvedMaxGuests = experience.maxPartySize ?? (isDining ? 6 : 6);

    // 1. Settlement Account Mode (Defaults to Room Folio if active stay detected)
    const [settlementMode, setSettlementMode] = useState<SettlementAccountMode>(
        activeStay?.folioNumber ? 'INSCRIBE_ROOM_FOLIO' : 'STANDALONE_CARD'
    );

    // 2. Scheduling & Form Values State
    const [formValues, setFormValues] = useState<ExperienceSchedulingFormValues>({
        selectedDateDisplay: '8th December 2026, Tuesday',
        selectedDateIso: '2026-12-08',
        stayNightContext: activeStay
            ? `Stay Night 3 of 6 • Suite ${activeStay.roomUnitNumber}`
            : isDining
            ? 'Sanctuary Positano • Gastronomic Registry'
            : 'Sanctuary Positano Pontoon Pier',
        isDateLocked: false,
        guestsCount: Math.min(2, resolvedMaxGuests),
        maxGuests: resolvedMaxGuests,
        selectedDepartureSlotId: departureSlots[0]?.id || (isDining ? 'slot-twilight' : 'sunrise-calm'),
        selectedProvisionIds: provisions[0]?.id ? [provisions[0].id] : [],
        gastronomicDirectives: isDining
            ? 'Severe shellfish precaution. Requesting quiet edge terrace table with Sommelier Gran Cru reserve decanted 30 minutes prior.'
            : 'Chilled crystal flutes upon boarding. Patron enjoys organic Amalfi lemon peels with sparkling mineral reserve.',
        tableSeatingPreference: isDining ? 'CLIFFSIDE EDGE TERRACE' : undefined,
        leadPatronName: initialUser?.name || activeStay?.patronName || 'Julian Vane',
        sanctuaryResidence:
            activeStay?.suiteTitle ||
            (activeStay?.roomUnitNumber ? `Suite ${activeStay.roomUnitNumber}` : 'Non-Resident Patron'),
        directPhoneCountryCode: '+39',
        directPhoneNumber: initialUser?.phone || '347 123 4567',
        directPhoneIso: 'GB',
        nauticalPassEmail: initialUser?.email || 'julian.vane@sovereign-patron.ch',
        termsAccepted: true,
    });

    function handleFormChange(updated: Partial<ExperienceSchedulingFormValues>) {
        setFormValues(function (prev) {
            return { ...prev, ...updated };
        });
        if (actionError) setActionError(null);
    }

    // 3. Resolve Selected Provisions / Cellar Add-Ons
    const selectedProvisionsSummary = provisions
        .filter(function (p) {
            return formValues.selectedProvisionIds.includes(p.id);
        })
        .map(function (p) {
            return {
                id: p.id,
                title: p.title,
                price: p.price,
            };
        });

    // 4. Resolve Selected Slot Display
    const currentSlot = departureSlots.find(function (s) {
        return s.id === formValues.selectedDepartureSlotId;
    });

    const formattedShortDate = formValues.selectedDateIso
        ? new Date(`${formValues.selectedDateIso}T00:00:00`).toLocaleDateString('en-US', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
          })
        : formValues.selectedDateDisplay;

    const departureDisplay = currentSlot
        ? `${formattedShortDate} • ${currentSlot.timeDisplay} ${currentSlot.label.split(' ')[0]}`
        : `${formattedShortDate} • 08:30 AM Service`;

    // 5. Submit Handler
    function handleConfirmReservation() {
        setActionError(null);

        const targetDate = formValues.selectedDateIso || '2026-10-28';

        const payload: BookExperiencePayload = {
            bookingType,
            experienceId: isDining ? undefined : experience.id,
            experienceSlug: isDining ? undefined : experience.slug,
            diningVenueId: isDining ? experience.id : undefined,
            sanctuarySlug: 'sanctuary-positano',
            settlementMode,
            selectedDate: targetDate,
            departureSlotId: formValues.selectedDepartureSlotId,
            departureSlotDisplay:
                currentSlot?.label || (isDining ? 'TWILIGHT CLIFFSIDE SEATING' : 'MORNING SUNRISE CRUISE'),
            guestsCount: formValues.guestsCount,
            selectedProvisions: selectedProvisionsSummary,
            gastronomicDirectives: formValues.gastronomicDirectives,
            tableSeatingPreference: formValues.tableSeatingPreference,
            leadPatronName: formValues.leadPatronName,
            sanctuaryResidenceUnit:
                activeStay?.roomUnitNumber ||
                (formValues.sanctuaryResidence.includes('Suite') ? formValues.sanctuaryResidence : undefined),
            directPhoneCountryCode: formValues.directPhoneCountryCode,
            directPhoneNumber: formValues.directPhoneNumber,
            directPhoneIso: formValues.directPhoneIso || 'GB',
            nauticalPassEmail: formValues.nauticalPassEmail,
            currency: experience.currency || 'EUR',
            termsAccepted: formValues.termsAccepted,
        };

        startTransition(async function () {
            const result = await bookExperienceAction(payload);
            if (!result.success) {
                setActionError(result.message || 'An error occurred during reservation ratification.');
                return;
            }

            if (result.redirectUrl) {
                router.push(result.redirectUrl);
            }
        });
    }

    return (
        <div className="space-y-8">
            {/* Top Error Notification */}
            {actionError && (
                <div
                    role="alert"
                    className="p-4 bg-[#fbf2ef] border border-[#d97c65] text-[#8e2916] text-xs font-mono flex items-center justify-between gap-4 transition-all"
                >
                    <div className="flex items-center gap-2.5">
                        <span className="font-bold">⚠ NOTICE:</span>
                        <span>{actionError}</span>
                    </div>
                    <button
                        type="button"
                        onClick={function () {
                            setActionError(null);
                        }}
                        className="text-[10px] uppercase font-bold hover:underline cursor-pointer"
                    >
                        Dismiss
                    </button>
                </div>
            )}

            {/* Active Stay Folio Detection Banner */}
            <StayFolioDetectionBanner
                activeStay={activeStay}
                selectedMode={settlementMode}
                onSelectMode={setSettlementMode}
                disabled={isPending}
            />

            {/* Main Dual-Column Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
                {/* Left Column: Form Sections (8 Cols) */}
                <div className="lg:col-span-7 xl:col-span-8 space-y-8">
                    <ExperienceSchedulingForm
                        bookingType={bookingType}
                        diningDetails={diningDetails}
                        values={formValues}
                        departureSlots={departureSlots}
                        provisions={provisions}
                        currencySymbol={experience.currency}
                        onChange={handleFormChange}
                        disabled={isPending}
                    />
                </div>

                {/* Right Column: Sticky Folio Calculation Rail (4 Cols) */}
                <div className="lg:col-span-5 xl:col-span-4">
                    <ExperienceFolioRail
                        bookingType={bookingType}
                        experienceTitle={experience.title}
                        categoryLabel={experience.category}
                        imageUrl={experience.imageUrl}
                        durationLabel={experience.durationLabel || (isDining ? '2 HOURS' : '4 HOURS')}
                        vesselBerth={
                            experience.vesselBerth ||
                            (isDining ? 'Ristorante Il Belvedere • Positano' : 'Sanctuary Positano • Pontoon Dock 01')
                        }
                        departureTimeDisplay={departureDisplay}
                        commanderName={
                            experience.commanderName ||
                            (isDining ? 'Head Sommelier Roberto Donati' : 'Capitano Matteo Rossi')
                        }
                        basePrice={experience.priceFrom * formValues.guestsCount}
                        guestsCount={formValues.guestsCount}
                        selectedProvisions={selectedProvisionsSummary}
                        membershipTierLabel={activeStay?.membershipTierLabel || 'Sovereign Key'}
                        courtesyDiscountPercent={
                            settlementMode === 'INSCRIBE_ROOM_FOLIO'
                                ? activeStay?.courtesyDiscountPercent ?? 15
                                : 0
                        }
                        settlementMode={settlementMode}
                        roomUnitNumber={activeStay?.roomUnitNumber || '402'}
                        conciergePhoneDisplay="+39 089 875 111"
                        conciergePhoneTel="+39089875111"
                        currencySymbol={experience.currency}
                        onConfirm={handleConfirmReservation}
                        isSubmitting={isPending}
                        disabled={!formValues.termsAccepted}
                    />
                </div>
            </div>
        </div>
    );
}

export default ExperienceCheckoutCoordinator;
