'use client';

import React, { useMemo } from 'react';
import {
    PillowType,
    SovereignTier,
    CurrencyCode,
} from '@/app/generated/prisma/enums';
import { formatTariff } from '@/lib/data/currencyCatalog';

// ============================================================================
// 1. DATA CONTRACTS
// ============================================================================

export interface CheckoutAddOnSlot {
    id: string;
    label: string;
    timeDisplay: string;
    time: string;
    maxCapacity?: number;
}

export interface CheckoutAddOnExtra {
    id: string;
    title: string;
    description?: string;
    price: number;
}

export interface CheckoutAddOnOption {
    id: string;
    kind?: 'EXPERIENCE' | 'DINING_RESERVATION';
    title: string;
    categoryTag: string;
    description: string;
    pricePerPerson: number;
    currency: CurrencyCode | string;
    operatingDays?: number[]; // 0 = Sun .. 6 = Sat
    dailySlots?: CheckoutAddOnSlot[];
    optionalAddOns?: CheckoutAddOnExtra[];
    seatingOptions?: string[];
    bookedCountsByDateSlot?: Record<string, number>; // key: `${YYYY-MM-DD}__${slotId}`
}

export interface SelectedCheckoutExperience {
    experienceId: string;
    kind: 'EXPERIENCE' | 'DINING_RESERVATION';
    scheduledDate: string; // YYYY-MM-DD
    slotId: string;
    selectedAddOnIds: string[];
    tableSeatingPreference?: string;
}

export interface SensoryAndAddOnsValues {
    selectedPillowId: PillowType;
    targetTemperatureCelsius: number;
    selectedExperiences: SelectedCheckoutExperience[];
}

