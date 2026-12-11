'use client';

import React, { useState } from 'react';

export type DossierInspectorTab = 'SENSORY' | 'HISTORY';

export interface PatronBookingHistoryItem {
    id: string;
    bookingReference: string;
    bookingType: string;
    sanctuaryName: string;
    accommodationName: string;
    unitCode: string | null;
    checkInDisplay: string;
    checkOutDisplay: string;
    numberOfNights: number;
    status: string;
    currency: string;
    grandTotal: number;
}

export interface PatronCompanionItem {
    name: string;
    relationship?: string;
    clearanceLevel?: string;
}

export interface PatronDossierDetail {
    id: string;
    sovereignKeyNumber: string;
    title: string;
    fullName: string;
    email: string;
    phoneNumber: string | null;
    nationality: string;
    sovereignTier: 'EXPLORER' | 'SOVEREIGN_KEY' | 'IMPERIAL_HONORARY' | string;
    lifetimeStaysCount: number;
    lifetimeSpendTotal: number;
    majordomoName: string | null;
    majordomoRole: string | null;
    isInHouse: boolean;
    currentSuiteCode: string | null;
    // GuestProfile Sensory & Epicurean Fields
    verbalConciergePin: string | null;
    confidentialityLevel: string | null;
    roomAromaBlend: string | null;
    aromaIntensityPercent: number | null;
    atomizationProtocolActive: boolean;
    preferredMattress: string | null;
    preferredPillowLeft: string | null;
    preferredPillowRight: string | null;
    idealRoomTemperatureCelsius: number | null;
    motorizedBlackoutLouverActive: boolean;
    amberDawnSequenceActive: boolean;
    circadianWakeHour: string | null;
    circadianWarmEveningDimHour: string | null;
    turndownHerbalTea: string | null;
    preferredSoakingSalts: string | null;
    preferredChampagneOrCru: string | null;
    arrivalMineralWater: string | null;
    morningBaristaRitual: string | null;
    baristaScheduleHour: string | null;
    dietaryRestrictions: string[];
    registeredCompanions: PatronCompanionItem[];
    // Stay History & Folios
    bookings: PatronBookingHistoryItem[];
}

export interface PatronDossierInspectorProps {
    patron: PatronDossierDetail | null;
    onLogNuance?: (patronId: string, nuanceNote: string) => Promise<void> | void;
    isLoggingNuance?: boolean;
}

function formatEnumLabel(value: string | null | undefined): string {
    if (!value) return 'Standard';
    return value
        .toLowerCase()
        .split('_')
        .map(function (word) {
            return word.charAt(0).toUpperCase() + word.slice(1);
        })
        .join(' ');
}

function formatCurrency(amount: number, currency: string = 'EUR'): string {
    return new Intl.NumberFormat('en-IE', {
        style: 'currency',
        currency: currency || 'EUR',
        maximumFractionDigits: 0,
    }).format(amount);
}

function resolveBookingStatusBadge(status: string): string {
    switch (status) {
        case 'CHECKED_IN':
            return 'bg-[#eef4f0] text-[#3f6a4f] border-[#3f6a4f]/30';
        case 'CONFIRMED':
            return 'bg-[#f6f3ee] text-[#8e763b] border-[#bfa76f]/50';
        case 'CHECKED_OUT':
            return 'bg-white text-[#55524b] border-[#ded9ce]';
        case 'CANCELLED':
            return 'bg-[#fdf2f2] text-[#9b2c2c] border-[#9b2c2c]/30';
        default:
            return 'bg-white text-[#78756d] border-[#ded9ce]';
    }
}

