'use client';

import Image from 'next/image';
import { CancelBookingButton } from '@/components/hotel/CancelBookingButton';

export interface InscribedVoucherActivity {
    id: string;
    title: string;
    itemType: string;
    scheduledDateDisplay?: string;
    totalPrice: number;
    currency: string;
    canCancel: boolean;
}

export interface VoucherStayDates {
    suiteTitle: string;
    suiteUnitBadge: string;
    viewOrientation: string;
    squareMeters: number;
    checkInDate: string;
    checkOutDate: string;
    nightsCount: number;
    guestsCount: number;
}

export interface VoucherInclusion {
    id: string;
    title: string;
    description: string;
}

export interface VoucherFolioTransaction {
    id: string;
    amount: number;
    type: string;
    status: string;
    timestamp: string;
    note?: string;
}

export interface VoucherFolioAccounting {
    currencySymbol: string;
    currencyCode: string;
    suiteTariffTotal: number;
    experiencesTotal?: number;
    diningTotal?: number;
    sovereignDiscountTotal?: number;
    cityTaxAndResortDues: number;
    hospitalityVatPercentage: number;
    hospitalityVatAmount: number;
    cleaningFee?: number;
    grandTotal: number;
    depositPaid?: number;
    balanceDueAtCheckIn?: number;
    isSettled: boolean;
    folioStatus?: string;
    paymentMethodType?: string | null;
    gatewayReferenceId?: string;
    vatInvoiceNumber: string;
    payments?: VoucherFolioTransaction[];
}


export interface ResidenceHostLiaison {
    name: string;
    title: string;
    avatarUrl?: string;
}

export interface SovereignVoucherCardData {
    bookingReference?: string;
    cardLastFour: string;
    cardIssuer: string;
    stay: VoucherStayDates;
    inclusions: VoucherInclusion[];
    assignedHost: ResidenceHostLiaison;
    accounting: VoucherFolioAccounting;
    inscribedActivities?: InscribedVoucherActivity[];
    canCancelActivities?: boolean;
}

export interface SovereignVoucherCardProps {
    data: SovereignVoucherCardData;
    onViewInvoice?: () => void;
    className?: string;
}

