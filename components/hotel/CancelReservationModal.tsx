'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
    cancelBookingAction,
    cancelLineItemAction,
} from '@/lib/hotel/actions/cancelBooking';

export interface CancelReservationModalProps {
    isOpen: boolean;
    onClose: () => void;
    bookingReference: string;
    title: string;
    subtitle?: string;
    bookingType: 'ACCOMMODATION' | 'EXPERIENCE' | 'DINING_RESERVATION';
    lineItemId?: string;
    onCancelled?: () => void;
}

export function CancelReservationModal({
    isOpen,
    onClose,
    bookingReference,
    title,
    subtitle,
    bookingType,
    lineItemId,
    onCancelled,
}: CancelReservationModalProps) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    if (!isOpen) return null;

    const policyText =
        bookingType === 'ACCOMMODATION'
            ? 'Suite reservations may be cancelled up to 48 hours prior to arrival. Any authorized deposit will be released.'
            : 'Curated experiences and gastronomic tables may be cancelled up to 24 hours prior to the scheduled time.';

    function handleConfirm() {
        setErrorMessage(null);

        startTransition(async function () {
            const result = lineItemId
                ? await cancelLineItemAction(bookingReference, lineItemId)
                : await cancelBookingAction(bookingReference);

            if (!result.success) {
                setErrorMessage(result.message);
                return;
            }

            if (onCancelled) {
                onCancelled();
            }
            onClose();
            router.refresh();
        });
    }

    return (
        <div
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-modal-title"
        >
            <div className="bg-[#fcf9f4] border border-[#ded9ce] p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-5 text-[#1f1e1d]">
                <div className="border-b border-[#eeeae2] pb-3.5">
                    <span className="text-[9px] font-mono uppercase tracking-[0.22em] text-[#9e3f3f] font-semibold block">
                        RESERVATION CANCELLATION • FOLIO #{bookingReference}
                    </span>
                    <h3
                        id="cancel-modal-title"
                        className="font-serif text-xl font-normal text-[#1f1e1d] mt-1"
                    >
                        {title}
                    </h3>
                    {subtitle && (
                        <p className="text-xs text-[#78756d] font-sans font-light mt-0.5">
                            {subtitle}
                        </p>
                    )}
                </div>

                <p className="text-xs text-[#59564f] font-sans leading-relaxed">
                    {policyText}
                </p>

                {errorMessage && (
                    <div className="p-3 bg-[#fdf3f2] border border-[#e5b8b4] text-[#9e3f3f] text-xs font-sans">
                        {errorMessage}
                    </div>
                )}

                <div className="pt-2 flex items-center justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isPending}
                        className="px-4 py-2.5 bg-white border border-[#ded9ce] text-xs font-sans text-[#6d6961] hover:text-[#1f1e1d] transition-colors disabled:opacity-50"
                    >
                        Keep Reservation
                    </button>

                    <button
                        type="button"
                        onClick={handleConfirm}
                        disabled={isPending}
                        className="px-5 py-2.5 bg-[#9e3f3f] hover:bg-[#7d3030] text-white text-[10px] font-sans font-semibold uppercase tracking-[0.18em] transition-colors disabled:opacity-50"
                    >
                        {isPending ? 'Processing...' : 'Confirm Cancellation'}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default CancelReservationModal;