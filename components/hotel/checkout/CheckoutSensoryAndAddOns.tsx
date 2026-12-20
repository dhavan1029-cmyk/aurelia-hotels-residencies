'use client';

import React from 'react';
import {
    PillowType,
    SovereignTier,
    CurrencyCode,
} from '@/app/generated/prisma/enums';
import { formatTariff } from '@/lib/data/currencyCatalog';

// ============================================================================
// 1. DATA CONTRACTS
// ============================================================================

export interface CheckoutAddOnOption {
    id: string;
    title: string;
    categoryTag: string;
    description: string;
    pricePerPerson: number;
    currency: CurrencyCode | string;
}

export interface SensoryAndAddOnsValues {
    selectedPillowId: PillowType;
    targetTemperatureCelsius: number;
    selectedAddOnIds: string[];
}

export interface CheckoutSensoryAndAddOnsProps {
    values: SensoryAndAddOnsValues;
    onChange: (patch: Partial<SensoryAndAddOnsValues>) => void;
    addOnOptions: CheckoutAddOnOption[];
    guestsCount: number;
    sanctuaryName: string;
    sanctuaryCurrency: CurrencyCode | string;
    sovereignTier?: SovereignTier;
    isAuthenticated: boolean;
}

const PILLOW_OPTIONS: {
    id: PillowType;
    label: string;
    subtitle: string;
    description: string;
}[] = [
    {
        id: PillowType.ORGANIC_GOOSE_DOWN,
        label: 'Organic Goose Down',
        subtitle: '900-Fill Alpine Loft',
        description: 'Cloud-soft Hungarian white goose down in 600TC organic percale.',
    },
    {
        id: PillowType.BUCKWHEAT,
        label: 'Japanese Buckwheat',
        subtitle: 'Orthopedic Hull',
        description: 'Breathable, firm cervical alignment with natural airflow.',
    },
    {
        id: PillowType.SILK_LATEX,
        label: 'Mulberry Silk & Latex',
        subtitle: 'Responsive Contour',
        description: 'Naturally cooling Talalay core wrapped in Grade-6A mulberry silk.',
    },
    {
        id: PillowType.HYPOALLERGENIC_MEMORY,
        label: 'Botanical Memory',
        subtitle: 'Zero-Allergen Core',
        description: 'Plant-oil infused viscoelastic foam for weightless pressure relief.',
    },
];

// ============================================================================
// 2. HELPERS
// ============================================================================

function resolveTierCourtesyLabel(tier?: SovereignTier): {
    title: string;
    discountText: string;
} {
    switch (tier) {
        case SovereignTier.IMPERIAL_HONORARY:
            return {
                title: 'Imperial Honorary Fellow',
                discountText: '20% Sovereign Courtesy applied to residence tariff',
            };
        case SovereignTier.SOVEREIGN_KEY:
            return {
                title: 'Tier I Sovereign Fellow',
                discountText: '15% Sovereign Courtesy applied to residence tariff',
            };
        case SovereignTier.EXPLORER:
        default:
            return {
                title: 'Sovereign Explorer',
                discountText: '10% Sovereign Courtesy applied to residence tariff',
            };
    }
}

// ============================================================================
// 3. COMPONENT
// ============================================================================

