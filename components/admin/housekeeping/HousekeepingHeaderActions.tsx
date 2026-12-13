'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

export interface HousekeepingHeaderActionsProps {
    sanctuaryName: string;
}

export function HousekeepingHeaderActions({
    sanctuaryName,
}: HousekeepingHeaderActionsProps) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [broadcastSent, setBroadcastSent] = useState(false);

    function handleBroadcastRefresh() {
        startTransition(() => {
            router.refresh();
            setBroadcastSent(true);
            setTimeout(() => {
                setBroadcastSent(false);
            }, 2500);
        });
    }

    function handlePrintSheets() {
        window.print();
    }

    return (
        <div className="flex flex-wrap items-center lg:justify-end gap-3 print:hidden">
            <button
                type="button"
                onClick={handleBroadcastRefresh}
                disabled={isPending}
                className="px-4 py-2.5 border border-[#ded9ce] bg-white text-[10.5px] font-mono uppercase tracking-[0.14em] text-[#1f1e1d] hover:border-[#1f1e1d] transition-colors disabled:opacity-60"
            >
                {broadcastSent
                    ? `✦ ${sanctuaryName} Synced`
                    : isPending
                      ? 'Syncing...'
                      : 'Broadcast Refresh Alert'}
            </button>

            <button
                type="button"
                onClick={handlePrintSheets}
                className="px-4 py-2.5 bg-[#1f1e1d] text-[#fcf9f4] text-[10.5px] font-mono uppercase tracking-[0.14em] hover:bg-[#33312f] transition-colors"
            >
                Print Assignment Sheets
            </button>
        </div>
    );
}

export default HousekeepingHeaderActions;