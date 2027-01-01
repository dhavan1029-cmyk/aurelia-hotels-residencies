'use client';

import React, { useState } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import {
    ManifestTable,
    ManifestBookingRow,
} from '@/components/admin/dashboard/ManifestTable';
import {
    GuestFolioDrawer,
    GuestFolioDrawerData,
} from '@/components/admin/dashboard/GuestFolioDrawer';
import {
    checkInPatronAction,
    issueDigitalKeyAction,
    cancelBookingAdminAction,
    checkOutPatronAction,
} from '@/lib/admin/actions/manifestActions';

export interface ManifestInteractiveCoordinatorProps {
    rows: ManifestBookingRow[];
    drawerDataById: Record<string, GuestFolioDrawerData>;
    totalCount: number;
    currentPage: number;
    totalPages: number;
    initialSelectedId?: string | null;
}

export function ManifestInteractiveCoordinator({
    rows,
    drawerDataById,
    totalCount,
    currentPage,
    totalPages,
    initialSelectedId = null,
}: ManifestInteractiveCoordinatorProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const [selectedBookingId, setSelectedBookingId] = useState<string | null>(
        initialSelectedId
    );

    const activeBooking = selectedBookingId
        ? drawerDataById[selectedBookingId] || null
        : null;

    function handlePageChange(nextPage: number) {
        const params = new URLSearchParams((searchParams || '').toString());
        params.set('page', String(nextPage));
        router.push(`${pathname}?${params.toString()}`);
    }

    async function handleCheckInPatron(bookingId: string) {
        const res = await checkInPatronAction(bookingId);
        if (res.success) {
            router.refresh();
        }
        return res;
    }

    async function handleIssueDigitalKey(bookingId: string) {
        const res = await issueDigitalKeyAction(bookingId);
        return res;
    }

    async function handleCancelBooking(bookingId: string, reason?: string) {
        const res = await cancelBookingAdminAction(bookingId, reason);
        if (res.success) {
            router.refresh();
        }
        return res;
    }

    return (
        <div>
            {/* Left: Manifest Table */}
            <div>
                <ManifestTable
                    rows={rows}
                    selectedBookingId={selectedBookingId}
                    onSelectBooking={(id) => setSelectedBookingId(id)}
                    totalCount={totalCount}
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={handlePageChange}
                />
            </div>

            {/* Right: Guest Folio & Arrival Coordination Drawer */}
            {activeBooking && (
                <div className="mt-6 sm:mt-8 lg:mt-12">
                    <GuestFolioDrawer
                        booking={activeBooking}
                        onClose={() => setSelectedBookingId(null)}
                        onCheckInPatron={handleCheckInPatron}
                        onCheckOutPatron={checkOutPatronAction}
                        onIssueDigitalKey={handleIssueDigitalKey}
                        onCancelBooking={handleCancelBooking}
                    />
                </div>
            )}
        </div>
    );
}

export default ManifestInteractiveCoordinator;

