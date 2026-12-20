'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { SovereignPhoneInput } from '@/components/hotel/auth/SovereignPhoneInput';
import {
    DateRangeCalendar,
    formatDateDisplay,
    calculateNights,
} from '@/components/ui/DateRangeCalendar';
import { STRICT_COUNTRY_LIST, type CountryIso2 } from '@/lib/data/phoneValidator';

// ============================================================================
// 1. DATA CONTRACTS
// ============================================================================

export interface PatronAndArrivalValues {
    title: string;
    firstName: string;
    lastName: string;
    email: string;
    phoneCountryIso: CountryIso2;
    phoneNumber: string;
    isPhoneValid: boolean;
    countryOfResidence: CountryIso2;
    accompanyingGuestName: string;
    selectedArrivalWindowId: string;
    transportDesignation: string;
    dietaryAndCellarNuances: string;
    specialRequests: string;
}

export interface CheckoutPatronAndArrivalProps {
    values: PatronAndArrivalValues;
    onChange: (patch: Partial<PatronAndArrivalValues>) => void;
    checkInDate: string | null;
    checkOutDate: string | null;
    onApplyDates: (range: { checkIn: string; checkOut: string; nights: number }) => void;
    arrivalHubLabel: string;
    isAuthenticated: boolean;
}

const HONORIFIC_OPTIONS: string[] = ['Mr.', 'Ms.', 'Mrs.', 'Dr.', 'Prof.', 'Lord', 'Lady'];

const ARRIVAL_WINDOWS: {
    id: string;
    label: string;
    timeRange: string;
    description: string;
}[] = [
    {
        id: 'window-early',
        label: 'Early Check-In',
        timeRange: '11:00 – 14:00',
        description: 'Priority suite staging & morning welcome.',
    },
    {
        id: 'window-sunset',
        label: 'Sunset Welcome',
        timeRange: '15:00 – 19:00',
        description: 'Standard docking with twilight aperitivo.',
    },
    {
        id: 'window-charter',
        label: 'Charter / Private Tender',
        timeRange: '19:00+',
        description: 'Direct helipad or private marina reception.',
    },
];

// ============================================================================
// 2. COMPONENT
// ============================================================================

