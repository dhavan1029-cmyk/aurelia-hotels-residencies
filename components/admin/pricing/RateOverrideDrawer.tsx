'use client';

import React, { useState, useEffect, useTransition } from 'react';
import type { PricingMatrixRow } from './PricingMatrixTable';
import type { SeasonFilterMode } from './PricingFilterBar';

export type EditableSeasonMode = Exclude<SeasonFilterMode, 'ALL'>;

export interface RateOverridePayload {
    categoryId: string;
    baseNightlyRate: number;
    multiplier: number;
    seasonMode: EditableSeasonMode;
    minNights: number;
}

export interface RateOverrideActionResult {
    success: boolean;
    message?: string;
}

export interface RateOverrideDrawerProps {
    row: PricingMatrixRow | null;
    onClose: () => void;
    onSave: (payload: RateOverridePayload) => Promise<RateOverrideActionResult>;
}

const MULTIPLIER_PRESETS: { label: string; value: number }[] = [
    { label: '1.00x (Base)', value: 1.0 },
    { label: '1.15x (+15%)', value: 1.15 },
    { label: '1.25x (+25%)', value: 1.25 },
    { label: '1.40x (+40%)', value: 1.4 },
];

const SEASON_OPTIONS: { value: EditableSeasonMode; label: string }[] = [
    { value: 'PEAK_SUMMER', label: 'Peak Summer' },
    { value: 'SHOULDER', label: 'Shoulder Season' },
    { value: 'FESTIVE', label: 'Festive & Regatta' },
];

function formatMoney(amount: number, currency: string): string {
    try {
        return new Intl.NumberFormat('en-IE', {
            style: 'currency',
            currency: currency || 'EUR',
            maximumFractionDigits: 0,
        }).format(amount);
    } catch {
        return `${currency || 'EUR'} ${Math.round(amount).toLocaleString()}`;
    }
}

