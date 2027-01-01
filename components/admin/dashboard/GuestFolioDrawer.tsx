'use client';

import React, { useState, useTransition } from 'react';
import Image from 'next/image';

export interface GuestFolioLineItem {
    id: string;
    title: string;
    itemType: string;
    quantity: number;
    totalPriceDisplay: string;
    scheduledDisplay?: string | null;
    scheduledTimeDisplay?: string | null;
}

export interface GuestFolioDrawerData {
    id: string;
    bookingReference: string;
    bookingType?: 'ACCOMMODATION' | 'EXPERIENCE' | 'DINING_RESERVATION' | string;
    status: string;
    sovereignTier: 'SOVEREIGN_KEY' | 'IMPERIAL_HONORARY' | 'EXPLORER' | string;
    sovereignKeyNumber?: string | null;
    lifetimeStaysCount: number;

    // Guest & Credentials
    guestTitle?: string | null;
    guestFirstName: string;
    guestLastName: string;
    guestEmail: string;
    guestPhone: string;
    guestCountryIso?: string | null;
    accompanyingGuestName?: string | null;

    // Suite & Unit (Accommodation) / Venue & Experience
    unitCode: string;
    accommodationName: string;
    squareMeters: number;
    viewOrientation: string;
    housekeepingStatus: string;
    suiteImageUrl: string;
    partySize?: number;

    // Arrival & Transfer
    transportDesignation?: string | null;
    selectedArrivalWindowId?: string | null;
    assignedMajordomoName?: string | null;
    specialRequests?: string | null;

    // Sensory & Comfort Calibration (Accommodation only)
    roomAromaBlend?: string | null;
    aromaIntensityPercent?: number | null;
    preferredPillowLeft?: string | null;
    selectedPillowId?: string | null;
    targetTemperatureCelsius?: number | null;
    idealRoomTemperatureCelsius?: number | null;
    turndownHerbalTea?: string | null;
    preferredSoakingSalts?: string | null;

    // Dietary, Line Items & Folio
    dietaryAndCellarNuances?: string | null;
    lineItems: GuestFolioLineItem[];
    roomNightlyTotalDisplay: string;
    experiencesTotalDisplay: string;
    sovereignDiscountDisplay: string;
    taxesAndServiceDisplay: string;
    cityTaxDisplay: string;
    grandTotalDisplay: string;
    depositPaidDisplay: string;
    balanceDueDisplay: string;
    folioStatus: string;
    cardBrand?: string | null;
    cardLast4?: string | null;
    checkInDateIso?: string | null;
    checkOutDateIso?: string | null;
}

export interface GuestFolioDrawerActionResult {
    success: boolean;
    message?: string;
}

export interface GuestFolioDrawerProps {
    booking: GuestFolioDrawerData | null;
    onClose: () => void;
    onCheckInPatron?: (
        bookingId: string
    ) => Promise<GuestFolioDrawerActionResult | void> | void;
    onCheckOutPatron?: (
        bookingId: string
    ) => Promise<GuestFolioDrawerActionResult | void> | void;
    onIssueDigitalKey?: (
        bookingId: string
    ) => Promise<GuestFolioDrawerActionResult | void> | void;
    onCancelBooking?: (
        bookingId: string,
        reason?: string
    ) => Promise<GuestFolioDrawerActionResult | void> | void;
}