function formatMoney(symbol: string, amount: number): string {
    return `${symbol}${amount.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

export function SovereignVoucherCard({
    data,
    onViewInvoice,
    className = '',
}: SovereignVoucherCardProps) {
    const {
        cardLastFour,
        cardIssuer,
        stay,
        inclusions,
        assignedHost,
        accounting,
    } = data;

    const experiencesTotal = accounting.experiencesTotal ?? 0;
    const diningTotal = accounting.diningTotal ?? 0;
    const sovereignDiscountTotal = accounting.sovereignDiscountTotal ?? 0;
    const depositPaid = accounting.depositPaid ?? 0;
    const balanceDue =
        accounting.balanceDueAtCheckIn ??
        Math.max(0, accounting.grandTotal - depositPaid);
    const payments = accounting.payments ?? [];

    function handleViewInvoice() {
        if (onViewInvoice) {
            onViewInvoice();
            return;
        }
        alert(`Accessing Official VAT Folio: ${accounting.vatInvoiceNumber}`);
    }

    return (
        <article
            className={`w-full max-w-360 mx-auto bg-white border border-[#e8e4dc] shadow-[0_8px_32px_rgba(31,30,29,0.04)] overflow-hidden ${className}`}
        >
            {/* Top Folio Header Bar */}
            <div className="px-6 sm:px-10 py-5 bg-[#f6f2ea] border-b border-[#ded9ce] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#8e763b]" />
                    <div>
                        <span className="block text-[9px] font-sans font-semibold uppercase tracking-[0.24em] text-[#8e8a82]">
                            OFFICIAL GUEST FOLIO
                        </span>
                        <h2 className="font-serif text-lg sm:text-xl font-normal text-[#1f1e1d] tracking-tight">
                            The Sovereign Residence Voucher
                        </h2>
                    </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                    <div className="px-3 py-1.5 bg-white border border-[#ded9ce] text-[10px] font-sans text-[#5c5952] flex items-center gap-2 shadow-2xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        <span className="font-medium text-[#1f1e1d] uppercase tracking-wider">
                            {accounting.isSettled
                                ? 'PAYMENT SETTLEMENT • Fully Guaranteed'
                                : 'PAYMENT PENDING • Pre-Authorization Active'}
                        </span>
                        <span className="text-[#a4a098]">•</span>
                        <span className="font-mono text-[#8e763b]">
                            {cardIssuer} •••• {cardLastFour}
                        </span>
                    </div>
                </div>
            </div>

            {/* 3-Column Itemized Monograph Grid */}
            <div className="p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
                {/* COLUMN 1: Sanctuary & Horizon Details (4 Cols) */}
                <div className="lg:col-span-4 space-y-6">
                    <div>
                        <span className="block text-[9px] font-sans font-semibold uppercase tracking-[0.22em] text-[#8e763b] mb-1.5">
                            SANCTUARY &amp; CHAMBER
                        </span>
                        <h3 className="font-serif text-xl sm:text-2xl font-normal text-[#1f1e1d] tracking-tight">
                            {stay.suiteTitle}
                        </h3>
                        <div className="flex items-center gap-2 mt-2">
                            <span className="px-2.5 py-0.5 bg-[#f6f2ea] border border-[#ded9ce] text-[10px] font-sans font-semibold text-[#8e763b] uppercase tracking-wider">
                                {stay.suiteUnitBadge}
                            </span>
                            <span className="text-xs text-[#78756d] font-sans font-light">
                                {stay.viewOrientation} • {stay.squareMeters} m²
                            </span>
                        </div>
                    </div>

                    {/* Stay Dates Box */}
                    <div className="space-y-3 pt-4 border-t border-[#eeeae2]">
                        <span className="block text-[9px] font-sans font-semibold uppercase tracking-[0.2em] text-[#8e8a82]">
                            STAY HORIZON
                        </span>

                        <div className="p-3.5 bg-white border border-[#ded9ce] shadow-2xs space-y-1">
                            <span className="text-[9px] font-sans uppercase tracking-wider text-[#8e8a82] block">
                                ARRIVAL CHECK-IN
                            </span>
                            <span className="font-serif text-sm font-semibold text-[#1f1e1d] block">
                                {stay.checkInDate}
                            </span>
                            <span className="text-[11px] font-sans text-[#78756d] font-light block">
                                Guaranteed early entry from 15:00
                            </span>
                        </div>

                        <div className="p-3.5 bg-white border border-[#ded9ce] shadow-2xs space-y-1">
                            <span className="text-[9px] font-sans uppercase tracking-wider text-[#8e8a82] block">
                                DEPARTURE CHECK-OUT
                            </span>
                            <span className="font-serif text-sm font-semibold text-[#1f1e1d] block">
                                {stay.checkOutDate}
                            </span>
                            <span className="text-[11px] font-sans text-[#78756d] font-light block">
                                Leisure departure until 14:00
                            </span>
                        </div>

                        <div className="pt-2 flex items-center justify-between text-xs font-sans text-[#5c5952] px-1">
                            <span>
                                Duration: <strong>{stay.nightsCount} Nights</strong>
                            </span>
                            <span>•</span>
                            <span>
                                Party: <strong>{stay.guestsCount} Discerning Patrons</strong>
                            </span>
                        </div>
                    </div>
                </div>

                {/* COLUMN 2: Curated Privileges & Assigned Liaison (4 Cols) */}
                <div className="lg:col-span-4 space-y-6 lg:border-l lg:border-r border-[#eeeae2] lg:px-8">
                    <div>
                        <span className="block text-[9px] font-sans font-semibold uppercase tracking-[0.22em] text-[#8e763b] mb-1.5">
                            INCLUDED RESIDENTIAL PRIVILEGES
                        </span>
                        <h4 className="font-serif text-lg font-normal text-[#1f1e1d] tracking-tight">
                            SOVEREIGN TIER PRIVILEGES
                        </h4>
                    </div>

                    <div className="space-y-3.5 text-xs font-sans">
                        {inclusions.map(function (item) {
                            return (
                                <div key={item.id} className="flex items-start gap-2.5">
                                    <svg
                                        className="w-4 h-4 text-[#8e763b] shrink-0 mt-0.5"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                    <div>
                                        <span className="font-medium text-[#1f1e1d] block">
                                            {item.title}
                                        </span>
                                        <span className="text-[11px] text-[#6e6b64] font-light leading-snug block mt-0.5">
                                            {item.description}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Assigned Majordomo Liaison Badge */}
                    <div className="pt-4 border-t border-[#eeeae2] flex items-center gap-3 p-3.5 bg-white border shadow-2xs">
                        <div className="relative w-10 h-10 rounded-full overflow-hidden bg-[#eeeae2] border border-[#dcdad5] shrink-0">
                            {assignedHost.avatarUrl ? (
                                <Image
                                    src={assignedHost.avatarUrl}
                                    alt={assignedHost.name}
                                    fill
                                    sizes="40px"
                                    className="object-cover object-center"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center font-serif text-xs font-bold text-[#1f1e1d]">
                                    MD
                                </div>
                            )}
                        </div>
                        <div className="min-w-0">
                            <span className="text-[9px] font-sans uppercase tracking-[0.18em] text-[#8e763b] block">
                                ASSIGNED RESIDENCE HOST
                            </span>
                            <span className="font-serif text-sm font-semibold text-[#1f1e1d] truncate block">
                                {assignedHost.name}
                            </span>
                            <span className="text-[10px] text-[#78756d] font-sans font-light truncate block">
                                {assignedHost.title}
                            </span>
                        </div>
                    </div>
                </div>
               
                {/* COLUMN 3: Complete Payment Folio & Ledger (4 Cols) */}
                <div className="lg:col-span-4 flex flex-col justify-between space-y-6">
                    <div className="space-y-4">
                        <div>
                            <span className="block text-[9px] font-sans font-semibold uppercase tracking-[0.22em] text-[#8e763b] mb-1.5">
                                {accounting.isSettled
                                    ? 'SETTLED FINANCIAL FOLIO'
                                    : 'AUTHORIZED FINANCIAL FOLIO'}
                            </span>
                            <h4 className="font-serif text-lg font-normal text-[#1f1e1d] tracking-tight">
                                Investment Breakdown
                            </h4>
                        </div>

                        <div className="space-y-2.5 text-xs font-sans">
                            {/* Suite Tariff */}
                            <div className="flex items-center justify-between text-[#5f5c56]">
                                <span>Suite Tariff ({stay.nightsCount} Nights)</span>
                                <span className="font-medium text-[#1f1e1d]">
                                    {formatMoney(
                                        accounting.currencySymbol,
                                        accounting.suiteTariffTotal
                                    )}
                                </span>
                            </div>

                            {/* Curated Experiences */}
                            {experiencesTotal > 0 && (
                                <div className="flex items-center justify-between text-[#5f5c56]">
                                    <span>Curated Sanctuary Experiences</span>
                                    <span className="font-medium text-[#1f1e1d]">
                                        {formatMoney(
                                            accounting.currencySymbol,
                                            experiencesTotal
                                        )}
                                    </span>
                                </div>
                            )}

                            {/* Curated Dining Reservations */}
                            {diningTotal > 0 && (
                                <div className="flex items-center justify-between text-[#5f5c56]">
                                    <span>Curated Dining Reservations</span>
                                    <span className="font-medium text-[#1f1e1d]">
                                        {formatMoney(
                                            accounting.currencySymbol,
                                            diningTotal
                                        )}
                                    </span>
                                </div>
                            )}

                            {/* Sovereign Courtesy Discount */}
                            {sovereignDiscountTotal > 0 && (
                                <div className="flex items-center justify-between text-[#8e763b]">
                                    <span>Sovereign Courtesy Privilege</span>
                                    <span className="font-medium">
                                        −{formatMoney(
                                            accounting.currencySymbol,
                                            sovereignDiscountTotal
                                        )}
                                    </span>
                                </div>
                            )}

                            {/* Riva Harbor Transit */}
                            <div className="flex items-center justify-between text-[#5f5c56]">
                                <span>Riva Tender Transfer</span>
                                <span className="font-medium text-[#24633b] uppercase text-[10px] tracking-wider">
                                    Complimentary
                                </span>
                            </div>

                            {/* Cleaning Fee */}
                            {(Number(accounting.cleaningFee) > 0) && (
                                <div className="flex items-center justify-between text-[#5f5c56]">
                                    <span>Sanctuary Preparation Fee</span>
                                    <span className="font-medium text-[#1f1e1d]">
                                        {formatMoney(
                                            accounting.currencySymbol,
                                            accounting.cleaningFee || 0
                                        )}
                                    </span>
                                </div>
                            )}

                            {/* City Tax & Dues */}
                            <div className="flex items-center justify-between text-[#5f5c56]">
                                <span>City Tax &amp; Resort Dues</span>
                                <span className="font-medium text-[#1f1e1d]">
                                    {formatMoney(
                                        accounting.currencySymbol,
                                        accounting.cityTaxAndResortDues
                                    )}
                                </span>
                            </div>

                            {/* VAT */}
                            <div className="flex items-center justify-between text-[#5f5c56]">
                                <span>
                                    Hospitality VAT ({accounting.hospitalityVatPercentage}%)
                                </span>
                                <span className="font-medium text-[#1f1e1d]">
                                    {formatMoney(
                                        accounting.currencySymbol,
                                        accounting.hospitalityVatAmount
                                    )}
                                </span>
                            </div>

                            {/* Grand Total */}
                            <div className="pt-3.5 border-t border-[#ded9ce] flex items-baseline justify-between">
                                <div>
                                    <span className="font-serif text-sm font-semibold text-[#1f1e1d] block">
                                        Total Sovereign Folio
                                    </span>
                                    <span className="text-[10px] text-[#78756d] font-sans font-light">
                                        All taxes &amp; statutory dues included
                                    </span>
                                </div>
                                <div className="text-right">
                                    <span className="font-serif text-2xl font-bold text-[#1f1e1d] block leading-none">
                                        {formatMoney(
                                            accounting.currencySymbol,
                                            accounting.grandTotal
                                        )}
                                    </span>
                                    <span className="font-mono text-[9px] uppercase tracking-wider text-[#8e763b] mt-1 block">
                                        {accounting.currencyCode}{' '}
                                        {accounting.folioStatus ||
                                            (accounting.isSettled ? 'SETTLED' : 'OPEN')}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Deposit & Balance Due Summary */}
                        <div className="p-3 bg-[#fcf9f4] border border-[#e8e4dc] space-y-1.5 text-[11px] font-sans">
                            <div className="flex items-center justify-between text-[#5f5c56]">
                                <span>Deposit Paid</span>
                                <span className="font-mono font-medium text-[#1f1e1d]">
                                    {formatMoney(accounting.currencySymbol, depositPaid)}
                                </span>
                            </div>
                            <div className="flex items-center justify-between text-[#5f5c56]">
                                <span>Balance Due at Check-In / Departure</span>
                                <span className="font-mono font-semibold text-[#1f1e1d]">
                                    {formatMoney(accounting.currencySymbol, balanceDue)}
                                </span>
                            </div>
                        </div>

                        {/* Payment Method & Gateway Reference */}
                        {(accounting.paymentMethodType ||
                            accounting.gatewayReferenceId) && (
                            <div className="p-3 bg-[#f6f3ee] border border-[#e8e4dc] space-y-1 text-[10px] font-mono text-[#636059]">
                                {accounting.paymentMethodType && (
                                    <div className="flex items-center justify-between">
                                        <span className="uppercase tracking-wider text-[#8c867c]">
                                            Method
                                        </span>
                                        <span className="text-[#1f1e1d]">
                                            {accounting.paymentMethodType.replace(/_/g, ' ')}
                                        </span>
                                    </div>
                                )}
                                {accounting.gatewayReferenceId && (
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="uppercase tracking-wider text-[#8c867c] shrink-0">
                                            Gateway Ref
                                        </span>
                                        <span className="text-[#1f1e1d] truncate">
                                            {accounting.gatewayReferenceId}
                                        </span>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Folio Transaction Ledger */}
                        {payments.length > 0 && (
                            <div className="pt-2 space-y-2">
                                <span className="block text-[9px] font-sans font-semibold uppercase tracking-[0.2em] text-[#8e8a82]">
                                    FOLIO LEDGER ENTRIES
                                </span>
                                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                                    {payments.map(function (entry) {
                                        return (
                                            <div
                                                key={entry.id}
                                                className="p-2.5 bg-white border border-[#e8e4dc] text-[10px] font-sans space-y-0.5"
                                            >
                                                <div className="flex items-center justify-between">
                                                    <span className="font-mono uppercase tracking-wider text-[#1f1e1d]">
                                                        {entry.status} •{' '}
                                                        {entry.type.replace(/_/g, ' ')}
                                                    </span>
                                                    <span className="font-mono font-semibold text-[#8e763b]">
                                                        {formatMoney(
                                                            accounting.currencySymbol,
                                                            entry.amount
                                                        )}
                                                    </span>
                                                </div>
                                                {entry.note && (
                                                    <p className="text-[#78756d] font-light leading-snug">
                                                        {entry.note}
                                                    </p>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Settlement Badges Strip */}
                    <div className="pt-4 border-t border-[#eeeae2] flex items-center justify-between">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#e9f5ee] border border-[#badfca] text-[#24633b] font-sans text-[10px] font-semibold uppercase tracking-wider">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#24633b]" />
                            <span>
                                {accounting.isSettled
                                    ? 'PAID IN FULL'
                                    : 'AUTHORIZATION SEALED'}
                            </span>
                        </div>

                        <button
                            type="button"
                            onClick={handleViewInvoice}
                            className="font-mono text-[10px] text-[#78756d] hover:text-[#1f1e1d] uppercase tracking-wider underline cursor-pointer transition-colors"
                        >
                            {accounting.vatInvoiceNumber}
                        </button>
                    </div>
                </div>

                {data.inscribedActivities && data.inscribedActivities.length > 0 && (
                    <div className="lg:col-span-12 p-5 bg-[#fcf9f4] border border-[#ded9ce] space-y-3">
                        <span className="text-[9px] font-mono uppercase tracking-[0.2em] text-[#8e763b] font-semibold block">
                            INSCRIBED EXPERIENCES &amp; DINING
                        </span>

                        <div className="divide-y divide-[#eeeae2]">
                            {data.inscribedActivities.map(function (item) {
                                const isDining =
                                    item.itemType === 'DINING_RESERVATION' ||
                                    item.itemType === 'DINING';

                                return (
                                    <div
                                        key={item.id}
                                        className="py-2.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                                    >
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="font-serif font-medium text-[#1f1e1d]">
                                                    {item.title}
                                                </span>
                                                <span className="px-1.5 py-0.5 bg-white border border-[#ded9ce] text-[9px] font-mono uppercase tracking-wider text-[#8e763b]">
                                                    {isDining ? 'Dining' : 'Experience'}
                                                </span>
                                            </div>
                                            <span className="text-[11px] text-[#78756d] font-sans font-light block mt-0.5">
                                                {item.scheduledDateDisplay
                                                    ? `${item.scheduledDateDisplay} • `
                                                    : ''}
                                                {item.totalPrice > 0
                                                    ? `${item.currency} ${item.totalPrice.toLocaleString()}`
                                                    : isDining
                                                      ? 'À la carte'
                                                      : 'Complimentary Privilege'}
                                            </span>
                                        </div>

                                        {data.canCancelActivities &&
                                            item.canCancel &&
                                            data.bookingReference && (
                                                <CancelBookingButton
                                                    bookingReference={data.bookingReference}
                                                    title={item.title}
                                                    subtitle={
                                                        item.scheduledDateDisplay
                                                            ? `${stay.suiteTitle} • ${item.scheduledDateDisplay}`
                                                            : stay.suiteTitle
                                                    }
                                                    bookingType={
                                                        isDining
                                                            ? 'DINING_RESERVATION'
                                                            : 'EXPERIENCE'
                                                    }
                                                    lineItemId={item.id}
                                                    label={
                                                        isDining
                                                            ? 'Cancel Reservation'
                                                            : 'Cancel Activity'
                                                    }
                                                />
                                            )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
                
            </div>
        </article>
    );
}

export default SovereignVoucherCard;