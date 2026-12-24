'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { SingleDateCalendar } from './SingleDateCalendar';
import { parseISODate, toISODate } from '@/components/ui/DateRangeCalendar';
import { SovereignPhoneInput } from '@/components/hotel/auth/SovereignPhoneInput';
import type { CountryIso2, StrictValidationResult } from '@/lib/data/phoneValidator';

// ============================================================================
// 1. TYPE CONTRACTS & VIEW MODELS
// ============================================================================

export interface DepartureSlotOption {
    id: string;
    label: string; // e.g. "MORNING SUNRISE CRUISE" or "TWILIGHT CLIFFSIDE SEATING"
    timeDisplay: string; // e.g. "08:30 AM" or "07:30 PM"
    time: string;
    description: string;
}

export interface ExperienceProvisionOption {
    id: string;
    title: string;
    description: string;
    price: number;
    currencySymbol?: string;
}

export interface TableSeatingOption {
    id: string;
    label: string;
    description: string;
}

export interface DiningVenueContextDetails {
    venueName: string;
    cuisineType: string;
    dressCode?: string;
    michelinStars?: number | null;
}

interface Section02Copy {
    heading: string;
    curatorBadge: string;
    checklistLabel: string;
    directivesLabel: string;
    directivesPlaceholder: string;
    directivesHelper: string;
}

interface CategoryExperienceCopy {
    statusBadge: string;
    partySuffix: string;
    manifestSubtitle: string;
    passEmailLabel: string;
    termsCopy: string;
}

export interface ExperienceSchedulingFormValues {
    selectedDateDisplay: string; // e.g. "Wednesday, 28 October 2026"
    selectedDateIso?: string; // e.g. "2026-10-28"
    checkOutDateIso?: string;
    stayNightContext?: string; // e.g. "Stay Night 3 of 6 • Positano Pontoon"
    isDateLocked?: boolean;
    guestsCount: number;
    maxGuests: number;
    selectedDepartureSlotId: string;
    selectedProvisionIds: string[];
    gastronomicDirectives: string;
    tableSeatingPreference?: string;
    leadPatronName: string;
    sanctuaryResidence: string;
    directPhoneCountryCode: string;
    directPhoneNumber: string;
    directPhoneIso?: CountryIso2;
    nauticalPassEmail: string;
    termsAccepted: boolean;
}

export interface ExperienceSchedulingFormProps {
    bookingType?: 'EXPERIENCE' | 'DINING_RESERVATION';
    experienceCategory?: string;
    sanctuarySlug?: string;
    seatingOptions?: TableSeatingOption[];
    diningDetails?: DiningVenueContextDetails;
    values: ExperienceSchedulingFormValues;
    departureSlots: DepartureSlotOption[];
    provisions: ExperienceProvisionOption[];
    currencySymbol?: string;
    minDateIso?: string | null;
    maxDateIso?: string | null;
    onChange: (updated: Partial<ExperienceSchedulingFormValues>) => void;
    disabled?: boolean;
}

// ============================================================================
// 2. HELPERS: Date Formatting, Seating Fallbacks & Category-Aware Copy
// ============================================================================

function formatEditorialDateDisplay(isoDate: string): string {
    if (!isoDate) return 'Select Date';
    try {
        const date = parseISODate(isoDate);
        return date.toLocaleDateString('en-US', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        });
    } catch {
        return isoDate;
    }
}

function isMaritimeCategory(experienceCategory?: string): boolean {
    const normalized = (experienceCategory || '').toLowerCase();
    return (
        normalized.includes('maritime') ||
        normalized.includes('marine') ||
        normalized.includes('yacht') ||
        normalized.includes('nautical') ||
        normalized.includes('sail') ||
        normalized.includes('riva') ||
        normalized.includes('cruise')
    );
}

function isWellnessCategory(experienceCategory?: string): boolean {
    const normalized = (experienceCategory || '').toLowerCase();
    return (
        normalized.includes('wellness') ||
        normalized.includes('spa') ||
        normalized.includes('thermal') ||
        normalized.includes('thalasso') ||
        normalized.includes('caldarium')
    );
}