export function GuestFolioDrawer({
    booking,
    onClose,
    onCheckInPatron,
    onCheckOutPatron,
    onIssueDigitalKey,
    onCancelBooking,
}: GuestFolioDrawerProps) {
    const [isPending, startTransition] = useTransition();
    const [isCancelConfirmOpen, setIsCancelConfirmOpen] = useState(false);
    const [cancelReason, setCancelReason] = useState('');
    const [actionFeedback, setActionFeedback] = useState<{
        type: 'success' | 'error';
        message: string;
    } | null>(null);

    if (!booking) {
        return null;
    }

    const bookingType = booking.bookingType || 'ACCOMMODATION';
    const isAccommodation = bookingType === 'ACCOMMODATION';
    const isDining = bookingType === 'DINING_RESERVATION';
    const isExperience = bookingType === 'EXPERIENCE';

    const fullName = [
        booking.guestTitle,
        booking.guestFirstName,
        booking.guestLastName,
    ]
        .filter(Boolean)
        .join(' ');

    const isCheckedIn = booking.status === 'CHECKED_IN';
    const canAdminCancel =
        Boolean(onCancelBooking) &&
        !['CANCELLED', 'CHECKED_OUT'].includes(booking.status);

    function toLocalIsoDate(dateInput: Date | string): string {
        const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        console.log(`${y}-${m}-${day}`)
        return `${y}-${m}-${day}`;
    }

    const todayIso = toLocalIsoDate(new Date());
    const checkInIso = booking.checkInDateIso ? booking.checkInDateIso.slice(0, 10) : null;
    const checkOutIso = booking.checkOutDateIso ? booking.checkOutDateIso.slice(0, 10) : null;

    // console.log(booking.checkInDateIso, booking.checkOutDateIso, toLocalIsoDate(booking.checkInDateIso || ''), toLocalIsoDate(booking.checkOutDateIso || ''));

    const isBeforeCheckIn = Boolean(checkInIso && todayIso < checkInIso);
    const isAfterCheckOut = Boolean(checkOutIso && todayIso > checkOutIso);
    const isCheckInBlockedByDate = isBeforeCheckIn || isAfterCheckOut;

    const checkInOpensLabel = checkInIso
        ? new Date(`${checkInIso}T00:00:00Z`).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              timeZone: 'UTC',
          })
        : '';

    const primaryLineItem = booking.lineItems[0];

    const primaryScheduleLabel = [
        primaryLineItem?.scheduledDisplay,
        primaryLineItem?.scheduledTimeDisplay,
    ]
        .filter(Boolean)
        .join(' • ');


    const typeBadgeLabel = isAccommodation
        ? 'ACCOMMODATION'
        : isDining
          ? 'DINING TABLE'
          : 'EXPERIENCE';

    const aromaDisplay = booking.roomAromaBlend
        ? `${booking.roomAromaBlend}${
              typeof booking.aromaIntensityPercent === 'number'
                  ? ` (${booking.aromaIntensityPercent}%)`
                  : ''
          }`
        : 'Amalfi Neroli & Bergamot (25%)';

    const pillowDisplay =
        booking.preferredPillowLeft ||
        booking.selectedPillowId ||
        'Bespoke Goose Down';

    const tempValue =
        booking.targetTemperatureCelsius ??
        booking.idealRoomTemperatureCelsius ??
        19.5;

    function handleCheckIn() {
        if (!booking || !onCheckInPatron) return;
        setActionFeedback(null);
        startTransition(async function () {
            try {
                const res = await onCheckInPatron(booking.id);
                if (res && typeof res === 'object' && 'success' in res) {
                    if (res.success) {
                        setActionFeedback({
                            type: 'success',
                            message:
                                res.message ||
                                (isAccommodation
                                    ? 'Patron checked in & suite telemetry activated.'
                                    : isDining
                                      ? 'Patron seated & sommelier notified.'
                                      : 'Patron checked in & experience host notified.'),
                        });
                    } else {
                        setActionFeedback({
                            type: 'error',
                            message:
                                res.message || 'Unable to complete check-in.',
                        });
                    }
                } else {
                    setActionFeedback({
                        type: 'success',
                        message: isAccommodation
                            ? 'Patron checked in & suite telemetry activated.'
                            : isDining
                              ? 'Patron seated & sommelier notified.'
                              : 'Patron checked in & experience host notified.',
                    });
                }
            } catch {
                setActionFeedback({
                    type: 'error',
                    message: 'Unable to complete check-in. Please try again.',
                });
            }
        });
    }

    function handleCheckOut() {
        if (!booking || !onCheckOutPatron) return;
        setActionFeedback(null);
        startTransition(async function () {
            try {
                const res = await onCheckOutPatron(booking.id);
                if (res && typeof res === 'object' && 'success' in res) {
                    setActionFeedback({
                        type: res.success ? 'success' : 'error',
                        message:
                            res.message ||
                            (res.success
                                ? isDining
                                    ? 'Dining table closed and folio settled.'
                                    : isExperience
                                      ? 'Experience completed and folio settled.'
                                      : 'Patron checked out & folio settled.'
                                : 'Unable to complete check-out.'),
                    });
                } else {
                    setActionFeedback({
                        type: 'success',
                        message: isDining
                            ? 'Dining table closed and folio settled.'
                            : isExperience
                              ? 'Experience completed and folio settled.'
                              : 'Patron checked out & folio settled.',
                    });
                }
            } catch {
                setActionFeedback({
                    type: 'error',
                    message: 'Unable to complete check-out. Please try again.',
                });
            }
        });
    }

    function handleIssueKey() {
        if (!booking || !onIssueDigitalKey) return;
        setActionFeedback(null);
        startTransition(async function () {
            try {
                const res = await onIssueDigitalKey(booking.id);
                if (res && typeof res === 'object' && 'success' in res) {
                    setActionFeedback({
                        type: res.success ? 'success' : 'error',
                        message:
                            res.message ||
                            (res.success
                                ? '256-bit Sovereign Digital Key dispatched.'
                                : 'Unable to dispatch digital key.'),
                    });
                } else {
                    setActionFeedback({
                        type: 'success',
                        message: '256-bit Sovereign Digital Key dispatched.',
                    });
                }
            } catch {
                setActionFeedback({
                    type: 'error',
                    message: 'Unable to dispatch digital key. Please try again.',
                });
            }
        });
    }

    function handleConfirmCancel() {
        if (!booking || !onCancelBooking) return;
        setActionFeedback(null);
        startTransition(async function () {
            try {
                const res = await onCancelBooking(
                    booking.id,
                    cancelReason.trim() || undefined
                );
                if (res && typeof res === 'object' && 'success' in res) {
                    setActionFeedback({
                        type: res.success ? 'success' : 'error',
                        message:
                            res.message ||
                            (res.success
                                ? `Reservation ${booking.bookingReference} has been cancelled.`
                                : 'Unable to cancel reservation.'),
                    });
                    if (res.success) {
                        setIsCancelConfirmOpen(false);
                        setCancelReason('');
                    }
                } else {
                    setActionFeedback({
                        type: 'success',
                        message: `Reservation ${booking.bookingReference} has been cancelled.`,
                    });
                    setIsCancelConfirmOpen(false);
                    setCancelReason('');
                }
            } catch {
                setActionFeedback({
                    type: 'error',
                    message: 'Unable to cancel reservation. Please try again.',
                });
            }
        });
    }

    return (
        <aside
            aria-label={`Guest Folio Drawer for ${fullName}`}
            className="bg-[#fcf9f4] border border-[#e8e4dc] shadow-[0_8px_32px_rgba(31,30,29,0.06)]"
        >
            {/* Top Header */}
            <div className="p-5 sm:p-6 border-b border-[#e8e4dc] flex items-start justify-between gap-4">
                <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 bg-[#1f1e1d] text-[#fcf9f4] text-[9.5px] font-mono uppercase tracking-[0.14em]">
                            {typeBadgeLabel}
                        </span>
                        <span className="px-2 py-0.5 bg-[#f6f1e4] border border-[#e2d6b5] text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#8e763b]">
                            {booking.sovereignTier.replace(/_/g, ' ')}
                        </span>
                        <span className="text-[10.5px] font-mono text-[#78756d]">
                            {booking.bookingReference}
                        </span>
                        <span className="px-2 py-0.5 bg-[#e8f1ec] border border-[#cde2d6] text-[9.5px] font-mono uppercase tracking-[0.12em] text-[#2f6f4e]">
                            {booking.status.replace(/_/g, ' ')}
                        </span>
                    </div>

                    <h2 className="font-serif text-2xl sm:text-3xl font-normal tracking-tight text-[#1f1e1d]">
                        {fullName}
                    </h2>

                    <p className="text-xs font-sans text-[#55524b]">
                        {isAccommodation ? (
                            <>
                                <span className="font-medium text-[#1f1e1d]">
                                    {booking.unitCode}
                                </span>{' '}
                                &mdash; {booking.accommodationName}
                            </>
                        ) : (
                            <>
                                <span className="font-medium text-[#1f1e1d]">
                                    {primaryLineItem?.title || booking.accommodationName}
                                </span>
                                {primaryScheduleLabel && (
                                    <>
                                        <span className="mx-2 text-[#c8c2b6]">&bull;</span>
                                        <span>{primaryScheduleLabel}</span>
                                    </>
                                )}

                            </>
                        )}
                        <span className="mx-2 text-[#c8c2b6]">&bull;</span>
                        <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8e763b]">
                            Sovereign Direct
                        </span>
                    </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    <button
                        type="button"
                        onClick={() => window.print()}
                        aria-label="Print guest folio"
                        className="px-3 py-1.5 border border-[#ded9ce] bg-white text-[10px] font-mono uppercase tracking-[0.12em] text-[#55524b] hover:border-[#1f1e1d] hover:text-[#1f1e1d] transition-colors"
                    >
                        Print
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close guest folio drawer"
                        className="px-2.5 py-1.5 border border-[#ded9ce] bg-white text-[10px] font-mono uppercase tracking-[0.12em] text-[#55524b] hover:border-[#1f1e1d] hover:text-[#1f1e1d] transition-colors"
                    >
                        &#10005;
                    </button>
                </div>
            </div>

            {/* Visual Banner */}
            <div className="relative h-44 sm:h-52 w-full bg-[#1f1e1d] overflow-hidden">
                <Image
                    src={booking.suiteImageUrl}
                    alt={booking.accommodationName}
                    fill
                    className="object-cover opacity-90"
                />
                <div className="absolute inset-0 bg-linear-to-t from-[#1f1e1d]/75 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
                    {isAccommodation ? (
                        <>
                            <span className="px-2.5 py-1 bg-[#1f1e1d]/90 text-[#fcf9f4] text-[9.5px] font-mono uppercase tracking-[0.14em]">
                                {booking.viewOrientation} &bull; {booking.squareMeters} SQM
                            </span>
                            <span className="px-2.5 py-1 bg-[#fcf9f4]/95 text-[#1f1e1d] text-[9.5px] font-mono uppercase tracking-[0.14em]">
                                {booking.housekeepingStatus.replace(/_/g, ' ')}
                            </span>
                        </>
                    ) : (
                        <>
                            <span className="px-2.5 py-1 bg-[#1f1e1d]/90 text-[#fcf9f4] text-[9.5px] font-mono uppercase tracking-[0.14em]">
                                {isDining
                                    ? 'Gastronomic Inscription'
                                    : 'Curated Experience'}
                            </span>
                            {primaryScheduleLabel && (
                                <>
                                    <span className="mx-2 text-[#c8c2b6]">&bull;</span>
                                    <span>{primaryScheduleLabel}</span>
                                </>
                            )}
                        </>
                    )}
                </div>
            </div>

            {/* Drawer Body */}
            <div className="p-5 sm:p-6 space-y-6">
                {/* 01. PATRON CREDENTIALS & CONTACT */}
                <section className="space-y-3">
                    <div className="flex items-center justify-between border-b border-[#e8e4dc] pb-2">
                        <h3 className="text-[10.5px] font-mono uppercase tracking-[0.18em] text-[#8e763b]">
                            01 &bull; Patron Dossier &amp; Contact
                        </h3>
                        <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#78756d]">
                            {booking.lifetimeStaysCount}{' '}
                            {booking.lifetimeStaysCount === 1 ? 'Stay' : 'Stays'}
                        </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#f6f3ee] border border-[#e8e4dc] p-4">
                        <div>
                            <p className="text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                                Email Address
                            </p>
                            <p className="text-xs font-sans font-medium text-[#1f1e1d] mt-1 break-all">
                                {booking.guestEmail || 'Not provided'}
                            </p>
                        </div>
                        <div>
                            <p className="text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                                Direct Telephone
                            </p>
                            <p className="text-xs font-sans font-medium text-[#1f1e1d] mt-1">
                                {booking.guestPhone || 'Not provided'}
                            </p>
                        </div>
                        <div>
                            <p className="text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                                Country / Residence
                            </p>
                            <p className="text-xs font-sans font-medium text-[#1f1e1d] mt-1">
                                {booking.guestCountryIso || 'GBR'}
                            </p>
                        </div>
                        <div>
                            <p className="text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                                Accompanying Patron
                            </p>
                            <p className="text-xs font-sans font-medium text-[#1f1e1d] mt-1">
                                {booking.accompanyingGuestName || 'Solo Patron'}
                            </p>
                        </div>

                        {booking.sovereignKeyNumber && (
                            <div className="sm:col-span-2 pt-3 border-t border-[#e8e4dc] flex items-center justify-between">
                                <span className="text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                                    Sovereign Key Number
                                </span>
                                <span className="text-[11px] font-mono font-semibold tracking-[0.08em] text-[#8e763b]">
                                    {booking.sovereignKeyNumber}
                                </span>
                            </div>
                        )}
                    </div>
                </section>

                {/* 02. ARRIVAL / EXPERIENCE / DINING ORCHESTRATION */}
                <section className="space-y-3">
                    <div className="flex items-center justify-between border-b border-[#e8e4dc] pb-2">
                        <h3 className="text-[10.5px] font-mono uppercase tracking-[0.18em] text-[#8e763b]">
                            {isAccommodation
                                ? '02 • Arrival & Transfer Orchestration'
                                : isDining
                                  ? '02 • Table & Seating Orchestration'
                                  : '02 • Expedition & Host Orchestration'}
                        </h3>
                        <span className="px-2 py-0.5 bg-[#f6f1e4] border border-[#e2d6b5] text-[9px] font-mono uppercase tracking-[0.12em] text-[#8e763b]">
                            {isAccommodation
                                ? 'Transit Active'
                                : isDining
                                  ? 'Table Allocated'
                                  : 'Host Assigned'}
                        </span>
                    </div>

                    <div className="bg-[#f6f3ee] border border-[#e8e4dc] divide-y divide-[#e8e4dc]">
                        {isAccommodation ? (
                            <>
                                <div className="px-4 py-3 flex items-center justify-between gap-4">
                                    <span className="text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                                        Arrival Transfer
                                    </span>
                                    <span className="text-xs font-sans font-medium text-[#1f1e1d] text-right">
                                        {booking.transportDesignation ||
                                            'Private Riva Aquarama Transfer'}
                                    </span>
                                </div>
                                <div className="px-4 py-3 flex items-center justify-between gap-4">
                                    <span className="text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                                        Arrival Window
                                    </span>
                                    <span className="text-xs font-sans text-[#1f1e1d] text-right">
                                        {booking.selectedArrivalWindowId ||
                                            '14:00 – 15:00 CEST'}
                                    </span>
                                </div>
                                <div className="px-4 py-3 flex items-center justify-between gap-4">
                                    <span className="text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                                        Assigned Majordomo
                                    </span>
                                    <span className="text-xs font-sans font-medium text-[#1f1e1d] text-right">
                                        {booking.assignedMajordomoName ||
                                            'Matteo Bellini'}
                                    </span>
                                </div>
                            </>
                        ) : (
                            <>
                                <div className="px-4 py-3 flex items-center justify-between gap-4">
                                    <span className="text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                                        Allocation
                                    </span>
                                    <span className="text-xs font-sans font-medium text-[#1f1e1d] text-right">
                                        {primaryLineItem?.title ||
                                            booking.accommodationName}
                                    </span>
                                </div>
                                <div className="px-4 py-3 flex items-center justify-between gap-4">
                                    <span className="text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                                        Scheduled Date &amp; Time
                                    </span>
                                    <span className="text-xs font-sans text-[#1f1e1d] text-right">
                                        {primaryScheduleLabel || 'TBD'}
                                    </span>
                                </div>
                                <div className="px-4 py-3 flex items-center justify-between gap-4">
                                    <span className="text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                                        Party Complement
                                    </span>
                                    <span className="text-xs font-sans text-[#1f1e1d] text-right">
                                        {booking.partySize ||
                                            primaryLineItem?.quantity ||
                                            2}{' '}
                                        Guests
                                    </span>
                                </div>
                                {booking.assignedMajordomoName && (
                                    <div className="px-4 py-3 flex items-center justify-between gap-4">
                                        <span className="text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                                            Sanctuary Liaison
                                        </span>
                                        <span className="text-xs font-sans font-medium text-[#1f1e1d] text-right">
                                            {booking.assignedMajordomoName}
                                        </span>
                                    </div>
                                )}
                            </>
                        )}

                        {booking.specialRequests && (
                            <div className="px-4 py-3 space-y-1">
                                <p className="text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                                    Special Directives
                                </p>
                                <p className="text-xs font-sans text-[#1f1e1d] leading-relaxed whitespace-pre-line">
                                    {booking.specialRequests}
                                </p>
                            </div>
                        )}

                        {booking.dietaryAndCellarNuances && (
                            <div className="px-4 py-3 space-y-1">
                                <p className="text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                                    Dietary &amp; Cellar Notes
                                </p>
                                <p className="text-xs font-sans text-[#1f1e1d] leading-relaxed">
                                    {booking.dietaryAndCellarNuances}
                                </p>
                            </div>
                        )}
                    </div>
                </section>

                {/* 03. IN-SUITE SENSORY & COMFORT CALIBRATION (Accommodation Only) */}
                {isAccommodation && (
                    <section className="space-y-3">
                        <div className="flex items-center justify-between border-b border-[#e8e4dc] pb-2">
                            <h3 className="text-[10.5px] font-mono uppercase tracking-[0.18em] text-[#8e763b]">
                                03 &bull; In-Suite Sensory Calibration
                            </h3>
                            <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#78756d]">
                                Pre-Arrival Staging
                            </span>
                        </div>

                        <div className="divide-y divide-[#e8e4dc] border border-[#e8e4dc] bg-[#f6f3ee]">
                            <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                                <span className="text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                                    Ambient Aroma
                                </span>
                                <span className="text-xs font-sans text-[#1f1e1d] text-right">
                                    {aromaDisplay}
                                </span>
                            </div>
                            <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                                <span className="text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                                    Pillow Configuration
                                </span>
                                <span className="text-xs font-sans text-[#1f1e1d] text-right">
                                    {pillowDisplay}
                                </span>
                            </div>
                            <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                                <span className="text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                                    Suite Temperature
                                </span>
                                <span className="text-xs font-sans text-[#1f1e1d] text-right">
                                    {tempValue}&deg;C
                                </span>
                            </div>
                            <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                                <span className="text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                                    Evening Turndown Tea
                                </span>
                                <span className="text-xs font-sans text-[#1f1e1d] text-right">
                                    {booking.turndownHerbalTea || 'Wild Chamomile'}
                                </span>
                            </div>
                            <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                                <span className="text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                                    Thermal Bath Salts
                                </span>
                                <span className="text-xs font-sans text-[#1f1e1d] text-right">
                                    {booking.preferredSoakingSalts ||
                                        'Volcanic Sulfur Mineral'}
                                </span>
                            </div>
                        </div>
                    </section>
                )}

                {/* 04. FOLIO SETTLEMENT & LINE ITEMS */}
                <section className="space-y-3">
                    <div className="flex items-center justify-between border-b border-[#e8e4dc] pb-2">
                        <h3 className="text-[10.5px] font-mono uppercase tracking-[0.18em] text-[#8e763b]">
                            {isAccommodation ? '04' : '03'} &bull; Folio Settlement &amp;
                            Ledger
                        </h3>
                        <span className="text-[10px] font-mono uppercase tracking-widest text-[#78756d]">
                            {booking.folioStatus}
                            {booking.cardLast4
                                ? ` • ${booking.cardBrand || 'CARD'} •••• ${booking.cardLast4}`
                                : ''}
                        </span>
                    </div>

                    <div className="bg-[#f6f3ee] border border-[#e8e4dc] p-4 space-y-2.5 text-xs">
                        {isAccommodation && (
                            <div className="flex justify-between text-[#55524b]">
                                <span>Room Nightly Total</span>
                                <span className="font-mono text-[#1f1e1d]">
                                    {booking.roomNightlyTotalDisplay}
                                </span>
                            </div>
                        )}
                        <div className="flex justify-between text-[#55524b]">
                            <span>
                                {isDining
                                    ? `Dining & Provisions (${booking.lineItems.length})`
                                    : `Curated Experiences (${booking.lineItems.length})`}
                            </span>
                            <span className="font-mono text-[#1f1e1d]">
                                {booking.experiencesTotalDisplay}
                            </span>
                        </div>
                        {booking.lineItems.length > 0 && (
                            <div className="pt-2 pb-1 space-y-1.5 border-t border-dashed border-[#ded9ce]">
                                {booking.lineItems.map(function (item) {
                                    return (
                                        <div
                                            key={item.id}
                                            className="flex justify-between text-[11px] text-[#78756d]"
                                        >
                                            <span>
                                                {item.title} &times;{' '}
                                                {item.quantity}
                                            </span>
                                            <span className="font-mono text-[#55524b]">
                                                {item.totalPriceDisplay}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                        <div className="flex justify-between text-[#55524b]">
                            <span>Sovereign Courtesy Discount</span>
                            <span className="font-mono text-[#2f6f4e]">
                                -{booking.sovereignDiscountDisplay}
                            </span>
                        </div>
                        <div className="flex justify-between text-[#55524b]">
                            <span>Taxes &amp; City Tax</span>
                            <span className="font-mono text-[#1f1e1d]">
                                {booking.taxesAndServiceDisplay} +{' '}
                                {booking.cityTaxDisplay}
                            </span>
                        </div>
                        <div className="pt-2.5 border-t border-[#e8e4dc] flex justify-between font-semibold text-[#1f1e1d]">
                            <span className="font-serif text-sm">Grand Total</span>
                            <span className="font-mono text-sm">
                                {booking.grandTotalDisplay}
                            </span>
                        </div>
                        <div className="flex justify-between text-[11px] text-[#78756d]">
                            <span>
                                Deposit Paid: {booking.depositPaidDisplay}
                            </span>
                            <span>
                                Balance Due: {booking.balanceDueDisplay}
                            </span>
                        </div>
                    </div>
                </section>

                {/* Feedback Banner */}
                {actionFeedback && (
                    <div
                        role="status"
                        className={
                            actionFeedback.type === 'error'
                                ? 'px-4 py-2.5 bg-[#fdf3f3] border border-[#e8c4c4] text-xs font-mono text-[#9e3f3f]'
                                : 'px-4 py-2.5 bg-[#e8f1ec] border border-[#cde2d6] text-xs font-mono text-[#2f6f4e]'
                        }
                    >
                        {actionFeedback.message}
                    </div>
                )}

                {/* Inline Admin Cancellation Confirmation */}
                {isCancelConfirmOpen && canAdminCancel && (
                    <div className="p-4 bg-[#fdf3f3] border border-[#e8c4c4] space-y-3">
                        <div className="space-y-1">
                            <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#9e3f3f]">
                                Confirm Reservation Cancellation
                            </p>
                            <p className="text-xs text-[#55524b]">
                                Cancelling {booking.bookingReference} will void any
                                open authorization hold (or mark settled funds for
                                refund) and notify the patron via email.
                            </p>
                        </div>
                        <input
                            type="text"
                            value={cancelReason}
                            onChange={(e) => setCancelReason(e.target.value)}
                            placeholder="Optional concierge note (included in patron email)..."
                            className="w-full bg-white border border-[#e8c4c4] px-3 py-2 text-xs text-[#1f1e1d] placeholder:text-[#9b958c] focus:outline-none focus:border-[#9e3f3f]"
                        />
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                disabled={isPending}
                                onClick={handleConfirmCancel}
                                className="flex-1 py-2.5 px-3 bg-[#9e3f3f] text-[#fcf9f4] text-[10px] font-mono uppercase tracking-[0.14em] hover:bg-[#823232] transition-colors disabled:opacity-50"
                            >
                                {isPending
                                    ? 'Cancelling...'
                                    : 'Confirm Cancellation'}
                            </button>
                            <button
                                type="button"
                                disabled={isPending}
                                onClick={() => {
                                    setIsCancelConfirmOpen(false);
                                    setCancelReason('');
                                }}
                                className="py-2.5 px-4 bg-white border border-[#ded9ce] text-[#55524b] text-[10px] font-mono uppercase tracking-[0.14em] hover:border-[#1f1e1d] transition-colors disabled:opacity-50"
                            >
                                Keep
                            </button>
                        </div>
                    </div>
                )}

                {/* Bottom Action Bar */}
                <div className="pt-2 space-y-2.5">
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                        {isCheckedIn && onCheckOutPatron ? (
                            <button
                                type="button"
                                disabled={isPending}
                                onClick={handleCheckOut}
                                className="flex-1 py-3 px-4 bg-[#1f1e1d] text-[#fcf9f4] text-[10.5px] font-mono uppercase tracking-[0.16em] hover:bg-[#33312e] transition-colors disabled:opacity-50"
                            >
                                {isPending
                                    ? 'Settling...'
                                    : isDining
                                      ? 'Close Table & Settle'
                                      : isExperience
                                        ? 'Complete & Settle'
                                        : 'Check-Out & Settle Folio'}
                            </button>
                        ) : (
                            <button
                                type="button"
                                disabled={
                                    isPending ||
                                    isCheckedIn ||
                                    isCheckInBlockedByDate ||
                                    booking.status === 'CANCELLED' ||
                                    booking.status === 'CHECKED_OUT'
                                }
                                onClick={handleCheckIn}
                                className="flex-1 py-3 px-4 bg-[#1f1e1d] text-[#fcf9f4] text-[10.5px] font-mono uppercase tracking-[0.16em] hover:bg-[#33312e] transition-colors disabled:opacity-50"
                            >
                                {booking.status === 'CANCELLED'
                                    ? 'Reservation Cancelled'
                                    : booking.status === 'CHECKED_OUT'
                                      ? 'Checked Out • Folio Settled'
                                      : isCheckedIn
                                        ? isDining
                                            ? 'Patron Seated'
                                            : 'Patron Checked In'
                                        : isBeforeCheckIn
                                          ? `Check-In Opens ${checkInOpensLabel}`
                                          : isAfterCheckOut
                                            ? 'Stay Window Passed'
                                            : isDining
                                              ? 'Seat Patron'
                                              : isExperience
                                                ? 'Check-In for Experience'
                                                : 'Check-In Patron'}
                            </button>
                        )}
                        {isAccommodation && (
                            <button
                                type="button"
                                disabled={
                                    isPending || booking.status === 'CANCELLED'
                                }
                                onClick={handleIssueKey}
                                className="flex-1 py-3 px-4 bg-[#f6f3ee] border border-[#ded9ce] text-[#1f1e1d] text-[10.5px] font-mono uppercase tracking-[0.16em] hover:border-[#1f1e1d] transition-colors disabled:opacity-50"
                            >
                                Issue Digital Key
                            </button>
                        )}
                    </div>

                    {canAdminCancel && !isCancelConfirmOpen && (
                        <button
                            type="button"
                            disabled={isPending}
                            onClick={() => setIsCancelConfirmOpen(true)}
                            className="w-full py-2.5 px-4 bg-white border border-[#e8c4c4] text-[#9e3f3f] text-[10px] font-mono uppercase tracking-[0.16em] hover:bg-[#fdf3f3] transition-colors disabled:opacity-50"
                        >
                            Cancel Reservation
                        </button>
                    )}
                </div>
            </div>
        </aside>
    );
}

export default GuestFolioDrawer;