export function CheckoutPatronAndArrival({
    values,
    onChange,
    checkInDate,
    checkOutDate,
    onApplyDates,
    arrivalHubLabel,
    isAuthenticated,
}: CheckoutPatronAndArrivalProps) {
    const [isCalendarOpen, setIsCalendarOpen] = useState<boolean>(false);
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const currentQuery = searchParams.toString();
    const currentCheckoutUrl = currentQuery ? `${pathname}?${currentQuery}` : pathname;
    const encodedRedirect = encodeURIComponent(currentCheckoutUrl);

    const nightsCount =
        checkInDate && checkOutDate ? calculateNights(checkInDate, checkOutDate) : 0;

    return (
        <div className="space-y-6">
            {/* ============================================================== */}
            {/* SECTION 1: PRIMARY PATRON DETAILS                              */}
            {/* ============================================================== */}
            <section className="bg-white border border-[#e8e4dc] p-6 sm:p-8 space-y-6">
                {/* Header Row with Numbered Badge */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[#e8e4dc]">
                    <div className="flex items-start sm:items-center gap-3.5">
                        <span className="w-7 h-7 bg-[#1f1e1d] text-[#fcf9f4] text-xs font-mono flex items-center justify-center shrink-0">
                            1
                        </span>
                        <div>
                            <h2 className="font-serif text-xl sm:text-2xl text-[#1f1e1d] leading-tight">
                                Primary Patron Details
                            </h2>
                            <p className="text-xs text-[#636059] mt-0.5">
                                Confidential guest manifest for suite preparation and key issuance.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 self-start sm:self-auto">
                        {isAuthenticated && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#f6f3ee] border border-[#e8e4dc] text-[10px] font-mono uppercase tracking-[0.16em] text-[#8e763b]">
                                <span
                                    className="w-1.5 h-1.5 rounded-full bg-[#8e763b]"
                                    aria-hidden="true"
                                />
                                <span>Dossier Synced</span>
                            </span>
                        )}
                        <span className="px-2.5 py-1 bg-[#fcf9f4] border border-[#e8e4dc] text-[10px] font-mono uppercase tracking-[0.18em] text-[#78756e]">
                            Required Fields
                        </span>
                    </div>
                </div>

                {/* Discreet Sovereign Access Banner (Unauthenticated Patrons Only) */}
                {!isAuthenticated && (
                    <div className="p-4 bg-[#f6f3ee] border border-[#e8e4dc] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                            <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#8e763b]">
                                Sovereign Patron Access
                            </p>
                            <p className="text-xs text-[#636059] leading-relaxed">
                                Returning patron? Sign in to auto-fill your dossier, apply your
                                Sovereign Courtesy, and unlock Folio Charge.
                            </p>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                            <Link
                                href={`/login?redirect=${encodedRedirect}`}
                                className="h-9 px-4 inline-flex items-center justify-center bg-[#1f1e1d] hover:bg-[#33312f] text-[#fcf9f4] text-[10px] font-mono uppercase tracking-[0.18em] transition-colors"
                            >
                                Sign In
                            </Link>
                            <Link
                                href={`/register?redirect=${encodedRedirect}`}
                                className="h-9 px-4 inline-flex items-center justify-center bg-white border border-[#e8e4dc] hover:border-[#8e763b] text-[#1f1e1d] text-[10px] font-mono uppercase tracking-[0.18em] transition-colors"
                            >
                                Enroll
                            </Link>
                        </div>
                    </div>
                )}

                {/* Row 1: Honorific + Given Name + Surname */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                    <div className="sm:col-span-3 space-y-1.5">
                        <label
                            htmlFor="checkout-title"
                            className="block text-[10px] font-mono uppercase tracking-[0.18em] text-[#636059]"
                        >
                            Honorific
                        </label>
                        <select
                            id="checkout-title"
                            value={values.title}
                            onChange={function (e) {
                                onChange({ title: e.target.value });
                            }}
                            className="w-full h-11 px-3 bg-[#f6f3ee] border border-[#e8e4dc] text-sm text-[#1f1e1d] focus:outline-none focus:border-[#8e763b]"
                        >
                            {HONORIFIC_OPTIONS.map(function (opt) {
                                return (
                                    <option key={opt} value={opt}>
                                        {opt}
                                    </option>
                                );
                            })}
                        </select>
                    </div>

                    <div className="sm:col-span-4 space-y-1.5">
                        <label
                            htmlFor="checkout-first-name"
                            className="block text-[10px] font-mono uppercase tracking-[0.18em] text-[#636059]"
                        >
                            Given Name *
                        </label>
                        <input
                            id="checkout-first-name"
                            type="text"
                            required
                            value={values.firstName}
                            onChange={function (e) {
                                onChange({ firstName: e.target.value });
                            }}
                            placeholder="Julian"
                            className="w-full h-11 px-3.5 bg-[#f6f3ee] border border-[#e8e4dc] text-sm text-[#1f1e1d] placeholder:text-[#a8a298] focus:outline-none focus:border-[#8e763b]"
                        />
                    </div>

                    <div className="sm:col-span-5 space-y-1.5">
                        <label
                            htmlFor="checkout-last-name"
                            className="block text-[10px] font-mono uppercase tracking-[0.18em] text-[#636059]"
                        >
                            Surname *
                        </label>
                        <input
                            id="checkout-last-name"
                            type="text"
                            required
                            value={values.lastName}
                            onChange={function (e) {
                                onChange({ lastName: e.target.value });
                            }}
                            placeholder="Vane"
                            className="w-full h-11 px-3.5 bg-[#f6f3ee] border border-[#e8e4dc] text-sm text-[#1f1e1d] placeholder:text-[#a8a298] focus:outline-none focus:border-[#8e763b]"
                        />
                    </div>
                </div>

                {/* Row 2: Discreet Email (with Envelope Icon & Helper) + Country of Residence */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
                    <div className="sm:col-span-7 space-y-1.5">
                        <label
                            htmlFor="checkout-email"
                            className="block text-[10px] font-mono uppercase tracking-[0.18em] text-[#636059]"
                        >
                            Discreet Email Address *
                        </label>
                        <div className="relative">
                            <span
                                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8c867c] pointer-events-none"
                                aria-hidden="true"
                            >
                                <svg
                                    className="w-4 h-4"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.6"
                                >
                                    <rect x="2" y="4" width="20" height="16" rx="1" />
                                    <polyline points="22,6 12,13 2,6" />
                                </svg>
                            </span>
                            <input
                                id="checkout-email"
                                type="email"
                                required
                                value={values.email}
                                onChange={function (e) {
                                    onChange({ email: e.target.value });
                                }}
                                placeholder="patron@domain.com"
                                className="w-full h-11 pl-10 pr-3.5 bg-[#f6f3ee] border border-[#e8e4dc] text-sm text-[#1f1e1d] placeholder:text-[#a8a298] focus:outline-none focus:border-[#8e763b]"
                            />
                        </div>
                        <p className="text-[11px] text-[#78756e]">
                            Used exclusively for encrypted digital key &amp; folio dispatch.
                        </p>
                    </div>

                    <div className="sm:col-span-5 space-y-1.5">
                        <label
                            htmlFor="checkout-residence"
                            className="block text-[10px] font-mono uppercase tracking-[0.18em] text-[#636059]"
                        >
                            Country of Residence
                        </label>
                        <select
                            id="checkout-residence"
                            value={values.countryOfResidence}
                            onChange={function (e) {
                                onChange({ countryOfResidence: e.target.value as CountryIso2 });
                            }}
                            className="w-full h-11 px-3 bg-[#f6f3ee] border border-[#e8e4dc] text-sm text-[#1f1e1d] focus:outline-none focus:border-[#8e763b]"
                        >
                            {STRICT_COUNTRY_LIST.map(function (country) {
                                return (
                                    <option key={country.iso} value={country.iso}>
                                        {country.name}
                                    </option>
                                );
                            })}
                        </select>
                    </div>
                </div>

                {/* Row 3: Direct Mobile (SovereignPhoneInput) + Accompanying Guest */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
                    <div className="sm:col-span-7">
                        <SovereignPhoneInput
                            selectedIso={values.phoneCountryIso}
                            value={values.phoneNumber}
                            onChange={function (phoneState) {
                                onChange({
                                    phoneCountryIso: phoneState.countryIso,
                                    phoneNumber: phoneState.rawInput,
                                    isPhoneValid: phoneState.isValid,
                                });
                            }}
                        />
                    </div>

                    <div className="sm:col-span-5 space-y-1.5">
                        <label
                            htmlFor="checkout-companion"
                            className="block text-[10px] font-mono uppercase tracking-[0.18em] text-[#636059]"
                        >
                            Accompanying Guest (Optional)
                        </label>
                        <input
                            id="checkout-companion"
                            type="text"
                            value={values.accompanyingGuestName}
                            onChange={function (e) {
                                onChange({ accompanyingGuestName: e.target.value });
                            }}
                            placeholder="Full name for suite manifest"
                            className="w-full h-11 px-3.5 bg-[#f6f3ee] border border-[#e8e4dc] text-sm text-[#1f1e1d] placeholder:text-[#a8a298] focus:outline-none focus:border-[#8e763b]"
                        />
                    </div>
                </div>
            </section>

            {/* ============================================================== */}
            {/* SECTION 2: ARRIVAL LOGISTICS & HOST ORCHESTRATION              */}
            {/* ============================================================== */}
            <section className="bg-white border border-[#e8e4dc] p-6 sm:p-8 space-y-6">
                {/* Header Row with Numbered Badge */}
                <div className="flex items-start sm:items-center gap-3.5 pb-5 border-b border-[#e8e4dc]">
                    <span className="w-7 h-7 bg-[#1f1e1d] text-[#fcf9f4] text-xs font-mono flex items-center justify-center shrink-0">
                        2
                    </span>
                    <div>
                        <h2 className="font-serif text-xl sm:text-2xl text-[#1f1e1d] leading-tight">
                            Arrival Logistics &amp; Host Orchestration
                        </h2>
                        <p className="text-xs text-[#636059] mt-0.5">
                            Coordinated with {arrivalHubLabel} for seamless private transfer.
                        </p>
                    </div>
                </div>

                {/* 3-Column Arrival Window Radio Cards */}
                <div className="space-y-2">
                    <span className="block text-[10px] font-mono uppercase tracking-[0.18em] text-[#636059]">
                        Estimated Arrival Window
                    </span>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {ARRIVAL_WINDOWS.map(function (win) {
                            const isSelected = values.selectedArrivalWindowId === win.id;

                            return (
                                <button
                                    key={win.id}
                                    type="button"
                                    onClick={function () {
                                        onChange({ selectedArrivalWindowId: win.id });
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
                                            {win.label}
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
                                    <p className="text-[11px] font-mono text-[#8e763b] mt-1">
                                        {win.timeRange}
                                    </p>
                                    <p className="text-[11px] text-[#78756e] mt-1.5 leading-snug">
                                        {win.description}
                                    </p>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Vessel / Flight Designation */}
                <div className="space-y-1.5">
                    <label
                        htmlFor="checkout-transport"
                        className="block text-[10px] font-mono uppercase tracking-[0.18em] text-[#636059]"
                    >
                        Flight / Yacht / Helipad Tail Number (Optional)
                    </label>
                    <input
                        id="checkout-transport"
                        type="text"
                        value={values.transportDesignation}
                        onChange={function (e) {
                            onChange({ transportDesignation: e.target.value });
                        }}
                        placeholder="e.g., LX-1672 arriving Naples, or M/Y Aurelia docking 16:00"
                        className="w-full h-11 px-3.5 bg-[#f6f3ee] border border-[#e8e4dc] text-sm text-[#1f1e1d] placeholder:text-[#a8a298] focus:outline-none focus:border-[#8e763b]"
                    />
                </div>

                {/* Dietary & Cellar Nuances + Special Requests */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <label
                            htmlFor="checkout-dietary"
                            className="block text-[10px] font-mono uppercase tracking-[0.18em] text-[#636059]"
                        >
                            Dietary &amp; Cellar Nuances
                        </label>
                        <textarea
                            id="checkout-dietary"
                            rows={3}
                            value={values.dietaryAndCellarNuances}
                            onChange={function (e) {
                                onChange({ dietaryAndCellarNuances: e.target.value });
                            }}
                            placeholder="Allergies, preferred vintages, or non-alcoholic botanicals..."
                            className="w-full p-3.5 bg-[#f6f3ee] border border-[#e8e4dc] text-sm text-[#1f1e1d] placeholder:text-[#a8a298] focus:outline-none focus:border-[#8e763b] resize-none"
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label
                            htmlFor="checkout-special-requests"
                            className="block text-[10px] font-mono uppercase tracking-[0.18em] text-[#636059]"
                        >
                            Bespoke Majordomo Directives
                        </label>
                        <textarea
                            id="checkout-special-requests"
                            rows={3}
                            value={values.specialRequests}
                            onChange={function (e) {
                                onChange({ specialRequests: e.target.value });
                            }}
                            placeholder="Celebration staging, floral preferences, or quiet-hours protocol..."
                            className="w-full p-3.5 bg-[#f6f3ee] border border-[#e8e4dc] text-sm text-[#1f1e1d] placeholder:text-[#a8a298] focus:outline-none focus:border-[#8e763b] resize-none"
                        />
                    </div>
                </div>
            </section>
        </div>
    );
}

export default CheckoutPatronAndArrival;

