'use client';

import React, { useState, useMemo, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
    createRateRuleAction,
    type CreateRateRulePayload,
} from '@/lib/admin/actions/pricingActions';
import {
    DateRangeCalendar,
    formatDateDisplay,
} from '@/components/ui/DateRangeCalendar';

// ============================================================================
// TYPES
// ============================================================================

export interface RateRuleCategoryOption {
    id: string;
    name: string;
    basePriceNightly: number;
    currency: string;
}

export interface RateRuleSanctuaryOption {
    id: string;
    name: string;
    code: string;
    categories: RateRuleCategoryOption[];
}

export type PricingStrategyMode = 'MULTIPLIER' | 'FIXED_OVERRIDE';

export interface NewRateRuleDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    sanctuaries: RateRuleSanctuaryOption[];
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

function formatCurrency(amount: number, currency: string = 'EUR'): string {
    return new Intl.NumberFormat('en-IE', {
        style: 'currency',
        currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
}

// ============================================================================
// COMPONENT
// ============================================================================

export function NewRateRuleDrawer({
    isOpen,
    onClose,
    sanctuaries,
    defaultSanctuaryId,
}: NewRateRuleDrawerProps) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();

    const initialSanctuary =
        sanctuaries.find((s) => s.id === defaultSanctuaryId) || sanctuaries[0];
    const initialCategory = initialSanctuary?.categories[0];

    // Section 01 — Rule Identity & Scope
    const [name, setName] = useState<string>('');
    const [sanctuaryId, setSanctuaryId] = useState<string>(
        initialSanctuary?.id || ''
    );
    const [accommodationId, setAccommodationId] = useState<string>(
        initialCategory?.id || ''
    );
    const [startDate, setStartDate] = useState<string>(getTodayIso());
    const [endDate, setEndDate] = useState<string>(
        addDaysIso(getTodayIso(), 7)
    );
    const [isCalendarOpen, setIsCalendarOpen] = useState<boolean>(false);

    // Section 02 — Yield & Pricing Strategy
    const [strategyMode, setStrategyMode] =
        useState<PricingStrategyMode>('MULTIPLIER');
    const [multiplier, setMultiplier] = useState<number>(1.25);
    const [fixedOverridePrice, setFixedOverridePrice] = useState<number>(
        initialCategory?.basePriceNightly ?? 1800
    );
    const [sovereignKeyDiscount, setSovereignKeyDiscount] =
        useState<number>(10.0);

    // Section 03 — Stay Restrictions & Activation
    const [minimumStayNights, setMinimumStayNights] = useState<number>(2);
    const [closedForArrival, setClosedForArrival] = useState<boolean>(false);
    const [closedForDeparture, setClosedForDeparture] =
        useState<boolean>(false);
    const [isActive, setIsActive] = useState<boolean>(true);

    // Feedback
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const activeSanctuary = useMemo(() => {
        return sanctuaries.find((s) => s.id === sanctuaryId) || sanctuaries[0];
    }, [sanctuaries, sanctuaryId]);

    const categories = activeSanctuary?.categories || [];

    const activeCategory = useMemo(() => {
        return (
            categories.find((c) => c.id === accommodationId) || categories[0]
        );
    }, [categories, accommodationId]);

    const currency = activeCategory?.currency || 'EUR';
    const basePrice = activeCategory?.basePriceNightly ?? 0;

    const effectiveNightlyRate = useMemo(() => {
        if (strategyMode === 'FIXED_OVERRIDE') {
            return fixedOverridePrice;
        }
        return Math.round(basePrice * multiplier);
    }, [strategyMode, fixedOverridePrice, basePrice, multiplier]);

    if (!isOpen) return null;

    function handleSanctuaryChange(nextId: string) {
        setSanctuaryId(nextId);
        const nextSanctuary = sanctuaries.find((s) => s.id === nextId);
        const nextCat = nextSanctuary?.categories[0];
        setAccommodationId(nextCat?.id || '');
        if (nextCat) {
            setFixedOverridePrice(nextCat.basePriceNightly);
        }
    }

    function handleCategoryChange(nextCatId: string) {
        setAccommodationId(nextCatId);
        const nextCat = categories.find((c) => c.id === nextCatId);
        if (nextCat) {
            setFixedOverridePrice(nextCat.basePriceNightly);
        }
    }

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setErrorMessage(null);

        if (!name.trim()) {
            setErrorMessage('Please enter a descriptive rule name.');
            return;
        }
        if (!sanctuaryId || !accommodationId) {
            setErrorMessage(
                'Please select a Sanctuary and Accommodation Category.'
            );
            return;
        }
        if (startDate >= endDate) {
            setErrorMessage('End date must be after start date.');
            return;
        }

        const payload: CreateRateRulePayload = {
            sanctuaryId,
            accommodationId,
            name: name.trim(),
            startDate,
            endDate,
            multiplier: strategyMode === 'MULTIPLIER' ? multiplier : 1.0,
            fixedOverridePrice:
                strategyMode === 'FIXED_OVERRIDE' ? fixedOverridePrice : null,
            minimumStayNights: Math.max(1, minimumStayNights),
            closedForArrival,
            closedForDeparture,
            sovereignKeyDiscount: Math.max(
                0,
                Math.min(100, sovereignKeyDiscount)
            ),
            isActive,
        };

        startTransition(async () => {
            const res = await createRateRuleAction(payload);
            if (!res.success) {
                setErrorMessage(res.message || 'Unable to create rate rule.');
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
            aria-labelledby="new-rate-rule-title"
        >
            {/* Backdrop click */}
            <div className="flex-1" onClick={onClose} />

            {/* Right Slide-Over Drawer */}
            <aside className="relative w-full max-w-135 h-full bg-[#fcf9f4] border-l border-[#e8e4dc] shadow-2xl flex flex-col">
                {/* Drawer Header */}
                <header className="px-7 py-6 border-b border-[#e8e4dc] bg-[#fcf9f4] flex items-start justify-between shrink-0">
                    <div className="space-y-1">
                        <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#8e763b]">
                            Dynamic Yield &amp; Pricing &bull; Algorithmic Rule
                        </p>
                        <h2
                            id="new-rate-rule-title"
                            className="font-serif text-2xl text-[#1f1e1d] tracking-tight"
                        >
                            New Rate Rule
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close drawer"
                        className="p-1.5 text-[#6e6a63] hover:text-[#1f1e1d] transition-colors text-lg leading-none cursor-pointer"
                    >
                        &times;
                    </button>
                </header>

                {/* Scrollable Form Body */}
                <form
                    id="new-rate-rule-form"
                    onSubmit={handleSubmit}
                    className="flex-1 overflow-y-auto px-7 py-6 space-y-8"
                >
                    {errorMessage && (
                        <div className="p-3 bg-[#f9ecea] border border-[#d9a8a2] text-xs text-[#8b2c22]">
                            {errorMessage}
                        </div>
                    )}

                    {/* ===================================================== */}
                    {/* 01. RULE IDENTITY & SCOPE                             */}
                    {/* ===================================================== */}
                    <section className="space-y-4">
                        <div className="flex items-center justify-between border-b border-[#e8e4dc] pb-2">
                            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#8e763b]">
                                01. Rule Identity &amp; Scope
                            </span>
                            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#9b958c]">
                                Target Window
                            </span>
                        </div>

                        <div className="space-y-1.5">
                            <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                Rule Name
                            </label>
                            <input
                                type="text"
                                required
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="e.g. Amalfi High Summer Surge"
                                className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] placeholder:text-[#aba59b] focus:outline-none focus:border-[#8e763b]"
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                    Sanctuary
                                </label>
                                <select
                                    value={sanctuaryId}
                                    onChange={(e) =>
                                        handleSanctuaryChange(e.target.value)
                                    }
                                    className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] focus:outline-none focus:border-[#8e763b]"
                                >
                                    {sanctuaries.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.name} ({s.code})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-1.5">
                                <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                    Accommodation Category
                                </label>
                                <select
                                    value={accommodationId}
                                    onChange={(e) =>
                                        handleCategoryChange(e.target.value)
                                    }
                                    className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] focus:outline-none focus:border-[#8e763b]"
                                >
                                    {categories.map((cat) => (
                                        <option key={cat.id} value={cat.id}>
                                            {cat.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* Effective Date Window with DateRangeCalendar */}
                        <div className="relative space-y-1.5">
                            <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                Effective Date Window
                            </label>

                            <button
                                type="button"
                                onClick={() =>
                                    setIsCalendarOpen((prev) => !prev)
                                }
                                className="w-full grid grid-cols-2 bg-white border border-[#e8e4dc] hover:border-[#8e763b] transition-colors text-left cursor-pointer"
                            >
                                <div className="px-3 py-2.5 border-r border-[#e8e4dc]">
                                    <span className="block text-[9px] font-mono uppercase tracking-[0.16em] text-[#8e763b]">
                                        Start Date
                                    </span>
                                    <span className="block text-xs font-mono text-[#1f1e1d] mt-0.5">
                                        {formatDateDisplay(startDate)}
                                    </span>
                                </div>
                                <div className="px-3 py-2.5">
                                    <span className="block text-[9px] font-mono uppercase tracking-[0.16em] text-[#8e763b]">
                                        End Date
                                    </span>
                                    <span className="block text-xs font-mono text-[#1f1e1d] mt-0.5">
                                        {formatDateDisplay(endDate)}
                                    </span>
                                </div>
                            </button>

                            {isCalendarOpen && (
                                <div className="mt-2 flex justify-center">
                                    <DateRangeCalendar
                                        compact
                                        isOpen={isCalendarOpen}
                                        onClose={() => setIsCalendarOpen(false)}
                                        checkIn={startDate}
                                        checkOut={endDate}
                                        onApplyDates={({ checkIn, checkOut }) => {
                                            setStartDate(checkIn);
                                            setEndDate(checkOut);
                                        }}
                                    />
                                </div>
                            )}
                        </div>
                    </section>

                    {/* ===================================================== */}
                    {/* 02. YIELD & PRICING STRATEGY                          */}
                    {/* ===================================================== */}
                    <section className="space-y-4">
                        <div className="flex items-center justify-between border-b border-[#e8e4dc] pb-2">
                            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#8e763b]">
                                02. Yield &amp; Pricing Strategy
                            </span>
                            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#9b958c]">
                                Base: {formatCurrency(basePrice, currency)}
                            </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            {(
                                [
                                    {
                                        id: 'MULTIPLIER',
                                        label: 'Dynamic Multiplier',
                                    },
                                    {
                                        id: 'FIXED_OVERRIDE',
                                        label: 'Fixed Override Price',
                                    },
                                ] as const
                            ).map((mode) => {
                                const isSelected = strategyMode === mode.id;
                                return (
                                    <button
                                        key={mode.id}
                                        type="button"
                                        onClick={() => setStrategyMode(mode.id)}
                                        className={`py-2.5 px-3 text-[10px] font-mono uppercase tracking-[0.14em] border transition-colors cursor-pointer ${
                                            isSelected
                                                ? 'bg-[#1f1e1d] text-[#fcf9f4] border-[#1f1e1d]'
                                                : 'bg-white text-[#6e6a63] border-[#e8e4dc] hover:border-[#8e763b]'
                                        }`}
                                    >
                                        {mode.label}
                                    </button>
                                );
                            })}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {strategyMode === 'MULTIPLIER' ? (
                                <div className="space-y-1.5">
                                    <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                        Multiplier (e.g. 1.25 = +25%)
                                    </label>
                                    <input
                                        type="number"
                                        min={0.5}
                                        max={5}
                                        step={0.05}
                                        value={multiplier}
                                        onChange={(e) =>
                                            setMultiplier(
                                                Number(e.target.value) || 1.0
                                            )
                                        }
                                        className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs font-mono text-[#1f1e1d] focus:outline-none focus:border-[#8e763b]"
                                    />
                                </div>
                            ) : (
                                <div className="space-y-1.5">
                                    <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                        Fixed Nightly Rate ({currency})
                                    </label>
                                    <input
                                        type="number"
                                        min={0}
                                        step={50}
                                        value={fixedOverridePrice}
                                        onChange={(e) =>
                                            setFixedOverridePrice(
                                                Number(e.target.value) || 0
                                            )
                                        }
                                        className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs font-mono text-[#1f1e1d] focus:outline-none focus:border-[#8e763b]"
                                    />
                                </div>
                            )}

                            <div className="space-y-1.5">
                                <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                    Sovereign Key Discount (%)
                                </label>
                                <input
                                    type="number"
                                    min={0}
                                    max={100}
                                    step={1}
                                    value={sovereignKeyDiscount}
                                    onChange={(e) =>
                                        setSovereignKeyDiscount(
                                            Number(e.target.value) || 0
                                        )
                                    }
                                    className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs font-mono text-[#1f1e1d] focus:outline-none focus:border-[#8e763b]"
                                />
                            </div>
                        </div>
                    </section>

                    {/* ===================================================== */}
                    {/* 03. STAY RESTRICTIONS & ACTIVATION                    */}
                    {/* ===================================================== */}
                    <section className="space-y-4">
                        <div className="flex items-center justify-between border-b border-[#e8e4dc] pb-2">
                            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#8e763b]">
                                03. Stay Restrictions &amp; Activation
                            </span>
                            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#9b958c]">
                                Controls
                            </span>
                        </div>

                        <div className="space-y-1.5">
                            <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                Minimum Stay (Nights)
                            </label>
                            <input
                                type="number"
                                min={1}
                                max={30}
                                value={minimumStayNights}
                                onChange={(e) =>
                                    setMinimumStayNights(
                                        Math.max(1, Number(e.target.value) || 1)
                                    )
                                }
                                className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs font-mono text-[#1f1e1d] focus:outline-none focus:border-[#8e763b]"
                            />
                        </div>

                        <div className="space-y-2.5 pt-1">
                            <label className="flex items-center justify-between p-3 bg-white border border-[#e8e4dc] cursor-pointer">
                                <div>
                                    <p className="text-xs font-medium text-[#1f1e1d]">
                                        Closed for Arrival (CTA)
                                    </p>
                                    <p className="text-[11px] text-[#6e6a63]">
                                        Prevent check-ins starting within this window
                                    </p>
                                </div>
                                <input
                                    type="checkbox"
                                    checked={closedForArrival}
                                    onChange={(e) =>
                                        setClosedForArrival(e.target.checked)
                                    }
                                    className="h-4 w-4 accent-[#1f1e1d]"
                                />
                            </label>

                            <label className="flex items-center justify-between p-3 bg-white border border-[#e8e4dc] cursor-pointer">
                                <div>
                                    <p className="text-xs font-medium text-[#1f1e1d]">
                                        Closed for Departure (CTD)
                                    </p>
                                    <p className="text-[11px] text-[#6e6a63]">
                                        Prevent check-outs ending within this window
                                    </p>
                                </div>
                                <input
                                    type="checkbox"
                                    checked={closedForDeparture}
                                    onChange={(e) =>
                                        setClosedForDeparture(e.target.checked)
                                    }
                                    className="h-4 w-4 accent-[#1f1e1d]"
                                />
                            </label>

                            <label className="flex items-center justify-between p-3 bg-white border border-[#e8e4dc] cursor-pointer">
                                <div>
                                    <p className="text-xs font-medium text-[#1f1e1d]">
                                        Activate Rule Immediately
                                    </p>
                                    <p className="text-[11px] text-[#6e6a63]">
                                        Apply this rate rule to live yield calculations
                                    </p>
                                </div>
                                <input
                                    type="checkbox"
                                    checked={isActive}
                                    onChange={(e) =>
                                        setIsActive(e.target.checked)
                                    }
                                    className="h-4 w-4 accent-[#1f1e1d]"
                                />
                            </label>
                        </div>
                    </section>
                </form>

                {/* Sticky Footer */}
                <footer className="px-7 py-5 border-t border-[#e8e4dc] bg-[#f6f3ee] flex items-center justify-between gap-4 shrink-0">
                    <div>
                        <p className="text-[9px] font-mono uppercase tracking-[0.18em] text-[#6e6a63]">
                            Effective Nightly Rate
                        </p>
                        <div className="flex items-baseline gap-1.5">
                            <span className="font-serif text-xl text-[#1f1e1d]">
                                {formatCurrency(effectiveNightlyRate, currency)}
                            </span>
                            <span className="text-[9px] font-mono uppercase tracking-[0.12em] text-[#8e763b]">
                                / Night
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isPending}
                            className="px-4 py-2.5 text-[10px] font-mono uppercase tracking-[0.16em] bg-white border border-[#e8e4dc] text-[#1f1e1d] hover:border-[#1f1e1d] transition-colors cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            form="new-rate-rule-form"
                            disabled={isPending}
                            className="px-5 py-2.5 text-[10px] font-mono uppercase tracking-[0.16em] bg-[#1f1e1d] text-[#fcf9f4] hover:bg-[#33312f] transition-colors disabled:opacity-60 cursor-pointer"
                        >
                            {isPending ? 'Saving...' : 'Create Rate Rule'}
                        </button>
                    </div>
                </footer>
            </aside>
        </div>
    );
}

export default NewRateRuleDrawer;
