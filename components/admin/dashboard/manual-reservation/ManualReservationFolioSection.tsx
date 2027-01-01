'use client';

import React from 'react';
import type { ManualReservationType } from './ManualReservationAllocationSection';

export type GuaranteeMode = 'CARD_GUARANTEE' | 'WIRE' | 'SETTLED';

export interface ManualReservationFolioSectionProps {
    bookingType: ManualReservationType;
    currency: string;
    baseNightlyRate: number;
    onBaseRateChange: (val: number) => void;
    discountPercent: number;
    onDiscountPercentChange: (val: number) => void;
    guaranteeMode: GuaranteeMode;
    onGuaranteeModeChange: (mode: GuaranteeMode) => void;
    conciergeNotes: string;
    onConciergeNotesChange: (val: string) => void;
}

export function ManualReservationFolioSection({
    bookingType,
    currency,
    baseNightlyRate,
    onBaseRateChange,
    discountPercent,
    onDiscountPercentChange,
    guaranteeMode,
    onGuaranteeModeChange,
    conciergeNotes,
    onConciergeNotesChange,
}: ManualReservationFolioSectionProps) {
    return (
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
                        {bookingType === 'ACCOMMODATION'
                            ? `Base Nightly Rate (${currency})`
                            : `Rate Per Guest (${currency})`}
                    </label>
                    <input
                        type="number"
                        min={0}
                        value={baseNightlyRate}
                        onChange={(e) =>
                            onBaseRateChange(Number(e.target.value) || 0)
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
                            onDiscountPercentChange(Number(e.target.value) || 0)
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
                                onClick={() => onGuaranteeModeChange(opt.id)}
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
                    onChange={(e) => onConciergeNotesChange(e.target.value)}
                    placeholder="Specify Riva transfer preferences, floral staging, cellar temperature, or dietary nuances..."
                    className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] placeholder:text-[#aba59b] focus:outline-none focus:border-[#8e763b] resize-none"
                />
            </div>
        </section>
    );
}
