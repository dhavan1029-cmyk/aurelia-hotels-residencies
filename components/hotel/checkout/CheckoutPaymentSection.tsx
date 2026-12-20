'use client';

import React from 'react';
import Link from 'next/link';
import { PaymentMethod } from '@/app/generated/prisma/enums';

// ============================================================================
// 1. DATA CONTRACTS
// ============================================================================

export interface PaymentSectionValues {
    paymentMethodType: PaymentMethod;
    cardHolderName: string;
    cardNumber: string;
    cardExpiry: string;
    cardCvc: string;
    voucherCodeApplied: string;
    agreeToPolicies: boolean;
}

export interface CheckoutPaymentSectionProps {
    values: PaymentSectionValues;
    onChange: (patch: Partial<PaymentSectionValues>) => void;
    sanctuaryName: string;
    returnHref: string;
    isAuthenticated: boolean;
}

const GUARANTEE_TABS: {
    id: PaymentMethod;
    label: string;
    subtitle: string;
}[] = [
    {
        id: PaymentMethod.CARD_GUARANTEE,
        label: 'Card Guarantee',
        subtitle: 'Authorization hold only • Settled upon departure',
    },
    {
        id: PaymentMethod.WIRE_TRANSFER,
        label: 'Wire Transfer',
        subtitle: 'Swiss IBAN • Cleared 72h prior to arrival',
    },
    {
        id: PaymentMethod.FOLIO_CHARGE,
        label: 'Folio Charge',
        subtitle: 'Direct Sovereign Patron account billing',
    },
];

// ============================================================================
// 2. COMPONENT
// ============================================================================