function resolveSection02Copy(
    bookingType: 'EXPERIENCE' | 'DINING_RESERVATION',
    experienceCategory?: string
): Section02Copy {
    if (bookingType === 'DINING_RESERVATION') {
        return {
            heading: 'Table Staging & Sommelier Cellar Pairings',
            curatorBadge: 'CURATED BY HEAD SOMMELIER ROBERTO',
            checklistLabel: 'CURATED CELLAR & TASTING ADD-ONS',
            directivesLabel: 'GASTRONOMIC DIRECTIVES & DIETARY RESTRICTIONS',
            directivesPlaceholder:
                'Specify severe allergies, shellfish / gluten intolerances, rare vintage decanting requests, or anniversary table celebrations...',
            directivesHelper:
                'Executive Chef & Sommelier review directives upon table staging.',
        };
    }

    if (isMaritimeCategory(experienceCategory)) {
        return {
            heading: 'Maritime & Gastronomic Calibrations',
            curatorBadge: 'CURATED BY HEAD SOMMELIER ROBERTO',
            checklistLabel: 'ON-BOARD PROVISIONS',
            directivesLabel: 'GASTRONOMIC DIRECTIVES & MARITIME REQUESTS',
            directivesPlaceholder:
                'Specify allergies, preferred mineral vintages (San Pellegrino / Acqua Panna), music preferences, or anniversary toasts...',
            directivesHelper:
                'Captain & Sommelier review all inscriptions 3 hours prior to dock departure.',
        };
    }

    if (isWellnessCategory(experienceCategory)) {
        return {
            heading: 'Sensory & Thermal Calibrations',
            curatorBadge: 'CURATED BY SANCTUARY SPA DIRECTOR',
            checklistLabel: 'RITUAL ENHANCEMENTS',
            directivesLabel: 'SENSORY & THERMAL DIRECTIVES',
            directivesPlaceholder:
                'Specify preferred essential oil notes, thermal water temperature preferences, pressure level, or sensitivities...',
            directivesHelper:
                'Spa Director & Master Therapist prepare your chamber 2 hours prior to arrival.',
        };
    }

    return {
        heading: 'Bespoke Expedition Calibrations',
        curatorBadge: 'CURATED BY SANCTUARY CONCIERGE',
        checklistLabel: 'CURATED ADD-ONS',
        directivesLabel: 'BESPOKE DIRECTIVES & PREFERENCES',
        directivesPlaceholder:
            'Specify dietary notes, pace preferences, private photography requests, or commemorative occasions...',
        directivesHelper:
            'Your dedicated Sanctuary Liaison reviews all preferences prior to departure.',
    };
}

function resolveCategoryExperienceCopy(experienceCategory?: string): CategoryExperienceCopy {
    if (isMaritimeCategory(experienceCategory)) {
        return {
            statusBadge: 'CLEAR TIDE & BLUE HORIZON',
            partySuffix: 'Aboard',
            manifestSubtitle: 'Private Charter Manifest',
            passEmailLabel: 'NAUTICAL PASS INSCRIPTION EMAIL',
            termsCopy:
                'I confirm authorization for the Aurelia Maritime Charter, weather safety clearances, and cancellation protocol (48h courtesy notice). In the event of adverse swell, harbor master will reschedule to next available daylight tide or annul with zero folio impact.',
        };
    }

    if (isWellnessCategory(experienceCategory)) {
        return {
            statusBadge: 'PRIVATE THERMAL SANCTUARY',
            partySuffix: 'Reserved',
            manifestSubtitle: 'Private Spa Ritual Manifest',
            passEmailLabel: 'THERMAL PASS INSCRIPTION EMAIL',
            termsCopy:
                'I confirm my thermal ritual reservation, health & sensory advisories, and the 24h courtesy cancellation policy. Chambers are prepared exclusively for your party prior to arrival.',
        };
    }

    return {
        statusBadge: 'CURATED SANCTUARY EXPEDITION',
        partySuffix: 'Reserved',
        manifestSubtitle: 'Private Expedition Manifest',
        passEmailLabel: 'EXPERIENCE PASS INSCRIPTION EMAIL',
        termsCopy:
            'I confirm my private expedition reservation, sanctuary guide allocation, and the 48h courtesy cancellation policy. In the event of inclement conditions, your Sanctuary Liaison will reschedule or annul with zero folio impact.',
    };
}

