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
    TableSeatingOption,
} from './ExperienceSchedulingForm';
import { ExperienceFolioRail } from './ExperienceFolioRail';
import bookExperienceAction, { BookExperiencePayload } from '@/lib/hotel/actions/bookExperience';
import { CountryIso2, STRICT_COUNTRY_PLANS } from '@/lib/data/phoneValidator';
import { CurrencyCode } from '@/app/generated/prisma/enums';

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
        sanctuarySlug?: string;
        seatingOptions?: TableSeatingOption[];
        priceFrom: number;
        imageUrl: string;
        durationLabel?: string;
        vesselBerth?: string;
        commanderName?: string;
        currency: CountryIso2 | string;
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

function formatEditorialDate(isoDate: string): string {
    try {
        const parsed = new Date(`${isoDate}T00:00:00`);
        return parsed.toLocaleDateString('en-US', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        });
    } catch {
        return isoDate;
    }
}

// ============================================================================
// 2. COORDINATOR COMPONENT
// ============================================================================

export function ExperienceCheckoutCoordinator({
    bookingType = 'EXPERIENCE',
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
}: ExperienceCheckoutCoordinatorProps) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [actionError, setActionError] = useState<string | null>(null);

    const isDining = bookingType === 'DINING_RESERVATION';
    const resolvedMaxGuests = experience.maxPartySize ?? 6;

    const staysList =
        eligibleStays.length > 0
            ? eligibleStays
            : activeStay
            ? [activeStay]
            : [];

    // 1. Selected Stay Folio & Settlement Account Mode
    const [selectedFolioNumber, setSelectedFolioNumber] = useState<string>(
        staysList[0]?.folioNumber || ''
    );

    const resolvedStay =
        staysList.find(function (s) {
            return s.folioNumber === selectedFolioNumber;
        }) ||
        staysList[0] ||
        null;

    const [settlementMode, setSettlementMode] = useState<SettlementAccountMode>(
        resolvedStay?.folioNumber ? 'INSCRIBE_ROOM_FOLIO' : 'STANDALONE_CARD'
    );

    const stayCheckInIso = resolvedStay?.checkInIso || null;
    const stayCheckOutIso = resolvedStay?.checkOutIso || null;
    const initialDateIso = stayCheckInIso || new Date().toISOString().slice(0, 10);

    const firstAvailableSlot =
        departureSlots.find(function (s) {
            return !s.isFull;
        }) || departureSlots[0];

    const defaultCountryIso: CountryIso2 = initialUser?.countryIso || 'GB';
    const defaultCallingCode = STRICT_COUNTRY_PLANS[defaultCountryIso].callingCode;

    // 2. Scheduling & Form Values State
    const [formValues, setFormValues] = useState<ExperienceSchedulingFormValues>({
        selectedDateDisplay: formatEditorialDate(initialDateIso),
        selectedDateIso: initialDateIso,
        stayNightContext: resolvedStay
            ? `Folio #${resolvedStay.folioNumber} • Suite ${resolvedStay.roomUnitNumber}`
            : isDining
            ? 'Sanctuary Gastronomic Registry'
            : 'Sanctuary Private Concierge',
        isDateLocked: false,
        guestsCount: Math.min(2, resolvedMaxGuests),
        maxGuests: resolvedMaxGuests,
        selectedDepartureSlotId: firstAvailableSlot?.id || '',
        selectedProvisionIds: [],
        gastronomicDirectives: '',
        tableSeatingPreference: isDining
            ? experience.seatingOptions?.[0]?.label || undefined
            : undefined,
        leadPatronName: initialUser?.name || resolvedStay?.patronName || '',
        sanctuaryResidence:
            resolvedStay?.suiteTitle ||
            (resolvedStay?.roomUnitNumber ? `Suite ${resolvedStay.roomUnitNumber}` : 'Non-Resident Patron'),
        directPhoneCountryCode: defaultCallingCode,
        directPhoneNumber: initialUser?.phone?.replace(defaultCallingCode, '').trim() || '',
        directPhoneIso: defaultCountryIso,
        nauticalPassEmail: initialUser?.email || '',
        termsAccepted: false,
    });

    function handleSelectStay(folioNumber: string) {
        setSelectedFolioNumber(folioNumber);
        const nextStay = staysList.find(function (s) {
            return s.folioNumber === folioNumber;
        });
        if (nextStay) {
            setFormValues(function (prev) {
                const nextMin = nextStay.checkInIso || null;
                const nextMax = nextStay.checkOutIso || null;
                const currentIso = prev.selectedDateIso || '';
                const isOutOfWindow =
                    settlementMode === 'INSCRIBE_ROOM_FOLIO' &&
                    ((nextMin && currentIso < nextMin) || (nextMax && currentIso > nextMax));
                const nextDateIso = isOutOfWindow && nextMin ? nextMin : currentIso;

                return {
                    ...prev,
                    selectedDateIso: nextDateIso,
                    selectedDateDisplay: nextDateIso ? formatEditorialDate(nextDateIso) : prev.selectedDateDisplay,
                    stayNightContext: `Folio #${nextStay.folioNumber} • Suite ${nextStay.roomUnitNumber}`,
                    sanctuaryResidence: nextStay.suiteTitle || `Suite ${nextStay.roomUnitNumber}`,
                };
            });
        }
    }

    function handleSelectMode(mode: SettlementAccountMode) {
        setSettlementMode(mode);
        if (mode === 'INSCRIBE_ROOM_FOLIO' && stayCheckInIso) {
            setFormValues(function (prev) {
                const currentIso = prev.selectedDateIso || '';
                const isOutOfWindow =
                    currentIso < stayCheckInIso ||
                    (stayCheckOutIso ? currentIso > stayCheckOutIso : false);
                if (!isOutOfWindow) return prev;
                return {
                    ...prev,
                    selectedDateIso: stayCheckInIso,
                    selectedDateDisplay: formatEditorialDate(stayCheckInIso),
                };
            });
        }
    }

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
        : `${formattedShortDate}`;

    // 5. Submit Handler
    function handleConfirmReservation() {
        setActionError(null);

        const targetDate = formValues.selectedDateIso || initialDateIso;

        const payload: BookExperiencePayload = {
            bookingType,
            experienceId: isDining ? undefined : experience.id,
            experienceSlug: isDining ? undefined : experience.slug,
            diningVenueId: isDining ? experience.id : undefined,
            sanctuarySlug: experience.sanctuarySlug || 'sanctuary-positano',
            settlementMode,
            ...(settlementMode === 'INSCRIBE_ROOM_FOLIO' && resolvedStay?.folioNumber
                ? { targetBookingRef: resolvedStay.folioNumber }
                : {}),
            selectedDate: targetDate,
            departureSlotId: formValues.selectedDepartureSlotId,
            departureSlotDisplay:
                currentSlot?.label || (isDining ? 'TWILIGHT SEATING' : 'MORNING SESSION'),
            departureTime: currentSlot?.time || '12:30',
            guestsCount: formValues.guestsCount,
            selectedProvisions: selectedProvisionsSummary,
            gastronomicDirectives: formValues.gastronomicDirectives,
            tableSeatingPreference: formValues.tableSeatingPreference,
            leadPatronName: formValues.leadPatronName,
            sanctuaryResidenceUnit:
                resolvedStay?.roomUnitNumber ||
                (formValues.sanctuaryResidence.includes('Suite') ? formValues.sanctuaryResidence : undefined),
            directPhoneCountryCode: formValues.directPhoneCountryCode as CountryIso2,
            directPhoneNumber: formValues.directPhoneNumber,
            directPhoneIso: formValues.directPhoneIso || 'GB',
            nauticalPassEmail: formValues.nauticalPassEmail,
            currency: (experience.currency as CurrencyCode) || 'EUR',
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
                activeStay={resolvedStay}
                eligibleStays={staysList}
                selectedFolioNumber={selectedFolioNumber}
                onSelectStay={handleSelectStay}
                selectedMode={settlementMode}
                onSelectMode={handleSelectMode}
                disabled={isPending}
            />

            {/* Main Dual-Column Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
                {/* Left Column: Form Sections (8 Cols) */}
                <div className="lg:col-span-7 xl:col-span-8 space-y-8">
                    <ExperienceSchedulingForm
                        bookingType={bookingType}
                        experienceCategory={experience.category}
                        sanctuarySlug={experience.sanctuarySlug}
                        seatingOptions={experience.seatingOptions}
                        diningDetails={diningDetails}
                        values={formValues}
                        departureSlots={departureSlots}
                        slotBookingsByDate={slotBookingsByDate}
                        provisions={provisions}
                        currencySymbol={experience.currency}
                        minDateIso={settlementMode === 'INSCRIBE_ROOM_FOLIO' ? stayCheckInIso : null}
                        maxDateIso={settlementMode === 'INSCRIBE_ROOM_FOLIO' ? stayCheckOutIso : null}
                        operatingDays={operatingDays}
                        fullyBookedDates={fullyBookedDates}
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
                            (isDining ? 'Sanctuary Dining Salon' : 'Sanctuary Private Concierge')
                        }
                        departureTimeDisplay={departureDisplay}
                        commanderName={
                            experience.commanderName ||
                            (isDining ? 'Head Sommelier' : 'Sanctuary Liaison')
                        }
                        basePrice={experience.priceFrom * formValues.guestsCount}
                        guestsCount={formValues.guestsCount}
                        selectedProvisions={selectedProvisionsSummary}
                        membershipTierLabel={resolvedStay?.membershipTierLabel || 'Sovereign Key'}
                        courtesyDiscountPercent={
                            settlementMode === 'INSCRIBE_ROOM_FOLIO'
                                ? resolvedStay?.courtesyDiscountPercent ?? 15
                                : 0
                        }
                        settlementMode={settlementMode}
                        roomUnitNumber={resolvedStay?.roomUnitNumber || ''}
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