export function RateOverrideDrawer({
    row,
    onClose,
    onSave,
}: RateOverrideDrawerProps) {
    const [baseRateInput, setBaseRateInput] = useState<string>('0');
    const [multiplierInput, setMultiplierInput] = useState<number>(1.0);
    const [seasonMode, setSeasonMode] = useState<EditableSeasonMode>('SHOULDER');
    const [minNights, setMinNights] = useState<number>(1);
    const [feedback, setFeedback] = useState<{
        type: 'success' | 'error';
        text: string;
    } | null>(null);
    const [isPending, startTransition] = useTransition();

    useEffect(() => {
        if (!row) return;
        setBaseRateInput(String(row.baseNightlyRate));
        setMultiplierInput(row.multiplier);
        setSeasonMode(row.seasonMode);
        setMinNights(row.minNights);
        setFeedback(null);
    }, [row]);

    useEffect(() => {
        if (!row) return;

        function handleKeyDown(e: KeyboardEvent) {
            if (e.key === 'Escape') {
                onClose();
            }
        }

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [row, onClose]);

    if (!row) return null;

    const parsedBaseRate = Number(baseRateInput);
    const isValidBaseRate = Number.isFinite(parsedBaseRate) && parsedBaseRate > 0;
    const projectedEffectiveRate = isValidBaseRate
        ? Math.round(parsedBaseRate * multiplierInput)
        : 0;

    function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!row) return;

        if (!isValidBaseRate) {
            setFeedback({
                type: 'error',
                text: 'Base nightly tariff must be greater than zero.',
            });
            return;
        }

        setFeedback(null);

        startTransition(async () => {
            const result = await onSave({
                categoryId: row.id,
                baseNightlyRate: parsedBaseRate,
                multiplier: multiplierInput,
                seasonMode,
                minNights,
            });

            if (result.success) {
                setFeedback({
                    type: 'success',
                    text: result.message || 'Tariff calibration saved to ledger.',
                });
            } else {
                setFeedback({
                    type: 'error',
                    text:
                        result.message ||
                        'Unable to update tariff. Please verify permissions.',
                });
            }
        });
    }

    return (
        <div
            className="fixed inset-0 z-50 flex justify-end bg-[#1f1e1d]/40 backdrop-blur-[1px]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rate-override-drawer-title"
        >
            <div className="flex-1" onClick={onClose} />

            <aside className="w-full max-w-lg bg-[#fcf9f4] border-l border-[#e8e4dc] h-full flex flex-col justify-between overflow-y-auto shadow-2xl">
                <div className="p-6 sm:p-8 space-y-6">
                    {/* Drawer Header */}
                    <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#e8e4dc]">
                        <div className="space-y-1.5">
                            <span className="block text-[10px] font-mono uppercase tracking-[0.22em] text-[#8e763b]">
                                YIELD CALIBRATION • {row.sanctuaryCode}
                            </span>
                            <h2
                                id="rate-override-drawer-title"
                                className="font-serif text-2xl text-[#1f1e1d]"
                            >
                                {row.categoryName}
                            </h2>
                            <p className="text-xs text-[#6e6a63]">
                                {row.sanctuaryName} • {row.occupiedUnitsCount}/
                                {row.totalUnitsCount} suites occupied (
                                {row.occupancyPercent}%)
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close rate override drawer"
                            className="px-2.5 py-1.5 bg-white border border-[#e8e4dc] text-[10px] font-mono uppercase tracking-[0.18em] text-[#6e6a63] hover:text-[#1f1e1d] hover:border-[#1f1e1d] transition-colors cursor-pointer"
                        >
                            CLOSE
                        </button>
                    </div>

                    {/* Live Projected Effective Rate Preview */}
                    <div className="bg-white border border-[#e8e4dc] p-5 flex items-center justify-between gap-4">
                        <div className="space-y-1">
                            <span className="block text-[9px] font-mono uppercase tracking-[0.2em] text-[#6e6a63]">
                                PROJECTED EFFECTIVE RATE
                            </span>
                            <p className="font-serif text-3xl text-[#1f1e1d]">
                                {formatMoney(projectedEffectiveRate, row.currency)}
                            </p>
                        </div>
                        <div className="text-right space-y-1">
                            <span className="inline-block px-2.5 py-1 bg-[#1f1e1d] text-[#fcf9f4] text-[10px] font-mono uppercase tracking-[0.16em]">
                                {multiplierInput.toFixed(2)}X
                            </span>
                            <span className="block text-[10px] font-mono text-[#8e763b]">
                                {multiplierInput > 1
                                    ? `+${Math.round(
                                          (multiplierInput - 1) * 100
                                      )}% SURGE`
                                    : 'BASE TARIFF'}
                            </span>
                        </div>
                    </div>

                    {/* Calibration Form */}
                    <form
                        id="rate-override-form"
                        onSubmit={handleSubmit}
                        className="space-y-5"
                    >
                        <div className="space-y-2">
                            <label
                                htmlFor="base-nightly-rate"
                                className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#1f1e1d]"
                            >
                                BASE NIGHTLY TARIFF ({row.currency})
                            </label>
                            <input
                                id="base-nightly-rate"
                                type="number"
                                min={100}
                                step={50}
                                value={baseRateInput}
                                onChange={(e) => setBaseRateInput(e.target.value)}
                                className="w-full px-3.5 py-2.5 bg-white border border-[#e8e4dc] text-sm font-mono text-[#1f1e1d] focus:outline-none focus:border-[#8e763b]"
                            />
                        </div>

                        <div className="space-y-2.5">
                            <div className="flex items-center justify-between">
                                <label
                                    htmlFor="demand-multiplier-range"
                                    className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#1f1e1d]"
                                >
                                    DEMAND MULTIPLIER
                                </label>
                                <span className="text-xs font-mono text-[#8e763b]">
                                    {multiplierInput.toFixed(2)}x
                                </span>
                            </div>

                            <input
                                id="demand-multiplier-range"
                                type="range"
                                min={0.85}
                                max={1.6}
                                step={0.05}
                                value={multiplierInput}
                                onChange={(e) =>
                                    setMultiplierInput(Number(e.target.value))
                                }
                                className="w-full accent-[#8e763b] cursor-pointer"
                            />

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {MULTIPLIER_PRESETS.map((preset) => {
                                    const isActive =
                                        Math.abs(multiplierInput - preset.value) <
                                        0.01;
                                    return (
                                        <button
                                            key={preset.label}
                                            type="button"
                                            onClick={() =>
                                                setMultiplierInput(preset.value)
                                            }
                                            className={`px-2.5 py-2 text-[9px] font-mono uppercase tracking-[0.14em] border transition-colors cursor-pointer ${
                                                isActive
                                                    ? 'bg-[#1f1e1d] text-[#fcf9f4] border-[#1f1e1d]'
                                                    : 'bg-white text-[#6e6a63] border-[#e8e4dc] hover:border-[#8e763b]'
                                            }`}
                                        >
                                            {preset.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label
                                htmlFor="season-mode-select"
                                className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#1f1e1d]"
                            >
                                SEASONALITY WINDOW
                            </label>
                            <select
                                id="season-mode-select"
                                value={seasonMode}
                                onChange={(e) =>
                                    setSeasonMode(
                                        e.target.value as EditableSeasonMode
                                    )
                                }
                                className="w-full px-3.5 py-2.5 bg-white border border-[#e8e4dc] text-xs text-[#1f1e1d] focus:outline-none focus:border-[#8e763b] cursor-pointer"
                            >
                                {SEASON_OPTIONS.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-2">
                            <span className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#1f1e1d]">
                                MINIMUM STAY MANDATE
                            </span>
                            <div className="flex items-center gap-3">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setMinNights((prev) => Math.max(1, prev - 1))
                                    }
                                    className="w-9 h-9 bg-white border border-[#e8e4dc] text-sm font-mono text-[#1f1e1d] hover:border-[#8e763b] cursor-pointer"
                                >
                                    -
                                </button>
                                <span className="min-w-22.5 text-center text-xs font-mono uppercase tracking-[0.16em] text-[#1f1e1d]">
                                    {minNights}{' '}
                                    {minNights === 1 ? 'NIGHT' : 'NIGHTS'}
                                </span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setMinNights((prev) =>
                                            Math.min(14, prev + 1)
                                        )
                                    }
                                    className="w-9 h-9 bg-white border border-[#e8e4dc] text-sm font-mono text-[#1f1e1d] hover:border-[#8e763b] cursor-pointer"
                                >
                                    +
                                </button>
                            </div>
                        </div>

                        {feedback && (
                            <div
                                className={`p-3 border text-xs ${
                                    feedback.type === 'success'
                                        ? 'bg-white border-[#8e763b] text-[#1f1e1d]'
                                        : 'bg-[#fef2f2] border-[#b91c1c] text-[#991b1b]'
                                }`}
                            >
                                {feedback.text}
                            </div>
                        )}
                    </form>
                </div>

                {/* Sticky Footer Actions */}
                <div className="p-6 border-t border-[#e8e4dc] bg-white flex items-center justify-between gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2.5 bg-white border border-[#e8e4dc] text-[10px] font-mono uppercase tracking-[0.2em] text-[#6e6a63] hover:text-[#1f1e1d] transition-colors cursor-pointer"
                    >
                        CANCEL
                    </button>

                    <button
                        type="submit"
                        form="rate-override-form"
                        disabled={isPending || !isValidBaseRate}
                        className="px-6 py-2.5 bg-[#1f1e1d] text-[#fcf9f4] text-[10px] font-mono uppercase tracking-[0.22em] hover:bg-[#8e763b] transition-colors disabled:opacity-50 cursor-pointer"
                    >
                        {isPending ? 'CALIBRATING...' : 'SAVE TARIFF OVERRIDE'}
                    </button>
                </div>
            </aside>
        </div>
    );
}

export default RateOverrideDrawer;