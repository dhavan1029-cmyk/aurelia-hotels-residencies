'use client';

import React, { useState, useMemo, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
    createManualReservationAction,
    type CreateManualReservationPayload,
} from '@/lib/admin/actions/manifestActions';
import {
    DateRangeCalendar,
    formatDateDisplay,
} from '@/components/ui/DateRangeCalendar';

// ============================================================================
// TYPES
// ============================================================================

export interface ManualReservationRoomOption {
    id: string;
    unitCode: string;
    housekeepingStatus: string;
}

export interface ManualReservationCategoryOption {
    id: string;
    name: string;
    basePriceNightly: number;
    currency: string;
    roomUnits: ManualReservationRoomOption[];
}

export interface ManualReservationSanctuaryOption {
    id: string;
    name: string;
    code: string;
    categories: ManualReservationCategoryOption[];
}

export interface ManualReservationPatronOption {
    id: string;
    sovereignKeyNumber: string | null;
    email: string;
    name: string | null;
    honorific: string | null;
    phone: string | null;
    sovereignTier: string;
}

export type GuaranteeMode = 'CARD_GUARANTEE' | 'WIRE' | 'SETTLED';

export interface NewManualReservationDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    sanctuaries: ManualReservationSanctuaryOption[];
    patrons?: ManualReservationPatronOption[];
    defaultSanctuaryId?: string;
}

// ============================================================================
// HELPERS
// ============================================================================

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

const HONORIFIC_OPTIONS = ['Dr.', 'Mr.', 'Mrs.', 'Ms.', 'Lord', 'Lady', 'H.E.'];

