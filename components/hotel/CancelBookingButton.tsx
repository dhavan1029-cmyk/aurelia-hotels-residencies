'use client';

import React, { useState } from 'react';
import { CancelReservationModal } from '@/components/hotel/CancelReservationModal';

export interface CancelBookingButtonProps {
    bookingReference: string;
    title: string;
    subtitle?: string;
    bookingType: 'ACCOMMODATION' | 'EXPERIENCE' | 'DINING_RESERVATION';
    lineItemId?: string;
    label?: string;
    className?: string;
}

export function CancelBookingButton({
    bookingReference,
    title,
    subtitle,
    bookingType,
    lineItemId,
    label = 'Cancel Reservation',
    className = '',
}: CancelBookingButtonProps) {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <>
            <button
                type="button"
                onClick={function () {
                    setIsOpen(true);
                }}
                className={`px-4 py-2.5 bg-white border border-[#ded9ce] hover:border-[#9e3f3f] text-[10px] font-mono uppercase tracking-[0.18em] text-[#9e3f3f] transition-colors ${className}`}
            >
                {label}
            </button>

            <CancelReservationModal
                isOpen={isOpen}
                onClose={function () {
                    setIsOpen(false);
                }}
                bookingReference={bookingReference}
                title={title}
                subtitle={subtitle}
                bookingType={bookingType}
                lineItemId={lineItemId}
            />
        </>
    );
}

export default CancelBookingButton;