const SANCTUARY_SEATING_FALLBACKS: Record<string, TableSeatingOption[]> = {
    'sanctuary-positano': [
        {
            id: 'cliffside-terrace',
            label: 'CLIFFSIDE EDGE TERRACE',
            description: 'First-line panoramic horizon view overlooking the Tyrrhenian Sea.',
        },
        {
            id: 'sommelier-alcove',
            label: 'PRIVATE CELLAR ALCOVE',
            description: 'Historic Roman limestone vault with dedicated master sommelier service.',
        },
        {
            id: 'interior-loggia',
            label: 'SANCTUARY PANORAMIC LOGGIA',
            description: 'Acoustically secluded indoor salon with floor-to-ceiling glass arches.',
        },
    ],
    'sanctuary-engadin': [
        {
            id: 'glacier-window',
            label: 'GLACIER OBSERVATORY WINDOW',
            description: 'Panoramic alpine glass framing the snow-covered Bernina peaks.',
        },
        {
            id: 'stone-pine-stube',
            label: 'HERITAGE STONE-PINE STUBE',
            description: 'Centuries-old Swiss timbered dining room with warm candlelight.',
        },
        {
            id: 'hearthside-alcove',
            label: 'HEARTHSIDE ALCOVE',
            description: 'Intimate granite fireside seating with private sommelier attention.',
        },
    ],
    'sanctuary-antibes': [
        {
            id: 'umbrella-pine-terrace',
            label: 'UMBRELLA PINE TERRACE',
            description: 'Candlelit Provençal terrace beneath ancient Mediterranean pines.',
        },
        {
            id: 'cove-deck',
            label: 'WATERFRONT COVE DECK',
            description: 'Limestone seaside seating steps from the turquoise Mediterranean.',
        },
        {
            id: 'garden-salon',
            label: 'PROVENÇAL GARDEN SALON',
            description: 'Secluded indoor-outdoor salon opening onto the walled rose garden.',
        },
    ],
};

const NEUTRAL_SEATING_FALLBACK: TableSeatingOption[] = [
    {
        id: 'main-salon',
        label: 'MAIN DINING SALON',
        description: 'Signature sanctuary dining room with curated table staging.',
    },
    {
        id: 'terrace-seating',
        label: 'OUTDOOR TERRACE',
        description: 'Open-air sanctuary seating with panoramic views.',
    },
    {
        id: 'private-alcove',
        label: 'PRIVATE SOMMELIER ALCOVE',
        description: 'Acoustically secluded table with dedicated cellar service.',
    },
];

function resolveSeatingOptions(
    dbOptions?: TableSeatingOption[],
    sanctuarySlug?: string
): TableSeatingOption[] {
    if (Array.isArray(dbOptions) && dbOptions.length > 0) {
        return dbOptions;
    }
    if (sanctuarySlug && SANCTUARY_SEATING_FALLBACKS[sanctuarySlug]) {
        return SANCTUARY_SEATING_FALLBACKS[sanctuarySlug];
    }
    return NEUTRAL_SEATING_FALLBACK;
}

// ============================================================================
// 3. EXPERIENCE & DINING SCHEDULING FORM COMPONENT
// ============================================================================