export interface CheckoutSensoryAndAddOnsProps {
    values: SensoryAndAddOnsValues;
    onChange: (patch: Partial<SensoryAndAddOnsValues>) => void;
    addOnOptions: CheckoutAddOnOption[];
    checkInDate: string; // YYYY-MM-DD
    checkOutDate: string; // YYYY-MM-DD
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

function buildStayDateOptions(checkInIso: string, checkOutIso: string): string[] {
    if (!checkInIso || !checkOutIso) return [];
    const dates: string[] = [];
    const cursor = new Date(`${checkInIso}T00:00:00Z`);
    const end = new Date(`${checkOutIso}T00:00:00Z`);

    if (Number.isNaN(cursor.getTime()) || Number.isNaN(end.getTime())) {
        return [];
    }

    let safety = 0;
    while (cursor <= end && safety < 45) {
        dates.push(cursor.toISOString().slice(0, 10));
        cursor.setUTCDate(cursor.getUTCDate() + 1);
        safety += 1;
    }

    return dates;
}

function isDateOperating(isoDate: string, operatingDays?: number[]): boolean {
    if (!Array.isArray(operatingDays) || operatingDays.length === 0) {
        return true;
    }
    const dayOfWeek = new Date(`${isoDate}T00:00:00Z`).getUTCDay();
    return operatingDays.includes(dayOfWeek);
}

function formatStayDatePill(isoDate: string): string {
    const parsed = new Date(`${isoDate}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime())) return isoDate;
    return parsed.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
    });
}

function getSlotBookedCount(
    addon: CheckoutAddOnOption,
    dateIso: string,
    slotId: string
): number {
    if (!addon.bookedCountsByDateSlot) return 0;
    return addon.bookedCountsByDateSlot[`${dateIso}__${slotId}`] ?? 0;
}

function findFirstAvailableSlotId(
    addon: CheckoutAddOnOption,
    dateIso: string
): string {
    const slots = addon.dailySlots || [];
    for (const slot of slots) {
        const booked = getSlotBookedCount(addon, dateIso, slot.id);
        if (typeof slot.maxCapacity !== 'number' || booked < slot.maxCapacity) {
            return slot.id;
        }
    }
    return slots[0]?.id || '';
}

// ============================================================================
// 3. COMPONENT
// ============================================================================

export function CheckoutSensoryAndAddOns({
    values,
    onChange,
    addOnOptions,
    checkInDate,
    checkOutDate,
    guestsCount,
    sanctuaryName,
    sanctuaryCurrency,
    sovereignTier,
    isAuthenticated,
}: CheckoutSensoryAndAddOnsProps) {
    const stayDates = useMemo(
        function () {
            return buildStayDateOptions(checkInDate, checkOutDate);
        },
        [checkInDate, checkOutDate]
    );

    function handleStepTemperature(delta: number) {
        const next = Math.min(
            26,
            Math.max(16, Number((values.targetTemperatureCelsius + delta).toFixed(1)))
        );
        onChange({ targetTemperatureCelsius: next });
    }

    function handleToggleAddOn(addon: CheckoutAddOnOption) {
        const exists = values.selectedExperiences.some(function (item) {
            return item.experienceId === addon.id;
        });

        if (exists) {
            onChange({
                selectedExperiences: values.selectedExperiences.filter(function (item) {
                    return item.experienceId !== addon.id;
                }),
            });
            return;
        }

        const firstOperatingDate =
            stayDates.find(function (d) {
                return isDateOperating(d, addon.operatingDays);
            }) ||
            stayDates[0] ||
            checkInDate;

        const firstSlotId = findFirstAvailableSlotId(addon, firstOperatingDate);
        const kind = addon.kind || 'EXPERIENCE';

        const newSelection: SelectedCheckoutExperience = {
            experienceId: addon.id,
            kind,
            scheduledDate: firstOperatingDate,
            slotId: firstSlotId,
            selectedAddOnIds: [],
            tableSeatingPreference:
                kind === 'DINING_RESERVATION' && addon.seatingOptions?.length
                    ? addon.seatingOptions[0]
                    : undefined,
        };

        onChange({
            selectedExperiences: [...values.selectedExperiences, newSelection],
        });
    }

    function handleUpdateExperience(
        experienceId: string,
        patch: Partial<SelectedCheckoutExperience>
    ) {
        onChange({
            selectedExperiences: values.selectedExperiences.map(function (item) {
                if (item.experienceId !== experienceId) return item;
                return { ...item, ...patch };
            }),
        });
    }

    function handleToggleExtra(experienceId: string, extraId: string) {
        const current = values.selectedExperiences.find(function (item) {
            return item.experienceId === experienceId;
        });
        if (!current) return;

        const exists = current.selectedAddOnIds.includes(extraId);
        const nextIds = exists
            ? current.selectedAddOnIds.filter(function (id) {
                  return id !== extraId;
              })
            : [...current.selectedAddOnIds, extraId];

        handleUpdateExperience(experienceId, { selectedAddOnIds: nextIds });
    }

    const tierInfo = resolveTierCourtesyLabel(sovereignTier);

    return (
        <div className="space-y-6">
            {/* ============================================================== */}
            {/* SECTION 3: SANCTUARY COMFORT & PILLOW ARCHITECTURE             */}
            {/* ============================================================== */}
            <section className="bg-white border border-[#e8e4dc] p-6 sm:p-8 space-y-6">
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
            {/* SECTION 4: CURATED SANCTUARY ADD-ONS (EXPERIENCES & DINING)    */}
            {/* ============================================================== */}
            <section className="bg-white border border-[#e8e4dc] p-6 sm:p-8 space-y-6">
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
                                Private charters, thermal rituals, and Michelin dining at{' '}
                                {sanctuaryName}.
                            </p>
                        </div>
                    </div>

                    <span className="self-start sm:self-auto px-2.5 py-1 bg-[#1f1e1d] text-[#e8d5a3] text-[10px] font-mono uppercase tracking-[0.2em]">
                        Aurelia Reserve
                    </span>
                </div>

                {addOnOptions.length === 0 ? (
                    <div className="p-6 bg-[#f6f3ee] border border-[#e8e4dc] text-center">
                        <p className="text-xs text-[#636059]">
                            No additional seasonal experiences or dining tables are scheduled for
                            this sanctuary. Your majordomo can arrange bespoke excursions upon
                            arrival.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {addOnOptions.map(function (addon) {
                            const selection = values.selectedExperiences.find(function (item) {
                                return item.experienceId === addon.id;
                            });
                            const isSelected = Boolean(selection);
                            const currency = addon.currency || sanctuaryCurrency;
                            const totalForParty = addon.pricePerPerson * guestsCount;

                            const extrasSubtotal = selection
                                ? (addon.optionalAddOns || [])
                                      .filter(function (ex) {
                                          return selection.selectedAddOnIds.includes(ex.id);
                                      })
                                      .reduce(function (sum, ex) {
                                          return sum + ex.price;
                                      }, 0)
                                : 0;

                            return (
                                <div
                                    key={addon.id}
                                    className={`border transition-colors ${
                                        isSelected
                                            ? 'bg-[#f6f3ee] border-[#1f1e1d]'
                                            : 'bg-white border-[#e8e4dc] hover:border-[#8e763b]'
                                    }`}
                                >
                                    {/* Card Header Trigger */}
                                    <button
                                        type="button"
                                        onClick={function () {
                                            handleToggleAddOn(addon);
                                        }}
                                        aria-pressed={isSelected}
                                        className="w-full text-left p-4 sm:p-5 cursor-pointer flex items-start justify-between gap-4"
                                    >
                                        <div className="flex items-start gap-3.5 min-w-0">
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
                                                {addon.pricePerPerson === 0 &&
                                                addon.kind === 'DINING_RESERVATION'
                                                    ? 'À la carte'
                                                    : formatTariff(
                                                          totalForParty + extrasSubtotal,
                                                          currency
                                                      )}
                                            </p>
                                            {addon.pricePerPerson > 0 && (
                                                <p className="text-[10px] font-mono text-[#78756e] mt-0.5">
                                                    {formatTariff(addon.pricePerPerson, currency)} /
                                                    guest
                                                </p>
                                            )}
                                        </div>
                                    </button>

                                    {/* Inline Progressive Disclosure Panel */}
                                    {isSelected && selection && (
                                        <div className="px-4 sm:px-5 pb-5 pt-4 border-t border-[#e8e4dc] bg-white/70 space-y-5">
                                            {/* 1. Stay Date Selection */}
                                            {stayDates.length > 0 && (
                                                <div className="space-y-2">
                                                    <span className="block text-[10px] font-mono uppercase tracking-[0.18em] text-[#636059]">
                                                        Select Stay Date
                                                    </span>
                                                    <div className="flex flex-wrap gap-2">
                                                        {stayDates.map(function (dateIso) {
                                                            const operates = isDateOperating(
                                                                dateIso,
                                                                addon.operatingDays
                                                            );
                                                            const isCurrentDate =
                                                                selection.scheduledDate === dateIso;

                                                            return (
                                                                <button
                                                                    key={dateIso}
                                                                    type="button"
                                                                    disabled={!operates}
                                                                    onClick={function () {
                                                                        const nextSlotId =
                                                                            findFirstAvailableSlotId(
                                                                                addon,
                                                                                dateIso
                                                                            );
                                                                        handleUpdateExperience(
                                                                            addon.id,
                                                                            {
                                                                                scheduledDate:
                                                                                    dateIso,
                                                                                slotId: nextSlotId,
                                                                            }
                                                                        );
                                                                    }}
                                                                    className={`px-3 py-1.5 text-[11px] font-mono border transition-colors ${
                                                                        !operates
                                                                            ? 'bg-[#f6f3ee]/60 border-[#e8e4dc] text-[#a4a199] line-through cursor-not-allowed'
                                                                            : isCurrentDate
                                                                            ? 'bg-[#1f1e1d] border-[#1f1e1d] text-[#fcf9f4] cursor-pointer'
                                                                            : 'bg-white border-[#e8e4dc] text-[#1f1e1d] hover:border-[#8e763b] cursor-pointer'
                                                                    }`}
                                                                >
                                                                    {formatStayDatePill(dateIso)}
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            )}

                                            {/* 2. Session / Seating Slot Selection */}
                                            {addon.dailySlots && addon.dailySlots.length > 0 && (
                                                <div className="space-y-2">
                                                    <span className="block text-[10px] font-mono uppercase tracking-[0.18em] text-[#636059]">
                                                        {addon.kind === 'DINING_RESERVATION'
                                                            ? 'Select Seating Service'
                                                            : 'Select Session Window'}
                                                    </span>
                                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                                        {addon.dailySlots.map(function (slot) {
                                                            const booked = getSlotBookedCount(
                                                                addon,
                                                                selection.scheduledDate,
                                                                slot.id
                                                            );
                                                            const isFull =
                                                                typeof slot.maxCapacity ===
                                                                    'number' &&
                                                                booked >= slot.maxCapacity;
                                                            const isCurrentSlot =
                                                                selection.slotId === slot.id &&
                                                                !isFull;

                                                            return (
                                                                <button
                                                                    key={slot.id}
                                                                    type="button"
                                                                    disabled={isFull}
                                                                    onClick={function () {
                                                                        handleUpdateExperience(
                                                                            addon.id,
                                                                            { slotId: slot.id }
                                                                        );
                                                                    }}
                                                                    className={`p-3 border text-left transition-colors flex items-center justify-between gap-2 ${
                                                                        isFull
                                                                            ? 'bg-[#f6f3ee]/60 border-[#e8e4dc] opacity-55 cursor-not-allowed'
                                                                            : isCurrentSlot
                                                                            ? 'bg-[#f6f3ee] border-[#1f1e1d] cursor-pointer'
                                                                            : 'bg-white border-[#e8e4dc] hover:border-[#8e763b] cursor-pointer'
                                                                    }`}
                                                                >
                                                                    <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#1f1e1d] font-medium">
                                                                        {slot.label}
                                                                    </span>
                                                                    <span className="text-[11px] font-mono text-[#8e763b]">
                                                                        {isFull
                                                                            ? 'FULL'
                                                                            : slot.timeDisplay}
                                                                    </span>
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            )}

                                            {/* 3. Table Seating Placement (Dining Only) */}
                                            {addon.kind === 'DINING_RESERVATION' &&
                                                addon.seatingOptions &&
                                                addon.seatingOptions.length > 0 && (
                                                    <div className="space-y-2">
                                                        <span className="block text-[10px] font-mono uppercase tracking-[0.18em] text-[#636059]">
                                                            Table Seating Placement
                                                        </span>
                                                        <div className="flex flex-wrap gap-2">
                                                            {addon.seatingOptions.map(function (
                                                                seat
                                                            ) {
                                                                const isCurrentSeat =
                                                                    selection.tableSeatingPreference ===
                                                                    seat;

                                                                return (
                                                                    <button
                                                                        key={seat}
                                                                        type="button"
                                                                        onClick={function () {
                                                                            handleUpdateExperience(
                                                                                addon.id,
                                                                                {
                                                                                    tableSeatingPreference:
                                                                                        seat,
                                                                                }
                                                                            );
                                                                        }}
                                                                        className={`px-3 py-1.5 text-[11px] font-mono border transition-colors cursor-pointer ${
                                                                            isCurrentSeat
                                                                                ? 'bg-[#1f1e1d] border-[#1f1e1d] text-[#fcf9f4]'
                                                                                : 'bg-white border-[#e8e4dc] text-[#1f1e1d] hover:border-[#8e763b]'
                                                                        }`}
                                                                    >
                                                                        {seat}
                                                                    </button>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                )}

                                            {/* 4. Optional Provisions / Cellar Add-Ons */}
                                            {addon.optionalAddOns &&
                                                addon.optionalAddOns.length > 0 && (
                                                    <div className="space-y-2">
                                                        <span className="block text-[10px] font-mono uppercase tracking-[0.18em] text-[#636059]">
                                                            Optional Provisions &amp; Pairings
                                                        </span>
                                                        <div className="space-y-2">
                                                            {addon.optionalAddOns.map(function (
                                                                extra
                                                            ) {
                                                                const isExtraChecked =
                                                                    selection.selectedAddOnIds.includes(
                                                                        extra.id
                                                                    );

                                                                return (
                                                                    <label
                                                                        key={extra.id}
                                                                        className={`p-3 border flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                                                                            isExtraChecked
                                                                                ? 'bg-[#f6f3ee] border-[#1f1e1d]'
                                                                                : 'bg-white border-[#e8e4dc] hover:border-[#8e763b]'
                                                                        }`}
                                                                    >
                                                                        <div className="flex items-center gap-2.5 min-w-0">
                                                                            <input
                                                                                type="checkbox"
                                                                                checked={
                                                                                    isExtraChecked
                                                                                }
                                                                                onChange={function () {
                                                                                    handleToggleExtra(
                                                                                        addon.id,
                                                                                        extra.id
                                                                                    );
                                                                                }}
                                                                                className="w-3.5 h-3.5 accent-[#1f1e1d] shrink-0"
                                                                            />
                                                                            <span className="text-xs text-[#1f1e1d] truncate">
                                                                                {extra.title}
                                                                            </span>
                                                                        </div>
                                                                        <span className="text-xs font-mono text-[#1f1e1d] shrink-0">
                                                                            +
                                                                            {formatTariff(
                                                                                extra.price,
                                                                                currency
                                                                            )}
                                                                        </span>
                                                                    </label>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                )}
                                        </div>
                                    )}
                                </div>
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