export function PatronDossierInspector({
    patron,
    onLogNuance,
    isLoggingNuance = false,
}: PatronDossierInspectorProps) {
    const [activeTab, setActiveTab] = useState<DossierInspectorTab>('SENSORY');
    const [showPin, setShowPin] = useState<boolean>(false);
    const [copiedKey, setCopiedKey] = useState<boolean>(false);
    const [isNuanceFormOpen, setIsNuanceFormOpen] = useState<boolean>(false);
    const [nuanceText, setNuanceText] = useState<string>('');

    function handleCopyKey() {
        if (!patron) return;
        navigator.clipboard.writeText(patron.sovereignKeyNumber);
        setCopiedKey(true);
        setTimeout(() => {
            setCopiedKey(false);
        }, 2000);
    }

    async function handleNuanceSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!patron || !nuanceText.trim() || !onLogNuance) return;
        await onLogNuance(patron.id, nuanceText.trim());
        setNuanceText('');
        setIsNuanceFormOpen(false);
    }

    if (!patron) {
        return (
            <aside
                aria-label="Patron Dossier Inspector"
                className="bg-[#fcf9f4] border border-[#e8e4dc] p-8 text-center space-y-2 sticky top-6"
            >
                <span className="block text-[10px] font-mono uppercase tracking-[0.18em] text-[#8e763b]">
                    Dossier Standby
                </span>
                <h2 className="font-serif text-xl text-[#1f1e1d]">
                    Select a Patron Record
                </h2>
                <p className="text-xs text-[#55524b] leading-relaxed">
                    Choose any patron from the Master Registry to inspect their
                    sensory architecture, verbal concierge PIN, and stay folios.
                </p>
            </aside>
        );
    }

    return (
        <aside
            aria-label="Patron Dossier Inspector"
            className="bg-[#fcf9f4] border border-[#e8e4dc] sticky top-6 flex flex-col"
        >
            {/* Dossier Header */}
            <div className="p-5 border-b border-[#e8e4dc] bg-[#f6f3ee] space-y-3">
                <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#8e763b]">
                                {patron.sovereignKeyNumber}
                            </span>
                            {patron.isInHouse && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#eef4f0] border border-[#3f6a4f]/30 text-[9px] font-mono uppercase tracking-widest text-[#3f6a4f]">
                                    In-House {patron.currentSuiteCode || ''}
                                </span>
                            )}
                        </div>
                        <h2 className="font-serif text-2xl text-[#1f1e1d]">
                            {patron.title} {patron.fullName}
                        </h2>
                        <p className="text-[11px] font-mono text-[#55524b]">
                            {patron.email}
                            {patron.phoneNumber ? ` • ${patron.phoneNumber}` : ''}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={handleCopyKey}
                        className="px-2.5 py-1.5 border border-[#ded9ce] bg-white text-[9.5px] font-mono uppercase tracking-[0.12em] text-[#1f1e1d] hover:border-[#1f1e1d] transition-colors shrink-0"
                    >
                        {copiedKey ? '✓ Copied' : 'Copy Key'}
                    </button>
                </div>

                {/* Verbal Concierge PIN & Majordomo Row */}
                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#e8e4dc]">
                    <div>
                        <span className="block text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                            Verbal Concierge PIN
                        </span>
                        <div className="flex items-center gap-2 mt-0.5">
                            <span className="font-mono text-xs text-[#1f1e1d] tracking-widest">
                                {showPin
                                    ? patron.verbalConciergePin || 'N/A'
                                    : '• • • •'}
                            </span>
                            {patron.verbalConciergePin && (
                                <button
                                    type="button"
                                    onClick={() => setShowPin(!showPin)}
                                    className="text-[9.5px] font-mono uppercase tracking-widest text-[#8e763b] hover:underline"
                                >
                                    {showPin ? 'Hide' : 'Reveal'}
                                </button>
                            )}
                        </div>
                    </div>

                    <div>
                        <span className="block text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                            Assigned Majordomo
                        </span>
                        <span className="block text-xs text-[#1f1e1d] mt-0.5">
                            {patron.majordomoName || 'Unassigned'}
                        </span>
                    </div>
                </div>
            </div>

            {/* Inspector Tabs */}
            <div className="grid grid-cols-2 border-b border-[#e8e4dc] bg-white">
                <button
                    type="button"
                    onClick={() => setActiveTab('SENSORY')}
                    className={`py-3 text-[10px] font-mono uppercase tracking-[0.14em] border-b-2 transition-colors ${
                        activeTab === 'SENSORY'
                            ? 'border-[#1f1e1d] text-[#1f1e1d] bg-[#fcf9f4]'
                            : 'border-transparent text-[#78756d] hover:text-[#1f1e1d]'
                    }`}
                >
                    Sensory Architecture
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('HISTORY')}
                    className={`py-3 text-[10px] font-mono uppercase tracking-[0.14em] border-b-2 transition-colors ${
                        activeTab === 'HISTORY'
                            ? 'border-[#1f1e1d] text-[#1f1e1d] bg-[#fcf9f4]'
                            : 'border-transparent text-[#78756d] hover:text-[#1f1e1d]'
                    }`}
                >
                    Stay History ({patron.bookings.length})
                </button>
            </div>

            {/* Tab Content */}
            <div className="p-5 space-y-5 max-h-135 overflow-y-auto">
                {activeTab === 'SENSORY' ? (
                    <>
                        {/* Thermal & Circadian */}
                        <div className="space-y-2">
                            <span className="block text-[9.5px] font-mono uppercase tracking-[0.16em] text-[#8e763b]">
                                01 • Thermal &amp; Circadian
                            </span>
                            <div className="grid grid-cols-2 gap-2.5 bg-white border border-[#e8e4dc] p-3 text-xs">
                                <div>
                                    <span className="block text-[9.5px] font-mono text-[#78756d]">
                                        Target Temp
                                    </span>
                                    <span className="font-mono text-[#1f1e1d]">
                                        {patron.idealRoomTemperatureCelsius ?? 19.5}°C
                                    </span>
                                </div>
                                <div>
                                    <span className="block text-[9.5px] font-mono text-[#78756d]">
                                        Wake / Dim
                                    </span>
                                    <span className="font-mono text-[#1f1e1d]">
                                        {patron.circadianWakeHour || '07:15'} /{' '}
                                        {patron.circadianWarmEveningDimHour || '22:30'}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Olfactory & Sleep */}
                        <div className="space-y-2">
                            <span className="block text-[9.5px] font-mono uppercase tracking-[0.16em] text-[#8e763b]">
                                02 • Olfactory &amp; Sleep
                            </span>
                            <div className="bg-white border border-[#e8e4dc] p-3 space-y-2 text-xs">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-[#78756d]">Aroma Blend</span>
                                    <span className="text-[#1f1e1d] text-right">
                                        {formatEnumLabel(patron.roomAromaBlend)} (
                                        {patron.aromaIntensityPercent ?? 25}%)
                                    </span>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-[#78756d]">Mattress</span>
                                    <span className="text-[#1f1e1d] text-right">
                                        {formatEnumLabel(patron.preferredMattress)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-[#78756d]">Pillows (L / R)</span>
                                    <span className="text-[#1f1e1d] text-right">
                                        {formatEnumLabel(patron.preferredPillowLeft)} /{' '}
                                        {formatEnumLabel(patron.preferredPillowRight)}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Epicurean & Dietary */}
                        <div className="space-y-2">
                            <span className="block text-[9.5px] font-mono uppercase tracking-[0.16em] text-[#8e763b]">
                                03 • Epicurean &amp; Dietary
                            </span>
                            <div className="bg-white border border-[#e8e4dc] p-3 space-y-2 text-xs">
                                <div>
                                    <span className="block text-[9.5px] font-mono text-[#78756d]">
                                        Cellar Cru
                                    </span>
                                    <span className="text-[#1f1e1d]">
                                        {patron.preferredChampagneOrCru ||
                                            'Sommelier Selection'}
                                    </span>
                                </div>
                                <div>
                                    <span className="block text-[9.5px] font-mono text-[#78756d]">
                                        Morning Barista ({patron.baristaScheduleHour || '08:30'})
                                    </span>
                                    <span className="text-[#1f1e1d]">
                                        {patron.morningBaristaRitual || 'House Espresso'}
                                    </span>
                                </div>
                                <div>
                                    <span className="block text-[9.5px] font-mono text-[#78756d]">
                                        Dietary &amp; Nuances
                                    </span>
                                    <div className="flex flex-wrap gap-1.5 mt-1">
                                        {patron.dietaryRestrictions.length > 0 ? (
                                            patron.dietaryRestrictions.map(function (
                                                item,
                                                idx
                                            ) {
                                                return (
                                                    <span
                                                        key={`${item}-${idx}`}
                                                        className="px-2 py-0.5 bg-[#f6f3ee] border border-[#ded9ce] text-[10px] font-mono text-[#1f1e1d]"
                                                    >
                                                        {item}
                                                    </span>
                                                );
                                            })
                                        ) : (
                                            <span className="text-[#78756d]">None logged</span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Registered Companions */}
                        {patron.registeredCompanions.length > 0 && (
                            <div className="space-y-2">
                                <span className="block text-[9.5px] font-mono uppercase tracking-[0.16em] text-[#8e763b]">
                                    04 • Registered Companions
                                </span>
                                <div className="bg-white border border-[#e8e4dc] divide-y divide-[#e8e4dc]">
                                    {patron.registeredCompanions.map(function (
                                        comp,
                                        idx
                                    ) {
                                        return (
                                            <div
                                                key={`${comp.name}-${idx}`}
                                                className="px-3 py-2 flex items-center justify-between text-xs"
                                            >
                                                <span className="text-[#1f1e1d]">
                                                    {comp.name}
                                                </span>
                                                <span className="text-[10px] font-mono text-[#78756d]">
                                                    {comp.relationship || 'Companion'}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </>
                ) : (
                    <div className="space-y-3">
                        {patron.bookings.length === 0 ? (
                            <div className="bg-white border border-[#e8e4dc] p-6 text-center text-xs text-[#78756d]">
                                No recorded stays or folios for this patron yet.
                            </div>
                        ) : (
                            patron.bookings.map(function (booking) {
                                return (
                                    <article
                                        key={booking.id}
                                        className="bg-white border border-[#e8e4dc] p-3.5 space-y-2"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-[10.5px] font-mono text-[#8e763b]">
                                                {booking.bookingReference}
                                            </span>
                                            <span
                                                className={`px-2 py-0.5 text-[9px] font-mono uppercase tracking-widest border ${resolveBookingStatusBadge(
                                                    booking.status
                                                )}`}
                                            >
                                                {booking.status.replace(/_/g, ' ')}
                                            </span>
                                        </div>

                                        <div>
                                            <h4 className="font-serif text-sm text-[#1f1e1d]">
                                                {booking.accommodationName}
                                                {booking.unitCode
                                                    ? ` • ${booking.unitCode}`
                                                    : ''}
                                            </h4>
                                            <p className="text-[11px] text-[#55524b]">
                                                {booking.sanctuaryName}
                                            </p>
                                        </div>

                                        <div className="flex items-center justify-between pt-2 border-t border-[#e8e4dc] text-[10.5px] font-mono">
                                            <span className="text-[#78756d]">
                                                {booking.checkInDisplay} →{' '}
                                                {booking.checkOutDisplay} (
                                                {booking.numberOfNights}n)
                                            </span>
                                            <span className="text-[#1f1e1d]">
                                                {formatCurrency(
                                                    booking.grandTotal,
                                                    booking.currency
                                                )}
                                            </span>
                                        </div>
                                    </article>
                                );
                            })
                        )}
                    </div>
                )}
            </div>

            {/* Footer Actions: Log Nuance */}
            <div className="p-4 border-t border-[#e8e4dc] bg-[#f6f3ee] space-y-3">
                {isNuanceFormOpen ? (
                    <form onSubmit={handleNuanceSubmit} className="space-y-2.5">
                        <textarea
                            rows={2}
                            value={nuanceText}
                            onChange={(e) => setNuanceText(e.target.value)}
                            placeholder="Record dietary nuance, cellar preference, or arrival note..."
                            className="w-full bg-white border border-[#ded9ce] p-2.5 text-xs text-[#1f1e1d] placeholder:text-[#78756d] focus:outline-none focus:border-[#1f1e1d]"
                        />
                        <div className="flex items-center justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setIsNuanceFormOpen(false)}
                                className="px-3 py-1.5 border border-[#ded9ce] bg-white text-[10px] font-mono uppercase tracking-[0.12em] text-[#55524b]"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={isLoggingNuance || !nuanceText.trim()}
                                className="px-4 py-1.5 bg-[#1f1e1d] text-[#fcf9f4] text-[10px] font-mono uppercase tracking-[0.12em] disabled:opacity-50"
                            >
                                {isLoggingNuance ? 'Saving...' : 'Save Nuance'}
                            </button>
                        </div>
                    </form>
                ) : (
                    <button
                        type="button"
                        onClick={() => setIsNuanceFormOpen(true)}
                        className="w-full py-2.5 bg-[#1f1e1d] text-[#fcf9f4] text-[10.5px] font-mono uppercase tracking-[0.14em] hover:bg-[#33312f] transition-colors"
                    >
                        + Log Patron Nuance
                    </button>
                )}
            </div>
        </aside>
    );
}

export default PatronDossierInspector;