export function ExperienceSchedulingForm({
    bookingType = 'EXPERIENCE',
    experienceCategory,
    sanctuarySlug,
    seatingOptions,
    diningDetails,
    values,
    departureSlots,
    provisions,
    currencySymbol = '€',
    minDateIso,
    maxDateIso,
    onChange,
    disabled = false,
}: ExperienceSchedulingFormProps) {
    const isDining = bookingType === 'DINING_RESERVATION';

    const resolvedSeatingOptions = useMemo(function () {
        return resolveSeatingOptions(seatingOptions, sanctuarySlug);
    }, [seatingOptions, sanctuarySlug]);

    const section02Copy = useMemo(function () {
        return resolveSection02Copy(bookingType, experienceCategory);
    }, [bookingType, experienceCategory]);

    const categoryCopy = useMemo(function () {
        return resolveCategoryExperienceCopy(experienceCategory);
    }, [experienceCategory]);

    const [isCalendarOpen, setIsCalendarOpen] = useState<boolean>(false);
    const datePickerContainerRef = useRef<HTMLDivElement>(null);

    const resolvedDateIso = useMemo(function () {
        if (values.selectedDateIso) return values.selectedDateIso;
        if (values.selectedDateDisplay && values.selectedDateDisplay.includes('-')) {
            return values.selectedDateDisplay;
        }
        return toISODate(new Date());
    }, [values.selectedDateIso, values.selectedDateDisplay]);

    // Close calendar on outside click
    useEffect(function () {
        if (!isCalendarOpen) return;

        function handleClickOutside(event: MouseEvent) {
            if (
                datePickerContainerRef.current &&
                !datePickerContainerRef.current.contains(event.target as Node)
            ) {
                setIsCalendarOpen(false);
            }
        }

        document.addEventListener('mousedown', handleClickOutside);
        return function () {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isCalendarOpen]);

    function handleGuestDelta(delta: number) {
        const next = Math.max(1, Math.min(values.maxGuests, values.guestsCount + delta));
        if (next !== values.guestsCount) {
            onChange({ guestsCount: next });
        }
    }

    function handleToggleProvision(provisionId: string) {
        const exists = values.selectedProvisionIds.includes(provisionId);
        const nextIds = exists
            ? values.selectedProvisionIds.filter(function (id) {
                  return id !== provisionId;
              })
            : [...values.selectedProvisionIds, provisionId];
        onChange({ selectedProvisionIds: nextIds });
    }

    function handleSelectSingleDate(isoDate: string) {
        const display = formatEditorialDateDisplay(isoDate);
        onChange({
            selectedDateIso: isoDate,
            checkOutDateIso: isoDate,
            selectedDateDisplay: display,
        });
        setIsCalendarOpen(false);
    }

    function handlePhoneChange(result: StrictValidationResult) {
        onChange({
            directPhoneCountryCode: result.callingCode,
            directPhoneNumber: result.cleanNationalDigits || result.e164Formatted,
            directPhoneIso: result.countryIso as CountryIso2,
        });
    }

    return (
        <div className="space-y-8">
            {/* ===================================================================== */}
            {/* SECTION 01.0: SCHEDULE & PARTY / TABLE COMPOSITION                   */}
            {/* ===================================================================== */}
            <section
                aria-labelledby="section-01-heading"
                className="bg-white border border-[#e8e4dc] p-6 lg:p-8 space-y-6 shadow-[0_4px_24px_rgba(31,30,29,0.02)]"
            >
                {/* Section Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#e8e4dc]/70 pb-4">
                    <div className="flex items-baseline gap-3">
                        <span className="text-[11px] font-mono tracking-[0.2em] text-[#8e763b] font-semibold">
                            01.0
                        </span>
                        <h2
                            id="section-01-heading"
                            className="font-serif text-xl sm:text-2xl text-[#1f1e1d] font-normal tracking-tight"
                        >
                            {isDining
                                ? 'Gastronomic Schedule & Table Covers'
                                : 'Expedition Schedule & Party Composition'}
                        </h2>
                    </div>

                    <div className="inline-flex items-center gap-1.5 text-[10px] font-mono tracking-[0.2em] uppercase text-[#8e763b]">
                        {isDining ? (
                            <>
                                <span>✦</span>
                                <span>
                                    {diningDetails?.michelinStars
                                        ? `${diningDetails.michelinStars}-STAR MICHELIN RATIFIED`
                                        : 'RESERVED SANCTUARY TABLE'}
                                </span>
                            </>
                        ) : (
                            <>
                                <span>✦</span>
                                <span>{categoryCopy.statusBadge}</span>
                            </>
                        )}
                    </div>
                </div>

                {/* Single-Date Selector & Party Stepper */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
                    {/* Single-Date Picker */}
                    <div ref={datePickerContainerRef} className="relative space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="block text-[10px] font-mono tracking-[0.22em] uppercase text-[#716f6a]">
                                {isDining ? 'RESERVED DINING DATE' : 'RESERVED EXPERIENCE DATE'}
                            </span>
                            {!values.isDateLocked && (
                                <button
                                    type="button"
                                    disabled={disabled}
                                    onClick={function () {
                                        setIsCalendarOpen(!isCalendarOpen);
                                    }}
                                    className="text-[9.5px] font-mono uppercase tracking-[0.16em] text-[#8e763b] hover:text-[#1f1e1d] transition-colors cursor-pointer"
                                >
                                    {isCalendarOpen ? 'CLOSE CALENDAR' : 'CHANGE DATE'}
                                </button>
                            )}
                        </div>

                        {/* Interactive Clickable Date Card Trigger */}
                        <div
                            role="button"
                            tabIndex={values.isDateLocked || disabled ? -1 : 0}
                            onClick={function () {
                                if (!values.isDateLocked && !disabled) {
                                    setIsCalendarOpen(!isCalendarOpen);
                                }
                            }}
                            onKeyDown={function (e) {
                                if ((e.key === 'Enter' || e.key === ' ') && !values.isDateLocked && !disabled) {
                                    e.preventDefault();
                                    setIsCalendarOpen(!isCalendarOpen);
                                }
                            }}
                            className={`bg-[#f6f3ee] border transition-all p-4 flex items-center justify-between gap-3 ${
                                values.isDateLocked || disabled
                                    ? 'border-[#e8e4dc] cursor-default'
                                    : 'border-[#e8e4dc] hover:border-[#8e763b] cursor-pointer'
                            }`}
                        >
                            <div className="flex items-start gap-3">
                                <svg
                                    className="w-4 h-4 text-[#8e763b] mt-0.5 shrink-0"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    aria-hidden="true"
                                >
                                    <path
                                        strokeLinecap="square"
                                        strokeLinejoin="miter"
                                        strokeWidth="1.5"
                                        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                                    />
                                </svg>
                                <div>
                                    <p className="text-sm font-sans font-medium text-[#1f1e1d]">
                                        {values.selectedDateDisplay || (isDining ? 'Select Dining Date' : 'Select Date')}
                                    </p>
                                    {values.stayNightContext && (
                                        <p className="text-[11px] text-[#716f6a] mt-0.5">
                                            {values.stayNightContext}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                                {values.isDateLocked ? (
                                    <span className="px-2 py-0.5 bg-[#1f1e1d] text-[#fcf9f4] text-[9px] font-mono tracking-[0.2em] uppercase">
                                        LOCKED TO RESIDENCE
                                    </span>
                                ) : (
                                    <span className="text-xs text-[#8e763b]">
                                        {isCalendarOpen ? '▲' : '▼'}
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* Single-Date Calendar Popover */}
                        {isCalendarOpen && !values.isDateLocked && (
                            <div className="absolute top-full left-0 mt-2 z-50">
                                <SingleDateCalendar
                                    isOpen={isCalendarOpen && !values.isDateLocked}
                                    selectedDateIso={resolvedDateIso}
                                    minDateIso={minDateIso}
                                    maxDateIso={maxDateIso}
                                    onSelectDate={handleSelectSingleDate}
                                    onClose={function () {
                                        setIsCalendarOpen(false);
                                    }}
                                />
                            </div>
                        )}
                    </div>

                    {/* Party Composition / Covers Stepper */}
                    <div className="space-y-2">
                        <span className="block text-[10px] font-mono tracking-[0.22em] uppercase text-[#716f6a]">
                            {isDining
                                ? `GUEST COVERS (MAX ${values.maxGuests})`
                                : `PARTY COMPOSITION (MAX ${values.maxGuests})`}
                        </span>
                        <div className="bg-[#f6f3ee] border border-[#e8e4dc] p-4 flex items-center justify-between gap-3">
                            <div className="flex items-start gap-3">
                                <svg
                                    className="w-4 h-4 text-[#8e763b] mt-0.5 shrink-0"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    aria-hidden="true"
                                >
                                    <path
                                        strokeLinecap="square"
                                        strokeLinejoin="miter"
                                        strokeWidth="1.5"
                                        d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
                                    />
                                </svg>
                                <div>
                                    <p className="text-sm font-sans font-medium text-[#1f1e1d]">
                                        {values.guestsCount}{' '}
                                        {values.guestsCount === 1 ? 'Guest' : 'Guests'}{' '}
                                        {isDining ? 'at Table' : categoryCopy.partySuffix}
                                    </p>
                                    <p className="text-[11px] text-[#716f6a] mt-0.5">
                                        {isDining
                                            ? diningDetails?.dressCode || 'Formal Evening Attire'
                                            : categoryCopy.manifestSubtitle}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center border border-[#e8e4dc] bg-white">
                                <button
                                    type="button"
                                    disabled={disabled || values.guestsCount <= 1}
                                    onClick={function () {
                                        handleGuestDelta(-1);
                                    }}
                                    aria-label="Decrease guests"
                                    className="w-8 h-8 flex items-center justify-center text-[#1f1e1d] hover:bg-[#f6f3ee] disabled:opacity-40 transition-colors cursor-pointer"
                                >
                                    −
                                </button>
                                <span className="w-8 text-center text-xs font-mono font-semibold text-[#1f1e1d]">
                                    {values.guestsCount}
                                </span>
                                <button
                                    type="button"
                                    disabled={disabled || values.guestsCount >= values.maxGuests}
                                    onClick={function () {
                                        handleGuestDelta(1);
                                    }}
                                    aria-label="Increase guests"
                                    className="w-8 h-8 flex items-center justify-center text-[#1f1e1d] hover:bg-[#f6f3ee] disabled:opacity-40 transition-colors cursor-pointer"
                                >
                                    +
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Departure Window / Seating Service Selector */}
                <div className="space-y-2.5 pt-1">
                    <span className="block text-[10px] font-mono tracking-[0.22em] uppercase text-[#716f6a]">
                        {isDining ? 'SELECT SEATING SERVICE / TABLE TIME' : 'SELECT PREFERRED SESSION'}
                    </span>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {departureSlots.map(function (slot) {
                            const isSelected = values.selectedDepartureSlotId === slot.id;

                            return (
                                <label
                                    key={slot.id}
                                    className={`p-4 border cursor-pointer transition-all flex items-start gap-3 ${
                                        isSelected
                                            ? 'bg-white border-[#1f1e1d] ring-1 ring-[#1f1e1d] shadow-[0_2px_12px_rgba(31,30,29,0.05)]'
                                            : 'bg-[#fcf9f4] border-[#e8e4dc] hover:border-[#bfa76f]'
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        name="departureSlot"
                                        value={slot.id}
                                        checked={isSelected}
                                        disabled={disabled}
                                        onChange={function () {
                                            onChange({ selectedDepartureSlotId: slot.id });
                                        }}
                                        className="mt-1 w-4 h-4 accent-[#1f1e1d]"
                                    />
                                    <div className="flex-1 space-y-1">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-[11px] font-mono tracking-[0.18em] uppercase font-semibold text-[#1f1e1d]">
                                                {slot.label}
                                            </span>
                                            <span className="text-[11px] font-mono text-[#8e763b] font-semibold">
                                                {slot.timeDisplay}
                                            </span>
                                        </div>
                                        <p className="text-[11px] text-[#716f6a] leading-relaxed">
                                            {slot.description}
                                        </p>
                                    </div>
                                </label>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* ===================================================================== */}
            {/* SECTION 02.0: CATEGORY-AWARE CALIBRATIONS & PROVISIONS                */}
            {/* ===================================================================== */}
            <section
                aria-labelledby="section-02-heading"
                className="bg-white border border-[#e8e4dc] p-6 lg:p-8 space-y-6 shadow-[0_4px_24px_rgba(31,30,29,0.02)]"
            >
                {/* Section Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#e8e4dc]/70 pb-4">
                    <div className="flex items-baseline gap-3">
                        <span className="text-[11px] font-mono tracking-[0.2em] text-[#8e763b] font-semibold">
                            02.0
                        </span>
                        <h2
                            id="section-02-heading"
                            className="font-serif text-xl sm:text-2xl text-[#1f1e1d] font-normal tracking-tight"
                        >
                            {section02Copy.heading}
                        </h2>
                    </div>

                    <span className="text-[10px] font-mono tracking-[0.2em] uppercase text-[#716f6a]">
                        {section02Copy.curatorBadge}
                    </span>
                </div>

                {/* Table Seating Preferences (Only displayed when isDining) */}
                {isDining && (
                    <div className="space-y-2.5">
                        <span className="block text-[10px] font-mono tracking-[0.22em] uppercase text-[#716f6a]">
                            TABLE SEATING PLACEMENT
                        </span>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            {resolvedSeatingOptions.map(function (option, index) {
                                const isCurrent =
                                    values.tableSeatingPreference === option.label ||
                                    (!values.tableSeatingPreference && index === 0);

                                return (
                                    <button
                                        key={option.id}
                                        type="button"
                                        disabled={disabled}
                                        onClick={function () {
                                            onChange({ tableSeatingPreference: option.label });
                                        }}
                                        className={`p-3.5 border text-left transition-all cursor-pointer ${
                                            isCurrent
                                                ? 'bg-[#f6f3ee] border-[#1f1e1d] ring-1 ring-[#1f1e1d]'
                                                : 'bg-[#fcf9f4] border-[#e8e4dc] hover:border-[#bfa76f]'
                                        }`}
                                    >
                                        <p className="text-[11px] font-mono tracking-[0.16em] uppercase font-semibold text-[#1f1e1d]">
                                            {option.label}
                                        </p>
                                        <p className="text-[11px] text-[#716f6a] mt-1 leading-snug">
                                            {option.description}
                                        </p>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Provisions / Ritual Enhancements / Sommelier Pairings Checklist */}
                {provisions.length > 0 && (
                    <div className="space-y-3">
                        <span className="block text-[10px] font-mono tracking-[0.22em] uppercase text-[#716f6a]">
                            {section02Copy.checklistLabel}
                        </span>
                        {provisions.map(function (item) {
                            const isChecked = values.selectedProvisionIds.includes(item.id);
                            const symbol = item.currencySymbol || currencySymbol;

                            return (
                                <label
                                    key={item.id}
                                    className={`p-4 border flex items-start justify-between gap-4 cursor-pointer transition-all ${
                                        isChecked
                                            ? 'bg-[#f6f3ee] border-[#1f1e1d]'
                                            : 'bg-[#fcf9f4] border-[#e8e4dc] hover:border-[#bfa76f]'
                                    }`}
                                >
                                    <div className="flex items-start gap-3.5">
                                        <input
                                            type="checkbox"
                                            checked={isChecked}
                                            disabled={disabled}
                                            onChange={function () {
                                                handleToggleProvision(item.id);
                                            }}
                                            className="mt-1 w-4 h-4 accent-[#1f1e1d] border-[#e8e4dc]"
                                        />
                                        <div>
                                            <p className="text-sm font-sans font-semibold text-[#1f1e1d]">
                                                {item.title}
                                            </p>
                                            <p className="text-xs text-[#716f6a] mt-0.5 leading-relaxed">
                                                {item.description}
                                            </p>
                                        </div>
                                    </div>

                                    <span className="text-xs font-mono font-semibold text-[#1f1e1d] shrink-0">
                                        +{symbol}
                                        {item.price.toFixed(2)}
                                    </span>
                                </label>
                            );
                        })}
                    </div>
                )}

                {/* Directives Textarea */}
                <div className="space-y-2 pt-1">
                    <label
                        htmlFor="gastronomic-directives"
                        className="block text-[10px] font-mono tracking-[0.22em] uppercase text-[#716f6a]"
                    >
                        {section02Copy.directivesLabel}
                    </label>
                    <textarea
                        id="gastronomic-directives"
                        rows={3}
                        disabled={disabled}
                        value={values.gastronomicDirectives}
                        onChange={function (e) {
                            onChange({ gastronomicDirectives: e.target.value });
                        }}
                        placeholder={section02Copy.directivesPlaceholder}
                        className="w-full bg-[#f6f3ee] border border-[#e8e4dc] focus:border-[#8e763b] focus:bg-white focus:outline-none p-3.5 text-xs text-[#1f1e1d] placeholder:text-[#a4a199] transition-colors"
                    />
                    <p className="text-[11px] text-[#716f6a]">
                        {section02Copy.directivesHelper}
                    </p>
                </div>
            </section>

            {/* ===================================================================== */}
            {/* SECTION 03.0: LEAD PATRON INSCRIPTION & DISPATCH                      */}
            {/* ===================================================================== */}
            <section
                aria-labelledby="section-03-heading"
                className="bg-white border border-[#e8e4dc] p-6 lg:p-8 space-y-6 shadow-[0_4px_24px_rgba(31,30,29,0.02)]"
            >
                {/* Section Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#e8e4dc]/70 pb-4">
                    <div className="flex items-baseline gap-3">
                        <span className="text-[11px] font-mono tracking-[0.2em] text-[#8e763b] font-semibold">
                            03.0
                        </span>
                        <h2
                            id="section-03-heading"
                            className="font-serif text-xl sm:text-2xl text-[#1f1e1d] font-normal tracking-tight"
                        >
                            Lead Patron Inscription &amp; Dispatch
                        </h2>
                    </div>

                    <span className="text-[10px] font-mono tracking-[0.2em] uppercase text-[#716f6a]">
                        SECURE DISPATCH ENCLAVE
                    </span>
                </div>

                {/* Patron Fields Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {/* Lead Patron */}
                    <div className="space-y-1.5">
                        <label
                            htmlFor="lead-patron-name"
                            className="block text-[10px] font-mono tracking-[0.22em] uppercase text-[#716f6a]"
                        >
                            LEAD PATRON
                        </label>
                        <input
                            id="lead-patron-name"
                            type="text"
                            disabled={disabled}
                            value={values.leadPatronName}
                            onChange={function (e) {
                                onChange({ leadPatronName: e.target.value });
                            }}
                            className="w-full bg-[#f6f3ee] border border-[#e8e4dc] focus:border-[#8e763b] focus:bg-white focus:outline-none px-4 py-3 text-sm text-[#1f1e1d] transition-colors"
                        />
                    </div>

                    {/* Sanctuary Residence */}
                    <div className="space-y-1.5">
                        <label
                            htmlFor="sanctuary-residence"
                            className="block text-[10px] font-mono tracking-[0.22em] uppercase text-[#716f6a]"
                        >
                            SANCTUARY RESIDENCE
                        </label>
                        <input
                            id="sanctuary-residence"
                            type="text"
                            disabled={disabled}
                            value={values.sanctuaryResidence}
                            onChange={function (e) {
                                onChange({ sanctuaryResidence: e.target.value });
                            }}
                            placeholder="e.g. Suite 402 or Non-Resident Patron"
                            className="w-full bg-[#f6f3ee] border border-[#e8e4dc] focus:border-[#8e763b] focus:bg-white focus:outline-none px-4 py-3 text-sm text-[#1f1e1d] transition-colors"
                        />
                    </div>

                    {/* Direct Telephony using SovereignPhoneInput */}
                    <div className="space-y-1.5 md:col-span-2">
                        <SovereignPhoneInput
                            selectedIso={values.directPhoneIso}
                            value={values.directPhoneNumber}
                            label="DIRECT TELEPHONY (MAJORDOMO SMS)"
                            disabled={disabled}
                            required={true}
                            onChange={handlePhoneChange}
                        />
                    </div>

                    {/* Digital Inscription Email */}
                    <div className="space-y-1.5 md:col-span-2">
                        <label
                            htmlFor="nautical-pass-email"
                            className="block text-[10px] font-mono tracking-[0.22em] uppercase text-[#716f6a]"
                        >
                            {isDining
                                ? 'GASTRONOMIC DOCKET & PASS EMAIL'
                                : categoryCopy.passEmailLabel}
                        </label>
                        <input
                            id="nautical-pass-email"
                            type="email"
                            disabled={disabled}
                            value={values.nauticalPassEmail}
                            onChange={function (e) {
                                onChange({ nauticalPassEmail: e.target.value });
                            }}
                            className="w-full bg-[#f6f3ee] border border-[#e8e4dc] focus:border-[#8e763b] focus:bg-white focus:outline-none px-4 py-3 text-sm text-[#1f1e1d] transition-colors"
                        />
                    </div>
                </div>

                {/* Authorization & Protocol Checkbox */}
                <label className="flex items-start gap-3 p-4 bg-[#f6f3ee] border border-[#e8e4dc] cursor-pointer">
                    <input
                        type="checkbox"
                        checked={values.termsAccepted}
                        disabled={disabled}
                        onChange={function (e) {
                            onChange({ termsAccepted: e.target.checked });
                        }}
                        className="mt-0.5 w-4 h-4 accent-[#1f1e1d] shrink-0"
                    />
                    <span className="text-xs text-[#52504b] leading-relaxed">
                        {isDining
                            ? 'I confirm table reservation guidelines, adherence to sanctuary dress code standards, and the 24h courtesy cancellation policy. Table holds are guaranteed for 20 minutes past the designated seating service.'
                            : categoryCopy.termsCopy}
                    </span>
                </label>
            </section>
        </div>
    );
}

export default ExperienceSchedulingForm;