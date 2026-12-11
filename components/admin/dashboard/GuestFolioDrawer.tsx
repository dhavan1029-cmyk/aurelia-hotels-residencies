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
}

export interface GuestFolioDrawerData {
    id: string;
    bookingReference: string;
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

    // Suite & Unit
    unitCode: string;
    accommodationName: string;
    squareMeters: number;
    viewOrientation: string;
    housekeepingStatus: string;
    suiteImageUrl: string;

    // Arrival & Transfer
    transportDesignation?: string | null;
    selectedArrivalWindowId?: string | null;
    assignedMajordomoName?: string | null;
    specialRequests?: string | null;

    // Sensory & Comfort Calibration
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
}

export interface GuestFolioDrawerProps {
    booking: GuestFolioDrawerData | null;
    onClose: () => void;
    onCheckInPatron?: (bookingId: string) => Promise<void> | void;
    onIssueDigitalKey?: (bookingId: string) => Promise<void> | void;
}

export function GuestFolioDrawer({
    booking,
    onClose,
    onCheckInPatron,
    onIssueDigitalKey,
}: GuestFolioDrawerProps) {
    const [isPending, startTransition] = useTransition();
    const [actionFeedback, setActionFeedback] = useState<string | null>(null);

    if (!booking) {
        return null;
    }

    const fullName = [
        booking.guestTitle,
        booking.guestFirstName,
        booking.guestLastName,
    ]
        .filter(Boolean)
        .join(' ');

    const isCheckedIn = booking.status === 'CHECKED_IN';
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
            await onCheckInPatron(booking.id);
            setActionFeedback('Patron checked in & suite telemetry activated.');
        });
    }

    function handleIssueKey() {
        if (!booking || !onIssueDigitalKey) return;
        setActionFeedback(null);
        startTransition(async function () {
            await onIssueDigitalKey(booking.id);
            setActionFeedback('256-bit Sovereign Digital Key dispatched.');
        });
    }

    return (
        <aside
            aria-label={`Guest Folio Drawer for ${fullName}`}
            className="bg-[#fcf9f4] border border-[#e8e4dc] shadow-[0_8px_32px_rgba(31,30,29,0.06)]"
        >
            {/* Top Header */}
            <div className="p-5 sm:p-6 border-b border-[#e8e4dc] flex items-start justify-between gap-4">
                <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 bg-[#f6f1e4] border border-[#e2d6b5] text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#8e763b]">
                            {booking.sovereignTier}
                        </span>
                        <span className="text-[10.5px] font-mono text-[#78756d]">
                            {booking.bookingReference}
                        </span>
                        <span className="px-2 py-0.5 bg-[#e8f1ec] border border-[#cde2d6] text-[9.5px] font-mono uppercase tracking-[0.12em] text-[#2f6f4e]">
                            {booking.status}
                        </span>
                    </div>

                    <h2 className="font-serif text-2xl sm:text-3xl font-normal text-[#1f1e1d]">
                        {fullName}
                    </h2>

                    <p className="text-xs font-sans text-[#55524b]">
                        <span className="font-medium text-[#1f1e1d]">
                            {booking.unitCode}
                        </span>{' '}
                        &mdash; {booking.accommodationName}
                        <span className="mx-2 text-[#c8c2b6]">&bull;</span>
                        <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8e763b]">
                            SOVEREIGN_DIRECT
                        </span>
                    </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    <button
                        type="button"
                        onClick={() => window.print()}
                        aria-label="Print guest folio"
                        className="px-2.5 py-1.5 border border-[#ded9ce] bg-white text-[10px] font-mono uppercase tracking-[0.12em] text-[#55524b] hover:border-[#1f1e1d] hover:text-[#1f1e1d] transition-colors"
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

            {/* Suite Visual Banner */}
            <div className="relative h-44 sm:h-52 w-full bg-[#1f1e1d] overflow-hidden">
                <Image
                    src={booking.suiteImageUrl}
                    alt={booking.accommodationName}
                    fill
                    className="object-cover opacity-90"
                />
                <div className="absolute inset-0 bg-linear-to-t from-[#1f1e1d]/70 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2.5 py-1 bg-[#1f1e1d]/90 text-[#fcf9f4] text-[9.5px] font-mono uppercase tracking-[0.14em]">
                        {booking.viewOrientation} &bull; {booking.squareMeters} SQM
                    </span>
                    <span className="px-2.5 py-1 bg-[#fcf9f4]/95 text-[#1f1e1d] text-[9.5px] font-mono uppercase tracking-[0.14em]">
                        {booking.housekeepingStatus}
                    </span>
                </div>
            </div>

            {/* Drawer Body */}
            <div className="p-5 sm:p-6 space-y-6">
                {/* 1. PATRON CREDENTIALS & CONTACT */}
                <section className="space-y-3">
                    <div className="flex items-center justify-between border-b border-[#e8e4dc] pb-2">
                        <h3 className="text-[10.5px] font-mono uppercase tracking-[0.18em] text-[#8e763b]">
                            1. PATRON CREDENTIALS &amp; CONTACT
                        </h3>
                        <span className="text-[10.5px] font-mono text-[#78756d]">
                            lifetimeStaysCount: {booking.lifetimeStaysCount}
                        </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#f6f3ee] border border-[#e8e4dc] p-4">
                        <div>
                            <p className="text-[10px] font-mono text-[#78756d]">
                                guestEmail
                            </p>
                            <p className="text-xs font-medium text-[#1f1e1d] mt-0.5 break-all">
                                {booking.guestEmail}
                            </p>
                        </div>
                        <div>
                            <p className="text-[10px] font-mono text-[#78756d]">
                                guestPhone
                            </p>
                            <p className="text-xs font-medium text-[#1f1e1d] mt-0.5">
                                {booking.guestPhone}
                            </p>
                        </div>
                        <div>
                            <p className="text-[10px] font-mono text-[#78756d]">
                                guestCountryIso
                            </p>
                            <p className="text-xs font-medium text-[#1f1e1d] mt-0.5">
                                {booking.guestCountryIso || 'GBR'}
                            </p>
                        </div>
                        <div>
                            <p className="text-[10px] font-mono text-[#78756d]">
                                accompanyingGuestName
                            </p>
                            <p className="text-xs font-medium text-[#1f1e1d] mt-0.5">
                                {booking.accompanyingGuestName || 'Solo Patron'}
                            </p>
                        </div>

                        {booking.sovereignKeyNumber && (
                            <div className="sm:col-span-2 pt-2 border-t border-[#e8e4dc] flex items-center justify-between">
                                <span className="text-[10px] font-mono text-[#78756d]">
                                    sovereignKeyNumber
                                </span>
                                <span className="text-[11px] font-mono font-semibold text-[#8e763b]">
                                    {booking.sovereignKeyNumber}
                                </span>
                            </div>
                        )}
                    </div>
                </section>

                {/* 2. ARRIVAL & TRANSFER ORCHESTRATION */}
                <section className="space-y-3">
                    <div className="flex items-center justify-between border-b border-[#e8e4dc] pb-2">
                        <h3 className="text-[10.5px] font-mono uppercase tracking-[0.18em] text-[#8e763b]">
                            2. ARRIVAL &amp; TRANSFER ORCHESTRATION
                        </h3>
                        <span className="px-2 py-0.5 bg-[#f6f1e4] border border-[#e2d6b5] text-[9px] font-mono uppercase tracking-[0.12em] text-[#8e763b]">
                            TRANSIT ACTIVE
                        </span>
                    </div>

                    <div className="bg-[#f6f3ee] border border-[#e8e4dc] p-4 space-y-2.5">
                        <p className="text-xs font-medium text-[#1f1e1d]">
                            {booking.transportDesignation ||
                                'Private Riva Aquarama Transfer'}
                        </p>
                        <p className="text-[11px] font-sans text-[#55524b]">
                            Arrival Window:{' '}
                            <span className="text-[#1f1e1d]">
                                {booking.selectedArrivalWindowId || '14:00 - 15:00 CEST'}
                            </span>
                        </p>
                        <p className="text-[11px] font-sans text-[#55524b]">
                            assignedMajordomo:{' '}
                            <span className="font-medium text-[#1f1e1d]">
                                {booking.assignedMajordomoName || 'Matteo Bellini'}
                            </span>
                        </p>
                        {booking.specialRequests && (
                            <p className="text-[11px] font-sans text-[#55524b] pt-2 border-t border-[#e8e4dc]">
                                <span className="font-mono text-[10px] text-[#78756d] mr-1.5">
                                    specialRequests:
                                </span>
                                {booking.specialRequests}
                            </p>
                        )}
                    </div>
                </section>

                {/* 3. IN-SUITE SENSORY & COMFORT CALIBRATION */}
                <section className="space-y-3">
                    <div className="flex items-center justify-between border-b border-[#e8e4dc] pb-2">
                        <h3 className="text-[10.5px] font-mono uppercase tracking-[0.18em] text-[#8e763b]">
                            3. IN-SUITE SENSORY &amp; COMFORT CALIBRATION
                        </h3>
                        <span className="text-[10px] font-mono text-[#78756d]">
                            Housekeeping Inspected
                        </span>
                    </div>

                    <div className="divide-y divide-[#e8e4dc] border border-[#e8e4dc] bg-[#f6f3ee]">
                        <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                            <span className="text-[11px] font-mono text-[#55524b]">
                                roomAromaBlend
                            </span>
                            <span className="text-xs font-sans text-[#1f1e1d] text-right">
                                {aromaDisplay}
                            </span>
                        </div>
                        <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                            <span className="text-[11px] font-mono text-[#55524b]">
                                preferredPillowLeft
                            </span>
                            <span className="text-xs font-sans text-[#1f1e1d] text-right">
                                {pillowDisplay}
                            </span>
                        </div>
                        <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                            <span className="text-[11px] font-mono text-[#55524b]">
                                targetTemperatureCelsius
                            </span>
                            <span className="text-xs font-sans text-[#1f1e1d] text-right">
                                {tempValue}&deg;C
                            </span>
                        </div>
                        <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                            <span className="text-[11px] font-mono text-[#55524b]">
                                turndownHerbalTea
                            </span>
                            <span className="text-xs font-sans text-[#1f1e1d] text-right">
                                {booking.turndownHerbalTea || 'Wild Chamomile'}
                            </span>
                        </div>
                        <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                            <span className="text-[11px] font-mono text-[#55524b]">
                                preferredSoakingSalts
                            </span>
                            <span className="text-xs font-sans text-[#1f1e1d] text-right">
                                {booking.preferredSoakingSalts ||
                                    'Volcanic Sulfur Mineral'}
                            </span>
                        </div>
                    </div>
                </section>

                {/* 4. FOLIO SETTLEMENT & LINE ITEMS */}
                <section className="space-y-3">
                    <div className="flex items-center justify-between border-b border-[#e8e4dc] pb-2">
                        <h3 className="text-[10.5px] font-mono uppercase tracking-[0.18em] text-[#8e763b]">
                            4. FOLIO SETTLEMENT &amp; LINE ITEMS
                        </h3>
                        <span className="text-[10px] font-mono text-[#78756d]">
                            {booking.folioStatus}
                            {booking.cardLast4
                                ? ` • ${booking.cardBrand || 'CARD'} •••• ${booking.cardLast4}`
                                : ''}
                        </span>
                    </div>

                    <div className="bg-[#f6f3ee] border border-[#e8e4dc] p-4 space-y-2 text-xs">
                        <div className="flex justify-between text-[#55524b]">
                            <span>Room Nightly Total</span>
                            <span className="font-mono text-[#1f1e1d]">
                                {booking.roomNightlyTotalDisplay}
                            </span>
                        </div>
                        <div className="flex justify-between text-[#55524b]">
                            <span>Curated Experiences ({booking.lineItems.length})</span>
                            <span className="font-mono text-[#1f1e1d]">
                                {booking.experiencesTotalDisplay}
                            </span>
                        </div>
                        <div className="flex justify-between text-[#55524b]">
                            <span>Sovereign Courtesy Discount</span>
                            <span className="font-mono text-[#2f6f4e]">
                                -{booking.sovereignDiscountDisplay}
                            </span>
                        </div>
                        <div className="flex justify-between text-[#55524b]">
                            <span>Taxes &amp; City Tax</span>
                            <span className="font-mono text-[#1f1e1d]">
                                {booking.taxesAndServiceDisplay} + {booking.cityTaxDisplay}
                            </span>
                        </div>
                        <div className="pt-2 border-t border-[#e8e4dc] flex justify-between font-semibold text-[#1f1e1d]">
                            <span>Grand Total</span>
                            <span className="font-mono">{booking.grandTotalDisplay}</span>
                        </div>
                        <div className="flex justify-between text-[11px] text-[#78756d]">
                            <span>Deposit Paid: {booking.depositPaidDisplay}</span>
                            <span>Balance Due: {booking.balanceDueDisplay}</span>
                        </div>
                    </div>
                </section>

                {/* Feedback Banner */}
                {actionFeedback && (
                    <div
                        role="status"
                        className="px-4 py-2.5 bg-[#e8f1ec] border border-[#cde2d6] text-xs font-mono text-[#2f6f4e]"
                    >
                        {actionFeedback}
                    </div>
                )}

                {/* Bottom Action Bar */}
                <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <button
                        type="button"
                        disabled={isPending || isCheckedIn}
                        onClick={handleCheckIn}
                        className="flex-1 py-3 px-4 bg-[#1f1e1d] text-[#fcf9f4] text-[10.5px] font-mono uppercase tracking-[0.16em] hover:bg-[#33312e] transition-colors disabled:opacity-50"
                    >
                        {isCheckedIn ? 'Patron Checked In' : 'Check-In Patron'}
                    </button>
                    <button
                        type="button"
                        disabled={isPending}
                        onClick={handleIssueKey}
                        className="flex-1 py-3 px-4 bg-[#f6f3ee] border border-[#ded9ce] text-[#1f1e1d] text-[10.5px] font-mono uppercase tracking-[0.16em] hover:border-[#1f1e1d] transition-colors disabled:opacity-50"
                    >
                        Issue Digital Key
                    </button>
                </div>
            </div>
        </aside>
    );
}

export default GuestFolioDrawer;