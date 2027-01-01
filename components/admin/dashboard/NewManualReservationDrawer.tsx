'use client';

import React, { useState, useMemo, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
    createManualReservationAction,
    type CreateManualReservationPayload,
} from '@/lib/admin/actions/manifestActions';
import {
    ManualReservationAllocationSection,
    type ManualReservationType,
    type ManualReservationSanctuaryOption,
} from '@/components/admin/dashboard/manual-reservation/ManualReservationAllocationSection';
import {
    ManualReservationPatronSection,
    type ManualReservationPatronOption,
} from '@/components/admin/dashboard/manual-reservation/ManualReservationPatronSection';
import {
    ManualReservationFolioSection,
    type GuaranteeMode,
} from '@/components/admin/dashboard/manual-reservation/ManualReservationFolioSection';

export type {
    ManualReservationType,
    ManualReservationSanctuaryOption,
    ManualReservationPatronOption,
    GuaranteeMode,
};

export interface NewManualReservationDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    sanctuaries: ManualReservationSanctuaryOption[];
    patrons?: ManualReservationPatronOption[];
    defaultSanctuaryId?: string;
}

function getTodayIso(): string {
    return new Date().toISOString().slice(0, 10);
}

function addDaysIso(isoDate: string, days: number): string {
    const d = new Date(`${isoDate}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
}

function calculateNights(checkIn: string, checkOut: string): number {
    if (!checkIn || !checkOut) return 1;
    const start = new Date(`${checkIn}T00:00:00Z`).getTime();
    const end = new Date(`${checkOut}T00:00:00Z`).getTime();
    const diff = Math.round((end - start) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 1;
}

function formatCurrency(amount: number, currency: string = 'EUR'): string {
    return new Intl.NumberFormat('en-IE', {
        style: 'currency',
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount);
}

export function NewManualReservationDrawer({
    isOpen,
    onClose,
    sanctuaries,
    patrons = [],
    defaultSanctuaryId,
}: NewManualReservationDrawerProps) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();

    const initialSanctuary =
        sanctuaries.find((s) => s.id === defaultSanctuaryId) || sanctuaries[0];
    const initialCategory = initialSanctuary?.categories[0];
    const initialRoom = initialCategory?.roomUnits[0];
    const initialExperience = initialSanctuary?.experiences?.[0];
    const initialDining = initialSanctuary?.diningVenues?.[0];

    // Section 01 — Sanctuary & Allocation
    const [bookingType, setBookingType] =
        useState<ManualReservationType>('ACCOMMODATION');
    const [sanctuaryId, setSanctuaryId] = useState<string>(
        initialSanctuary?.id || ''
    );
    const [categoryId, setCategoryId] = useState<string>(
        initialCategory?.id || ''
    );
    const [roomUnitId, setRoomUnitId] = useState<string>(
        initialRoom?.id || ''
    );
    const [experienceId, setExperienceId] = useState<string>(
        initialExperience?.id || ''
    );
    const [diningVenueId, setDiningVenueId] = useState<string>(
        initialDining?.id || ''
    );
    const [checkInDate, setCheckInDate] = useState<string>(getTodayIso());
    const [checkOutDate, setCheckOutDate] = useState<string>(
        addDaysIso(getTodayIso(), 4)
    );
    const [scheduledDate, setScheduledDate] = useState<string>(getTodayIso());
    const [scheduledTime, setScheduledTime] = useState<string>('19:30');
    const [partySize, setPartySize] = useState<number>(2);
    const [isCalendarOpen, setIsCalendarOpen] = useState<boolean>(false);

    // Section 02 — Patron Lookup or Quick-Create
    const [patronSearch, setPatronSearch] = useState<string>('');
    const [selectedPatronId, setSelectedPatronId] = useState<string | null>(
        null
    );
    const [honorific, setHonorific] = useState<string>('Dr.');
    const [fullName, setFullName] = useState<string>('');
    const [email, setEmail] = useState<string>('');
    const [phone, setPhone] = useState<string>('');

    // Section 03 — Folio & Rate Calibration
    const [baseNightlyRate, setBaseNightlyRate] = useState<number>(
        initialCategory?.basePriceNightly ?? 1450
    );
    const [discountPercent, setDiscountPercent] = useState<number>(10);
    const [guaranteeMode, setGuaranteeMode] =
        useState<GuaranteeMode>('CARD_GUARANTEE');
    const [conciergeNotes, setConciergeNotes] = useState<string>('');

    // Feedback
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const activeSanctuary = useMemo(() => {
        return sanctuaries.find((s) => s.id === sanctuaryId) || sanctuaries[0];
    }, [sanctuaries, sanctuaryId]);

    const categories = activeSanctuary?.categories || [];
    const experiences = activeSanctuary?.experiences || [];
    const diningVenues = activeSanctuary?.diningVenues || [];

    const activeCategory = useMemo(() => {
        return categories.find((c) => c.id === categoryId) || categories[0];
    }, [categories, categoryId]);

    const roomUnits = activeCategory?.roomUnits || [];
    const currency =
        bookingType === 'ACCOMMODATION'
            ? activeCategory?.currency || 'EUR'
            : bookingType === 'EXPERIENCE'
              ? experiences.find((e) => e.id === experienceId)?.currency || 'EUR'
              : diningVenues.find((d) => d.id === diningVenueId)?.currency || 'EUR';

    const nightsCount = useMemo(() => {
        return calculateNights(checkInDate, checkOutDate);
    }, [checkInDate, checkOutDate]);

    const estimatedTotal = useMemo(() => {
        const multiplier =
            bookingType === 'ACCOMMODATION' ? nightsCount : partySize;
        const gross = baseNightlyRate * multiplier;
        const discount =
            gross * (Math.max(0, Math.min(100, discountPercent)) / 100);
        return Math.max(0, gross - discount);
    }, [bookingType, baseNightlyRate, nightsCount, partySize, discountPercent]);

    const matchingPatrons = useMemo(() => {
        const q = patronSearch.trim().toLowerCase();
        if (!q) return [];
        return patrons
            .filter(
                (p) =>
                    p.email.toLowerCase().includes(q) ||
                    (p.name && p.name.toLowerCase().includes(q)) ||
                    (p.sovereignKeyNumber &&
                        p.sovereignKeyNumber.toLowerCase().includes(q))
            )
            .slice(0, 5);
    }, [patrons, patronSearch]);

    const activeActivity =
        bookingType === 'EXPERIENCE'
            ? experiences.find((e) => e.id === experienceId)
            : bookingType === 'DINING_RESERVATION'
              ? diningVenues.find((d) => d.id === diningVenueId)
              : undefined;

    const isScheduledDateUnavailable = useMemo(() => {
        if (bookingType === 'ACCOMMODATION' || !activeActivity || !scheduledDate) {
            return false;
        }
        if (activeActivity.fullyBookedDates?.includes(scheduledDate)) {
            return true;
        }
        if (activeActivity.operatingDays && activeActivity.operatingDays.length > 0) {
            const dayOfWeek = new Date(`${scheduledDate}T00:00:00Z`).getUTCDay();
            if (!activeActivity.operatingDays.includes(dayOfWeek)) {
                return true;
            }
        }
        return false;
    }, [bookingType, activeActivity, scheduledDate]);

    const isSelectedSlotFull = useMemo(() => {
        if (bookingType === 'ACCOMMODATION' || !activeActivity || !scheduledDate || !scheduledTime) {
            return false;
        }
        const slot = activeActivity.dailySlots?.find(
            (s) => (s.time || s.id) === scheduledTime
        );
        if (!slot) return false;
        const capacity = slot.maxCapacity ?? slot.maxBookings ?? 1;
        const bookedCount =
            activeActivity.slotBookingsByDate?.[scheduledDate]?.[slot.id] ?? 0;
        return bookedCount >= capacity;
    }, [bookingType, activeActivity, scheduledDate, scheduledTime]);

    if (!isOpen) return null;

    function handleBookingTypeChange(nextType: ManualReservationType) {
        setBookingType(nextType);
        setIsCalendarOpen(false);
        if (nextType === 'ACCOMMODATION' && activeCategory) {
            setBaseNightlyRate(activeCategory.basePriceNightly);
        } else if (nextType === 'EXPERIENCE') {
            const exp =
                experiences.find((e) => e.id === experienceId) || experiences[0];
            if (exp) {
                setExperienceId(exp.id);
                setBaseNightlyRate(exp.pricePerPerson);
            }
        } else if (nextType === 'DINING_RESERVATION') {
            const din =
                diningVenues.find((d) => d.id === diningVenueId) ||
                diningVenues[0];
            if (din) {
                setDiningVenueId(din.id);
                setBaseNightlyRate(din.tastingMenuPrice ?? 180);
            }
        }
    }

    function handleSanctuaryChange(nextId: string) {
        setSanctuaryId(nextId);
        const nextSanctuary = sanctuaries.find((s) => s.id === nextId);
        const nextCat = nextSanctuary?.categories[0];
        const nextUnit = nextCat?.roomUnits[0];
        const nextExp = nextSanctuary?.experiences?.[0];
        const nextDin = nextSanctuary?.diningVenues?.[0];

        setCategoryId(nextCat?.id || '');
        setRoomUnitId(nextUnit?.id || '');
        setExperienceId(nextExp?.id || '');
        setDiningVenueId(nextDin?.id || '');

        if (bookingType === 'ACCOMMODATION' && nextCat) {
            setBaseNightlyRate(nextCat.basePriceNightly);
        } else if (bookingType === 'EXPERIENCE' && nextExp) {
            setBaseNightlyRate(nextExp.pricePerPerson);
        } else if (bookingType === 'DINING_RESERVATION' && nextDin) {
            setBaseNightlyRate(nextDin.tastingMenuPrice ?? 180);
        }
    }

    function handleCategoryChange(nextCatId: string) {
        setCategoryId(nextCatId);
        const nextCat = categories.find((c) => c.id === nextCatId);
        setRoomUnitId(nextCat?.roomUnits[0]?.id || '');
        if (nextCat) {
            setBaseNightlyRate(nextCat.basePriceNightly);
        }
    }

    function handleExperienceChange(nextExpId: string) {
        setExperienceId(nextExpId);
        const nextExp = experiences.find((e) => e.id === nextExpId);
        if (nextExp) {
            setBaseNightlyRate(nextExp.pricePerPerson);
        }
    }

    function handleDiningChange(nextDinId: string) {
        setDiningVenueId(nextDinId);
        const nextDin = diningVenues.find((d) => d.id === nextDinId);
        if (nextDin) {
            setBaseNightlyRate(nextDin.tastingMenuPrice ?? 180);
        }
    }

    function handleSelectPatron(patron: ManualReservationPatronOption) {
        setSelectedPatronId(patron.id);
        setHonorific(patron.honorific || 'Dr.');
        setFullName(patron.name || '');
        setEmail(patron.email);
        setPhone(patron.phone || '');
        setPatronSearch(
            patron.sovereignKeyNumber
                ? `${patron.sovereignKeyNumber} • ${patron.email}`
                : patron.email
        );
    }

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setErrorMessage(null);

        if (!sanctuaryId) {
            setErrorMessage('Please select a Sanctuary.');
            return;
        }
        if (bookingType === 'ACCOMMODATION' && !categoryId) {
            setErrorMessage('Please select an Accommodation Category.');
            return;
        }
        if (bookingType === 'EXPERIENCE' && !experienceId) {
            setErrorMessage('Please select an Experience.');
            return;
        }
        if (bookingType === 'DINING_RESERVATION' && !diningVenueId) {
            setErrorMessage('Please select a Dining Venue.');
            return;
        }
        if (!selectedPatronId && (!fullName.trim() || !email.trim())) {
            setErrorMessage('Patron full name and email address are required.');
            return;
        }
        if (bookingType !== 'ACCOMMODATION' && isScheduledDateUnavailable) {
            setErrorMessage(
                'The selected date is fully booked or closed. Please choose another date.'
            );
            return;
        }

        if (bookingType !== 'ACCOMMODATION' && isSelectedSlotFull) {
            setErrorMessage(
                `There is already a reservation for this time slot on ${scheduledDate}. Please choose another time or date.`
            );
            return;
        }


        const payload: CreateManualReservationPayload = {
            bookingType,
            sanctuaryId,
            accommodationCategoryId: categoryId,
            roomUnitId:
                bookingType === 'ACCOMMODATION' ? roomUnitId || null : null,
            experienceId: bookingType === 'EXPERIENCE' ? experienceId : null,
            diningVenueId:
                bookingType === 'DINING_RESERVATION' ? diningVenueId : null,
            checkInDate:
                bookingType === 'ACCOMMODATION' ? checkInDate : scheduledDate,
            checkOutDate:
                bookingType === 'ACCOMMODATION' ? checkOutDate : scheduledDate,
            scheduledTime:
                bookingType === 'ACCOMMODATION' ? null : scheduledTime,
            partySize: bookingType === 'ACCOMMODATION' ? 2 : partySize,
            existingUserId: selectedPatronId,
            honorific,
            guestName: fullName.trim(),
            guestEmail: email.trim(),
            guestPhone: phone.trim(),
            baseNightlyRate,
            discountPercent,
            currency: currency as CreateManualReservationPayload['currency'],
            guaranteeMode,
            conciergeNotes: conciergeNotes.trim(),
        };

        startTransition(async () => {
            const res = await createManualReservationAction(payload);
            if (!res.success) {
                setErrorMessage(res.message || 'Unable to inscribe reservation.');
                return;
            }
            router.refresh();
            onClose();
        });
    }

    console.log(scheduledTime)

    return (
        <div
            className="fixed inset-0 z-50 flex justify-end bg-[#1f1e1d]/40 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="manual-reservation-title"
        >
            <div className="flex-1" onClick={onClose} />

            <aside className="relative w-full max-w-135 h-full bg-[#fcf9f4] border-l border-[#e8e4dc] shadow-2xl flex flex-col">
                <header className="px-7 py-6 border-b border-[#e8e4dc] bg-[#fcf9f4] flex items-start justify-between shrink-0">
                    <div className="space-y-1">
                        <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#8e763b]">
                            Reservations Manifest &bull; Manual Entry
                        </p>
                        <h2
                            id="manual-reservation-title"
                            className="font-serif text-2xl text-[#1f1e1d] tracking-tight"
                        >
                            New Manual Reservation
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close drawer"
                        className="p-1.5 text-[#6e6a63] hover:text-[#1f1e1d] transition-colors text-lg leading-none"
                    >
                        &times;
                    </button>
                </header>

                <form
                    id="manual-reservation-form"
                    onSubmit={handleSubmit}
                    className="flex-1 overflow-y-auto px-7 py-6 space-y-8"
                >
                    {errorMessage && (
                        <div className="p-3 bg-[#f9ecea] border border-[#d9a8a2] text-xs text-[#8b2c22]">
                            {errorMessage}
                        </div>
                    )}

                    {isScheduledDateUnavailable && (
                        <div className="p-3 bg-[#f9ecea] border border-[#d9a8a2] text-xs text-[#8b2c22]">
                            The selected date ({scheduledDate}) is fully booked or closed for{' '}
                            {bookingType === 'EXPERIENCE' ? 'this experience' : 'this dining venue'}.
                            Please choose another date to continue.
                        </div>
                    )}

                    {!isScheduledDateUnavailable && isSelectedSlotFull && (
                        <div className="p-3 bg-[#f9ecea] border border-[#d9a8a2] text-xs text-[#8b2c22]">
                            There is already a reservation for this time slot on {scheduledDate}.
                            Please select another time or date.
                        </div>
                    )}


                    <ManualReservationAllocationSection
                        bookingType={bookingType}
                        onBookingTypeChange={handleBookingTypeChange}
                        sanctuaries={sanctuaries}
                        sanctuaryId={sanctuaryId}
                        onSanctuaryChange={handleSanctuaryChange}
                        categories={categories}
                        categoryId={categoryId}
                        onCategoryChange={handleCategoryChange}
                        roomUnits={roomUnits}
                        roomUnitId={roomUnitId}
                        onRoomUnitChange={setRoomUnitId}
                        experiences={experiences}
                        experienceId={experienceId}
                        onExperienceChange={handleExperienceChange}
                        diningVenues={diningVenues}
                        diningVenueId={diningVenueId}
                        onDiningVenueChange={handleDiningChange}
                        checkInDate={checkInDate}
                        checkOutDate={checkOutDate}
                        nightsCount={nightsCount}
                        isCalendarOpen={isCalendarOpen}
                        onToggleCalendar={() => setIsCalendarOpen((p) => !p)}
                        onCloseCalendar={() => setIsCalendarOpen(false)}
                        onApplyDates={({ checkIn, checkOut }) => {
                            setCheckInDate(checkIn);
                            setCheckOutDate(checkOut);
                        }}
                        scheduledDate={scheduledDate}
                        onScheduledDateChange={setScheduledDate}
                        scheduledTime={scheduledTime}
                        onScheduledTimeChange={setScheduledTime}
                        partySize={partySize}
                        onPartySizeChange={setPartySize}
                    />

                    <ManualReservationPatronSection
                        patronSearch={patronSearch}
                        onPatronSearchChange={(val) => {
                            setPatronSearch(val);
                            if (selectedPatronId) setSelectedPatronId(null);
                        }}
                        selectedPatronId={selectedPatronId}
                        matchingPatrons={matchingPatrons}
                        onSelectPatron={handleSelectPatron}
                        onClearPatron={() => {
                            setSelectedPatronId(null);
                            setPatronSearch('');
                        }}
                        honorific={honorific}
                        onHonorificChange={setHonorific}
                        fullName={fullName}
                        onFullNameChange={setFullName}
                        email={email}
                        onEmailChange={setEmail}
                        phone={phone}
                        onPhoneChange={setPhone}
                    />

                    <ManualReservationFolioSection
                        bookingType={bookingType}
                        currency={currency}
                        baseNightlyRate={baseNightlyRate}
                        onBaseRateChange={setBaseNightlyRate}
                        discountPercent={discountPercent}
                        onDiscountPercentChange={setDiscountPercent}
                        guaranteeMode={guaranteeMode}
                        onGuaranteeModeChange={setGuaranteeMode}
                        conciergeNotes={conciergeNotes}
                        onConciergeNotesChange={setConciergeNotes}
                    />
                </form>

                <footer className="px-7 py-5 border-t border-[#e8e4dc] bg-[#f6f3ee] flex items-center justify-between gap-4 shrink-0">
                    <div>
                        <p className="text-[9px] font-mono uppercase tracking-[0.18em] text-[#6e6a63]">
                            Estimated Folio Total
                        </p>
                        <div className="flex items-baseline gap-1.5">
                            <span className="font-serif text-xl text-[#1f1e1d]">
                                {formatCurrency(estimatedTotal, currency)}
                            </span>
                            <span className="text-[9px] font-mono uppercase tracking-[0.12em] text-[#8e763b]">
                                Incl. VAT
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isPending}
                            className="px-4 py-2.5 text-[10px] font-mono uppercase tracking-[0.16em] bg-white border border-[#e8e4dc] text-[#1f1e1d] hover:border-[#1f1e1d] transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            form="manual-reservation-form"
                            disabled={
                                isPending ||
                                isScheduledDateUnavailable ||
                                isSelectedSlotFull
                            }
                            className="px-5 py-2.5 text-[10px] font-mono uppercase tracking-[0.16em] bg-[#1f1e1d] text-[#fcf9f4] hover:bg-[#33312f] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >

                            {isPending ? 'Inscribing...' : 'Confirm & Inscribe Reservation'}
                        </button>
                    </div>
                </footer>
            </aside>
        </div>
    );
}

export default NewManualReservationDrawer;