export function CheckoutSensoryAndAddOns({
    values,
    onChange,
    addOnOptions,
    guestsCount,
    sanctuaryName,
    sanctuaryCurrency,
    sovereignTier,
    isAuthenticated,
}: CheckoutSensoryAndAddOnsProps) {
    function handleStepTemperature(delta: number) {
        const next = Math.min(
            26,
            Math.max(16, Number((values.targetTemperatureCelsius + delta).toFixed(1)))
        );
        onChange({ targetTemperatureCelsius: next });
    }

    function handleToggleAddOn(addOnId: string) {
        const exists = values.selectedAddOnIds.includes(addOnId);
        const nextIds = exists
            ? values.selectedAddOnIds.filter(function (id) {
                  return id !== addOnId;
              })
            : [...values.selectedAddOnIds, addOnId];

        onChange({ selectedAddOnIds: nextIds });
    }

    const tierInfo = resolveTierCourtesyLabel(sovereignTier);

    return (
        <div className="space-y-6">
            {/* ============================================================== */}
            {/* SECTION 3: SANCTUARY COMFORT & PILLOW ARCHITECTURE             */}
            {/* ============================================================== */}
            <section className="bg-white border border-[#e8e4dc] p-6 sm:p-8 space-y-6">
                {/* Header Row with Numbered Badge */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[#e8e4dc]">
                    <div className="flex items-start sm:items-center gap-3.5">
                        <span className="w-7 h-7 bg-[#1f1e1d] text-[#fcf9f4] text-xs font-mono flex items-center justify-center shrink-0">
                            3
                        </span>
                        <div>
                            <h2 className="font-serif text-xl sm:text-2xl text-[#1f1e1d] leading-tight">
                                Sanctuary Comfort &amp; Pillow Architecture
                            </h2>
                            <p className="text-xs text-[#636059] mt-0.5">
                                Pre-calibrated in your suite two hours prior to arrival.
                            </p>
                        </div>
                    </div>

                    <span className="self-start sm:self-auto px-2.5 py-1 bg-[#f6f3ee] border border-[#e8e4dc] text-[10px] font-mono uppercase tracking-[0.18em] text-[#8e763b]">
                        Sensory Protocol
                    </span>
                </div>

                {/* Pillow Architecture Radio Cards */}
                <div className="space-y-2.5">
                    <span className="block text-[10px] font-mono uppercase tracking-[0.18em] text-[#636059]">
                        Bespoke Pillow Selection
                    </span>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {PILLOW_OPTIONS.map(function (pillow) {
                            const isSelected = values.selectedPillowId === pillow.id;

                            return (
                                <button
                                    key={pillow.id}
                                    type="button"
                                    onClick={function () {
                                        onChange({ selectedPillowId: pillow.id });
                                    }}
                                    aria-pressed={isSelected}
                                    className={`text-left p-4 border transition-colors cursor-pointer ${
                                        isSelected
                                            ? 'bg-[#f6f3ee] border-[#1f1e1d]'
                                            : 'bg-white border-[#e8e4dc] hover:border-[#8e763b]'
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <p className="text-xs font-medium text-[#1f1e1d]">
                                            {pillow.label}
                                        </p>
                                        <span
                                            className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                                                isSelected
                                                    ? 'border-[#1f1e1d]'
                                                    : 'border-[#c5bfb4]'
                                            }`}
                                        >
                                            {isSelected && (
                                                <span className="w-1.5 h-1.5 rounded-full bg-[#1f1e1d]" />
                                            )}
                                        </span>
                                    </div>
                                    <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8e763b] mt-1">
                                        {pillow.subtitle}
                                    </p>
                                    <p className="text-[11px] text-[#78756e] mt-1.5 leading-snug">
                                        {pillow.description}
                                    </p>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Suite Staging Ambient Climate Stepper */}
                <div className="p-4 sm:p-5 bg-[#f6f3ee] border border-[#e8e4dc] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#8e763b]">
                            Suite Staging Ambient Climate
                        </p>
                        <p className="text-xs text-[#636059] mt-1">
                            Target suite temperature synchronized via silent geothermal HVAC.
                        </p>
                    </div>

                    <div className="flex items-center bg-white border border-[#ded9ce] shrink-0 self-start sm:self-auto">
                        <button
                            type="button"
                            onClick={function () {
                                handleStepTemperature(-0.5);
                            }}
                            disabled={values.targetTemperatureCelsius <= 16}
                            aria-label="Decrease suite temperature"
                            className="w-10 h-10 flex items-center justify-center text-sm font-mono text-[#1f1e1d] hover:bg-[#f6f3ee] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                            −
                        </button>
                        <span className="px-4 h-10 flex items-center justify-center border-x border-[#ded9ce] font-mono text-sm font-medium text-[#1f1e1d] min-w-20">
                            {values.targetTemperatureCelsius.toFixed(1) || 20}°C
                        </span>
                        <button
                            type="button"
                            onClick={function () {
                                handleStepTemperature(0.5);
                            }}
                            disabled={values.targetTemperatureCelsius >= 26}
                            aria-label="Increase suite temperature"
                            className="w-10 h-10 flex items-center justify-center text-sm font-mono text-[#1f1e1d] hover:bg-[#f6f3ee] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                            +
                        </button>
                    </div>
                </div>
            </section>

            {/* ============================================================== */}
            {/* SECTION 4: CURATED SANCTUARY ADD-ONS                           */}
            {/* ============================================================== */}
            <section className="bg-white border border-[#e8e4dc] p-6 sm:p-8 space-y-6">
                {/* Header Row with Numbered Badge & AURELIA RESERVE */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[#e8e4dc]">
                    <div className="flex items-start sm:items-center gap-3.5">
                        <span className="w-7 h-7 bg-[#1f1e1d] text-[#fcf9f4] text-xs font-mono flex items-center justify-center shrink-0">
                            4
                        </span>
                        <div>
                            <h2 className="font-serif text-xl sm:text-2xl text-[#1f1e1d] leading-tight">
                                Curated Sanctuary Add-Ons
                            </h2>
                            <p className="text-xs text-[#636059] mt-0.5">
                                Private charters, thermal rituals, and cellar provisions at{' '}
                                {sanctuaryName}.
                            </p>
                        </div>
                    </div>

                    <span className="self-start sm:self-auto px-2.5 py-1 bg-[#1f1e1d] text-[#e8d5a3] text-[10px] font-mono uppercase tracking-[0.2em]">
                        Aurelia Reserve
                    </span>
                </div>

                {/* Add-On Checkbox Cards */}
                {addOnOptions.length === 0 ? (
                    <div className="p-6 bg-[#f6f3ee] border border-[#e8e4dc] text-center">
                        <p className="text-xs text-[#636059]">
                            No additional seasonal experiences are scheduled for this sanctuary.
                            Your majordomo can arrange bespoke excursions upon arrival.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {addOnOptions.map(function (addon) {
                            const isSelected = values.selectedAddOnIds.includes(addon.id);
                            const totalForParty = addon.pricePerPerson * guestsCount;
                            const currency = addon.currency || sanctuaryCurrency;

                            return (
                                <button
                                    key={addon.id}
                                    type="button"
                                    onClick={function () {
                                        handleToggleAddOn(addon.id);
                                    }}
                                    aria-pressed={isSelected}
                                    className={`w-full text-left p-4 sm:p-5 border transition-colors cursor-pointer flex items-start justify-between gap-4 ${
                                        isSelected
                                            ? 'bg-[#f6f3ee] border-[#1f1e1d]'
                                            : 'bg-white border-[#e8e4dc] hover:border-[#8e763b]'
                                    }`}
                                >
                                    <div className="flex items-start gap-3.5 min-w-0">
                                        {/* Custom Square Checkbox */}
                                        <span
                                            className={`mt-0.5 w-4 h-4 border flex items-center justify-center shrink-0 transition-colors ${
                                                isSelected
                                                    ? 'bg-[#1f1e1d] border-[#1f1e1d] text-[#fcf9f4]'
                                                    : 'bg-white border-[#c5bfb4]'
                                            }`}
                                            aria-hidden="true"
                                        >
                                            {isSelected && (
                                                <svg
                                                    className="w-2.5 h-2.5"
                                                    viewBox="0 0 12 12"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    strokeWidth="2"
                                                >
                                                    <polyline points="2,6 5,9 10,3" />
                                                </svg>
                                            )}
                                        </span>

                                        <div className="min-w-0">
                                            <span className="inline-block text-[9px] font-mono uppercase tracking-[0.18em] text-[#8e763b]">
                                                {addon.categoryTag}
                                            </span>
                                            <p className="font-serif text-base text-[#1f1e1d] mt-0.5">
                                                {addon.title}
                                            </p>
                                            <p className="text-xs text-[#636059] mt-1 leading-relaxed">
                                                {addon.description}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="text-right shrink-0">
                                        <p className="font-mono text-sm font-medium text-[#1f1e1d]">
                                            {formatTariff(totalForParty, currency)}
                                        </p>
                                        <p className="text-[10px] font-mono text-[#78756e] mt-0.5">
                                            {formatTariff(addon.pricePerPerson, currency)} / guest
                                        </p>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* ============================================================== */}
            {/* SOVEREIGN PRIVILEGE BANNER                                     */}
            {/* ============================================================== */}
            <div className="bg-[#1f1e1d] text-[#fcf9f4] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-[#33312f]">
                <div className="flex items-start gap-3.5">
                    <span className="text-[#bfa76f] text-base mt-0.5" aria-hidden="true">
                        ✦
                    </span>
                    <div>
                        <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#bfa76f]">
                            {isAuthenticated ? tierInfo.title : 'Sovereign Patronage'}
                        </p>
                        <p className="text-xs sm:text-sm text-[#fcf9f4]/90 mt-1">
                            {isAuthenticated
                                ? tierInfo.discountText
                                : 'Complimentary late departure & welcome cellar aperitivo included with direct reservation.'}
                        </p>
                    </div>
                </div>

                <span className="self-start sm:self-auto px-3 py-1.5 border border-[#bfa76f]/50 text-[10px] font-mono uppercase tracking-[0.18em] text-[#bfa76f] shrink-0">
                    {isAuthenticated ? 'Active Privilege' : 'Direct Benefit'}
                </span>
            </div>
        </div>
    );
}

export default CheckoutSensoryAndAddOns;
