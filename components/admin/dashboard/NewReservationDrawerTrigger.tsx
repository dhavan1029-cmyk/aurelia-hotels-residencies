'use client';

import React, { useState } from 'react';
import {
    NewManualReservationDrawer,
    type ManualReservationSanctuaryOption,
    type ManualReservationPatronOption,
} from './NewManualReservationDrawer';

export interface NewReservationDrawerTriggerProps {
    sanctuaries: ManualReservationSanctuaryOption[];
    patrons?: ManualReservationPatronOption[];
    defaultSanctuaryId?: string;
}

export function NewReservationDrawerTrigger({
    sanctuaries,
    patrons = [],
    defaultSanctuaryId,
}: NewReservationDrawerTriggerProps) {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <>
            <button
                type="button"
                onClick={() => setIsOpen(true)}
                className="px-5 py-2.5 bg-[#1f1e1d] text-[#fcf9f4] text-[10.5px] font-mono uppercase tracking-[0.16em] hover:bg-[#33312e] transition-colors cursor-pointer"
            >
                + New Manual Reservation
            </button>

            <NewManualReservationDrawer
                isOpen={isOpen}
                onClose={() => setIsOpen(false)}
                sanctuaries={sanctuaries}
                patrons={patrons}
                defaultSanctuaryId={defaultSanctuaryId}
            />
        </>
    );
}

export default NewReservationDrawerTrigger;