// ============================================================================
// COMPONENT
// ============================================================================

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

    // Section 01 — Sanctuary & Suite Selection
    const [sanctuaryId, setSanctuaryId] = useState<string>(
        initialSanctuary?.id || ''
    );
    const [categoryId, setCategoryId] = useState<string>(
        initialCategory?.id || ''
    );
    const [roomUnitId, setRoomUnitId] = useState<string>(
        initialRoom?.id || ''
    );
    const [checkInDate, setCheckInDate] = useState<string>(getTodayIso());
    const [checkOutDate, setCheckOutDate] = useState<string>(
        addDaysIso(getTodayIso(), 4)
    );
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

    const activeCategory = useMemo(() => {
        return categories.find((c) => c.id === categoryId) || categories[0];
    }, [categories, categoryId]);

    const roomUnits = activeCategory?.roomUnits || [];
    const currency = activeCategory?.currency || 'EUR';

    const nightsCount = useMemo(() => {
        return calculateNights(checkInDate, checkOutDate);
    }, [checkInDate, checkOutDate]);

    const estimatedTotal = useMemo(() => {
        const gross = baseNightlyRate * nightsCount;
        const discount = gross * (Math.max(0, Math.min(100, discountPercent)) / 100);
        return Math.max(0, gross - discount);
    }, [baseNightlyRate, nightsCount, discountPercent]);

    const matchingPatrons = useMemo(() => {
        const q = patronSearch.trim().toLowerCase();
        if (!q) return [];
        return patrons
            .filter((p) => {
                return (
                    p.email.toLowerCase().includes(q) ||
                    (p.name && p.name.toLowerCase().includes(q)) ||
                    (p.sovereignKeyNumber &&
                        p.sovereignKeyNumber.toLowerCase().includes(q))
                );
            })
            .slice(0, 5);
    }, [patrons, patronSearch]);

    if (!isOpen) return null;

    function handleSanctuaryChange(nextId: string) {
        setSanctuaryId(nextId);
        const nextSanctuary = sanctuaries.find((s) => s.id === nextId);
        const nextCat = nextSanctuary?.categories[0];
        const nextUnit = nextCat?.roomUnits[0];
        setCategoryId(nextCat?.id || '');
        setRoomUnitId(nextUnit?.id || '');
        if (nextCat) {
            setBaseNightlyRate(nextCat.basePriceNightly);
        }
    }

    function handleCategoryChange(nextCatId: string) {
        setCategoryId(nextCatId);
        const nextCat = categories.find((c) => c.id === nextCatId);
        const nextUnit = nextCat?.roomUnits[0];
        setRoomUnitId(nextUnit?.id || '');
        if (nextCat) {
            setBaseNightlyRate(nextCat.basePriceNightly);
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

    function handleClearPatronSelection() {
        setSelectedPatronId(null);
        setPatronSearch('');
    }

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setErrorMessage(null);

        if (!sanctuaryId || !categoryId) {
            setErrorMessage('Please select a Sanctuary and Accommodation Category.');
            return;
        }
        if (!fullName.trim() || !email.trim()) {
            setErrorMessage('Patron full name and email address are required.');
            return;
        }

        const payload: CreateManualReservationPayload = {
            sanctuaryId,
            accommodationCategoryId: categoryId,
            roomUnitId: roomUnitId || null,
            checkInDate,
            checkOutDate,
            existingUserId: selectedPatronId,
            honorific,
            guestName: fullName.trim(),
            guestEmail: email.trim(),
            guestPhone: phone.trim(),
            baseNightlyRate,
            discountPercent,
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

    return (
        <div
            className="fixed inset-0 z-50 flex justify-end bg-[#1f1e1d]/40 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="manual-reservation-title"
        >
            {/* Backdrop click */}
            <div className="flex-1" onClick={onClose} />

            {/* Right Slide-Over Drawer */}
            <aside className="relative w-full max-w-135 h-full bg-[#fcf9f4] border-l border-[#e8e4dc] shadow-2xl flex flex-col">
                {/* Drawer Header */}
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

                {/* Scrollable Form Body */}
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

                    {/* ===================================================== */}
                    {/* 01. SANCTUARY & SUITE SELECTION                       */}
                    {/* ===================================================== */}
                    <section className="space-y-4">
                        <div className="flex items-center justify-between border-b border-[#e8e4dc] pb-2">
                            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#8e763b]">
                                01. Sanctuary &amp; Suite Selection
                            </span>
                            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#9b958c]">
                                Allocation
                            </span>
                        </div>

                        <div className="space-y-1.5">
                            <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                Sanctuary
                            </label>
                            <select
                                value={sanctuaryId}
                                onChange={(e) => handleSanctuaryChange(e.target.value)}
                                className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] focus:outline-none focus:border-[#8e763b]"
                            >
                                {sanctuaries.map((s) => (
                                    <option key={s.id} value={s.id}>
                                        {s.name} ({s.code})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                    Accommodation Category
                                </label>
                                <select
                                    value={categoryId}
                                    onChange={(e) => handleCategoryChange(e.target.value)}
                                    className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] focus:outline-none focus:border-[#8e763b]"
                                >
                                    {categories.map((cat) => (
                                        <option key={cat.id} value={cat.id}>
                                            {cat.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-1.5">
                                <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                    Room Unit
                                </label>
                                <select
                                    value={roomUnitId}
                                    onChange={(e) => setRoomUnitId(e.target.value)}
                                    className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] focus:outline-none focus:border-[#8e763b]"
                                >
                                    <option value="">Auto-assign at check-in</option>
                                    {roomUnits.map((unit) => (
                                        <option key={unit.id} value={unit.id}>
                                            Suite {unit.unitCode} &bull; {unit.housekeepingStatus}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* Stay Dates Selector with DateRangeCalendar */}
                        <div className="relative space-y-1.5">
                            <div className="flex items-center justify-between">
                                <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                    Stay Dates
                                </label>
                                <span className="px-1.5 py-0.5 text-[9px] font-mono uppercase tracking-[0.14em] bg-[#f6f3ee] text-[#8e763b] border border-[#e8e4dc]">
                                    {nightsCount} {nightsCount === 1 ? 'Night' : 'Nights'}
                                </span>
                            </div>

                            <button
                                type="button"
                                onClick={() => setIsCalendarOpen((prev) => !prev)}
                                className="w-full grid grid-cols-2 bg-white border border-[#e8e4dc] hover:border-[#8e763b] transition-colors text-left cursor-pointer"
                            >
                                <div className="px-3 py-2.5 border-r border-[#e8e4dc]">
                                    <span className="block text-[9px] font-mono uppercase tracking-[0.16em] text-[#8e763b]">
                                        Check-In
                                    </span>
                                    <span className="block text-xs font-mono text-[#1f1e1d] mt-0.5">
                                        {formatDateDisplay(checkInDate)}
                                    </span>
                                </div>
                                <div className="px-3 py-2.5">
                                    <span className="block text-[9px] font-mono uppercase tracking-[0.16em] text-[#8e763b]">
                                        Check-Out
                                    </span>
                                    <span className="block text-xs font-mono text-[#1f1e1d] mt-0.5">
                                        {formatDateDisplay(checkOutDate)}
                                    </span>
                                </div>
                            </button>

                            {isCalendarOpen && (
                                <div className="mt-2 flex justify-center">
                                    <DateRangeCalendar
                                        isOpen={isCalendarOpen}
                                        onClose={() => setIsCalendarOpen(false)}
                                        checkIn={checkInDate}
                                        checkOut={checkOutDate}
                                        onApplyDates={({ checkIn, checkOut }) => {
                                            setCheckInDate(checkIn);
                                            setCheckOutDate(checkOut);
                                        }}
                                    />
                                </div>
                            )}
                        </div>
                    </section>

                    {/* ===================================================== */}
                    {/* 02. PATRON LOOKUP OR QUICK-CREATE                     */}
                    {/* ===================================================== */}
                    <section className="space-y-4">
                        <div className="flex items-center justify-between border-b border-[#e8e4dc] pb-2">
                            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#8e763b]">
                                02. Patron Lookup or Quick-Create
                            </span>
                            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#8e763b]">
                                {selectedPatronId ? 'Linked Patron' : '+ Quick-Create Active'}
                            </span>
                        </div>

                        <div className="relative space-y-1.5">
                            <div className="flex items-center justify-between">
                                <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                    Search Existing Patron (Sovereign Key / Email)
                                </label>
                                {selectedPatronId && (
                                    <button
                                        type="button"
                                        onClick={handleClearPatronSelection}
                                        className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#8e763b] hover:underline"
                                    >
                                        Clear
                                    </button>
                                )}
                            </div>
                            <input
                                type="text"
                                value={patronSearch}
                                onChange={(e) => {
                                    setPatronSearch(e.target.value);
                                    if (selectedPatronId) setSelectedPatronId(null);
                                }}
                                placeholder="e.g. AUR-00492 or a.thorne@oxford-fellows.ac.uk"
                                className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] placeholder:text-[#aba59b] focus:outline-none focus:border-[#8e763b]"
                            />

                            {matchingPatrons.length > 0 && !selectedPatronId && (
                                <ul className="absolute z-20 left-0 right-0 mt-1 bg-white border border-[#e8e4dc] shadow-lg divide-y divide-[#f1ede6]">
                                    {matchingPatrons.map((p) => (
                                        <li key={p.id}>
                                            <button
                                                type="button"
                                                onClick={() => handleSelectPatron(p)}
                                                className="w-full text-left px-3 py-2 hover:bg-[#f6f3ee] transition-colors flex items-center justify-between"
                                            >
                                                <div>
                                                    <p className="text-xs font-medium text-[#1f1e1d]">
                                                        {p.honorific ? `${p.honorific} ` : ''}
                                                        {p.name || p.email}
                                                    </p>
                                                    <p className="text-[10px] font-mono text-[#6e6a63]">
                                                        {p.email}
                                                    </p>
                                                </div>
                                                {p.sovereignKeyNumber && (
                                                    <span className="text-[10px] font-mono px-1.5 py-0.5 bg-[#f6f3ee] border border-[#e8e4dc] text-[#8e763b]">
                                                        {p.sovereignKeyNumber}
                                                    </span>
                                                )}
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        <div className="grid grid-cols-12 gap-3">
                            <div className="col-span-4 space-y-1.5">
                                <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                    Honorific
                                </label>
                                <select
                                    value={honorific}
                                    onChange={(e) => setHonorific(e.target.value)}
                                    className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] focus:outline-none focus:border-[#8e763b]"
                                >
                                    {HONORIFIC_OPTIONS.map((h) => (
                                        <option key={h} value={h}>
                                            {h}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="col-span-8 space-y-1.5">
                                <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                    Full Name
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={fullName}
                                    onChange={(e) => setFullName(e.target.value)}
                                    placeholder="e.g. Alistair Thorne"
                                    className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] placeholder:text-[#aba59b] focus:outline-none focus:border-[#8e763b]"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                    Email Address
                                </label>
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="patron@domain.com"
                                    className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] placeholder:text-[#aba59b] focus:outline-none focus:border-[#8e763b]"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                    Direct Mobile Phone
                                </label>
                                <input
                                    type="tel"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    placeholder="+44 7911 000000"
                                    className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs font-mono text-[#1f1e1d] placeholder:text-[#aba59b] focus:outline-none focus:border-[#8e763b]"
                                />
                            </div>
                        </div>
                    </section>

                    {/* ===================================================== */}
                    {/* 03. FOLIO & RATE CALIBRATION                          */}
                    {/* ===================================================== */}
                    <section className="space-y-4">
                        <div className="flex items-center justify-between border-b border-[#e8e4dc] pb-2">
                            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#8e763b]">
                                03. Folio &amp; Rate Calibration
                            </span>
                            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#9b958c]">
                                {currency}
                            </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                    Base Nightly Rate ({currency})
                                </label>
                                <input
                                    type="number"
                                    min={0}
                                    step={10}
                                    value={baseNightlyRate}
                                    onChange={(e) =>
                                        setBaseNightlyRate(Number(e.target.value) || 0)
                                    }
                                    className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs font-mono text-[#1f1e1d] focus:outline-none focus:border-[#8e763b]"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                    Sovereign Courtesy Discount (%)
                                </label>
                                <input
                                    type="number"
                                    min={0}
                                    max={100}
                                    value={discountPercent}
                                    onChange={(e) =>
                                        setDiscountPercent(Number(e.target.value) || 0)
                                    }
                                    className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs font-mono text-[#1f1e1d] focus:outline-none focus:border-[#8e763b]"
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                Payment Guarantee Status
                            </label>
                            <div className="grid grid-cols-3 gap-2">
                                {(
                                    [
                                        { id: 'CARD_GUARANTEE', label: 'Card Guarantee' },
                                        { id: 'WIRE', label: 'Wire' },
                                        { id: 'SETTLED', label: 'Settled' },
                                    ] as const
                                ).map((opt) => {
                                    const isActive = guaranteeMode === opt.id;
                                    return (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            onClick={() => setGuaranteeMode(opt.id)}
                                            className={`py-2.5 px-2 text-[10px] font-mono uppercase tracking-[0.14em] border transition-colors ${
                                                isActive
                                                    ? 'bg-[#1f1e1d] text-[#fcf9f4] border-[#1f1e1d]'
                                                    : 'bg-white text-[#6e6a63] border-[#e8e4dc] hover:border-[#8e763b]'
                                            }`}
                                        >
                                            {opt.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                Concierge &amp; Majordomo Notes
                            </label>
                            <textarea
                                rows={3}
                                value={conciergeNotes}
                                onChange={(e) => setConciergeNotes(e.target.value)}
                                placeholder="Specify Riva transfer preferences, floral staging, cellar temperature, or dietary nuances..."
                                className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] placeholder:text-[#aba59b] focus:outline-none focus:border-[#8e763b] resize-none"
                            />
                        </div>
                    </section>
                </form>

                {/* Sticky Footer */}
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
                            disabled={isPending}
                            className="px-5 py-2.5 text-[10px] font-mono uppercase tracking-[0.16em] bg-[#1f1e1d] text-[#fcf9f4] hover:bg-[#33312f] transition-colors disabled:opacity-60"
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