export function CheckoutPaymentSection({
    values,
    onChange,
    sanctuaryName,
    returnHref,
    isAuthenticated,
}: CheckoutPaymentSectionProps) {
    function handleCardNumberChange(raw: string) {
        const digitsOnly = raw.replace(/\D/g, '').slice(0, 16);
        const grouped = digitsOnly.replace(/(\d{4})(?=\d)/g, '$1 ');
        onChange({ cardNumber: grouped });
    }

    function handleExpiryChange(raw: string) {
        const digitsOnly = raw.replace(/\D/g, '').slice(0, 4);
        const formatted =
            digitsOnly.length > 2
                ? `${digitsOnly.slice(0, 2)} / ${digitsOnly.slice(2)}`
                : digitsOnly;
        onChange({ cardExpiry: formatted });
    }

    return (
        <div className="space-y-6">
            {/* ============================================================== */}
            {/* SECTION 5: PAYMENT & SOVEREIGN GUARANTEE                       */}
            {/* ============================================================== */}
            <section className="bg-white border border-[#e8e4dc] p-6 sm:p-8 space-y-6">
                {/* Header Row with Numbered Badge */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[#e8e4dc]">
                    <div className="flex items-start sm:items-center gap-3.5">
                        <span className="w-7 h-7 bg-[#1f1e1d] text-[#fcf9f4] text-xs font-mono flex items-center justify-center shrink-0">
                            5
                        </span>
                        <div>
                            <h2 className="font-serif text-xl sm:text-2xl text-[#1f1e1d] leading-tight">
                                Payment &amp; Sovereign Guarantee
                            </h2>
                            <p className="text-xs text-[#636059] mt-0.5">
                                256-bit encrypted authorization. No immediate charge is captured.
                            </p>
                        </div>
                    </div>

                    <span className="self-start sm:self-auto px-2.5 py-1 bg-[#f6f3ee] border border-[#e8e4dc] text-[10px] font-mono uppercase tracking-[0.18em] text-[#78756e]">
                        TLS 1.3 Encrypted
                    </span>
                </div>

                {/* 3-Column Payment Method Tabs */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {GUARANTEE_TABS.map(function (tab) {
                        const isSelected = values.paymentMethodType === tab.id;
                        const isDisabled =
                            tab.id === PaymentMethod.FOLIO_CHARGE && !isAuthenticated;

                        return (
                            <button
                                key={tab.id}
                                type="button"
                                disabled={isDisabled}
                                onClick={function () {
                                    onChange({ paymentMethodType: tab.id });
                                }}
                                aria-pressed={isSelected}
                                className={`text-left p-4 border transition-colors ${
                                    isDisabled
                                        ? 'bg-[#fcf9f4] border-[#e8e4dc] opacity-50 cursor-not-allowed'
                                        : isSelected
                                          ? 'bg-[#f6f3ee] border-[#1f1e1d] cursor-pointer'
                                          : 'bg-white border-[#e8e4dc] hover:border-[#8e763b] cursor-pointer'
                                }`}
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <p className="text-xs font-medium text-[#1f1e1d]">
                                        {tab.label}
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
                                <p className="text-[11px] text-[#78756e] mt-1.5 leading-snug">
                                    {isDisabled
                                        ? 'Available exclusively to signed-in Sovereign Patrons.'
                                        : tab.subtitle}
                                </p>
                            </button>
                        );
                    })}
                </div>

                {/* Method-Specific Panel */}
                {values.paymentMethodType === PaymentMethod.CARD_GUARANTEE && (
                    <div className="space-y-4 pt-2">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <label
                                    htmlFor="checkout-card-holder"
                                    className="block text-[10px] font-mono uppercase tracking-[0.18em] text-[#636059]"
                                >
                                    Cardholder Name *
                                </label>
                                <input
                                    id="checkout-card-holder"
                                    type="text"
                                    value={values.cardHolderName}
                                    onChange={function (e) {
                                        onChange({ cardHolderName: e.target.value });
                                    }}
                                    placeholder="JULIAN VANE"
                                    className="w-full h-11 px-3.5 bg-[#f6f3ee] border border-[#e8e4dc] text-sm text-[#1f1e1d] placeholder:text-[#a8a298] focus:outline-none focus:border-[#8e763b]"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label
                                    htmlFor="checkout-card-number"
                                    className="block text-[10px] font-mono uppercase tracking-[0.18em] text-[#636059]"
                                >
                                    Card Number *
                                </label>
                                <input
                                    id="checkout-card-number"
                                    type="text"
                                    inputMode="numeric"
                                    value={values.cardNumber}
                                    onChange={function (e) {
                                        handleCardNumberChange(e.target.value);
                                    }}
                                    placeholder="4000 0000 0000 0000"
                                    className="w-full h-11 px-3.5 bg-[#f6f3ee] border border-[#e8e4dc] font-mono text-sm text-[#1f1e1d] placeholder:text-[#a8a298] focus:outline-none focus:border-[#8e763b]"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                            <div className="space-y-1.5">
                                <label
                                    htmlFor="checkout-card-expiry"
                                    className="block text-[10px] font-mono uppercase tracking-[0.18em] text-[#636059]"
                                >
                                    Expiry (MM / YY) *
                                </label>
                                <input
                                    id="checkout-card-expiry"
                                    type="text"
                                    inputMode="numeric"
                                    value={values.cardExpiry}
                                    onChange={function (e) {
                                        handleExpiryChange(e.target.value);
                                    }}
                                    placeholder="08 / 29"
                                    className="w-full h-11 px-3.5 bg-[#f6f3ee] border border-[#e8e4dc] font-mono text-sm text-[#1f1e1d] placeholder:text-[#a8a298] focus:outline-none focus:border-[#8e763b]"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label
                                    htmlFor="checkout-card-cvc"
                                    className="block text-[10px] font-mono uppercase tracking-[0.18em] text-[#636059]"
                                >
                                    Security Code *
                                </label>
                                <input
                                    id="checkout-card-cvc"
                                    type="password"
                                    inputMode="numeric"
                                    maxLength={4}
                                    value={values.cardCvc}
                                    onChange={function (e) {
                                        onChange({
                                            cardCvc: e.target.value.replace(/\D/g, '').slice(0, 4),
                                        });
                                    }}
                                    placeholder="•••"
                                    className="w-full h-11 px-3.5 bg-[#f6f3ee] border border-[#e8e4dc] font-mono text-sm text-[#1f1e1d] placeholder:text-[#a8a298] focus:outline-none focus:border-[#8e763b]"
                                />
                            </div>

                            <div className="col-span-2 space-y-1.5">
                                <label
                                    htmlFor="checkout-voucher"
                                    className="block text-[10px] font-mono uppercase tracking-[0.18em] text-[#636059]"
                                >
                                    Sovereign Privilege / Voucher Code
                                </label>
                                <input
                                    id="checkout-voucher"
                                    type="text"
                                    value={values.voucherCodeApplied}
                                    onChange={function (e) {
                                        onChange({
                                            voucherCodeApplied: e.target.value.toUpperCase(),
                                        });
                                    }}
                                    placeholder="Optional code"
                                    className="w-full h-11 px-3.5 bg-[#f6f3ee] border border-[#e8e4dc] font-mono text-sm text-[#1f1e1d] placeholder:text-[#a8a298] focus:outline-none focus:border-[#8e763b]"
                                />
                            </div>
                        </div>
                    </div>
                )}

                {values.paymentMethodType === PaymentMethod.WIRE_TRANSFER && (
                    <div className="p-4 sm:p-5 bg-[#f6f3ee] border border-[#e8e4dc] space-y-2">
                        <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#8e763b]">
                            Private Banking &amp; Escrow Protocol
                        </p>
                        <p className="text-xs text-[#636059] leading-relaxed">
                            Upon ratification, our Treasury Desk will dispatch encrypted Swiss IBAN
                            instructions for {sanctuaryName}. Your suite remains held for 48 hours
                            pending settlement confirmation.
                        </p>
                    </div>
                )}

                {values.paymentMethodType === PaymentMethod.FOLIO_CHARGE && (
                    <div className="p-4 sm:p-5 bg-[#f6f3ee] border border-[#e8e4dc] space-y-2">
                        <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#8e763b]">
                            Direct Sovereign Folio Billing
                        </p>
                        <p className="text-xs text-[#636059] leading-relaxed">
                            This reservation will be inscribed directly onto your accredited
                            Sovereign Patron ledger and settled per your standing estate mandate.
                        </p>
                    </div>
                )}

                {/* Charter Ratification Checkbox */}
                <div className="pt-4 border-t border-[#e8e4dc]">
                    <button
                        type="button"
                        onClick={function () {
                            onChange({ agreeToPolicies: !values.agreeToPolicies });
                        }}
                        aria-pressed={values.agreeToPolicies}
                        className="w-full flex items-start gap-3.5 text-left cursor-pointer group"
                    >
                        <span
                            className={`mt-0.5 w-4 h-4 border flex items-center justify-center shrink-0 transition-colors ${
                                values.agreeToPolicies
                                    ? 'bg-[#1f1e1d] border-[#1f1e1d] text-[#fcf9f4]'
                                    : 'bg-white border-[#c5bfb4] group-hover:border-[#8e763b]'
                            }`}
                            aria-hidden="true"
                        >
                            {values.agreeToPolicies && (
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
                        <span className="text-xs text-[#636059] leading-relaxed">
                            I ratify the{' '}
                            <span className="text-[#1f1e1d] underline underline-offset-2">
                                Sanctuary Cancellation &amp; Privacy Charter
                            </span>{' '}
                            for {sanctuaryName}, acknowledging complimentary modification up to 7
                            days prior to arrival.
                        </span>
                    </button>
                </div>
            </section>

            {/* Bottom Return Link */}
            <div className="flex items-center justify-between pt-2">
                <Link
                    href={returnHref}
                    className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.18em] text-[#636059] hover:text-[#1f1e1d] transition-colors"
                >
                    <span aria-hidden="true">←</span>
                    <span>Return to Sanctuary Selection</span>
                </Link>
            </div>
        </div>
    );
}

export default CheckoutPaymentSection;