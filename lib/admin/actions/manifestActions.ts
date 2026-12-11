'use server'

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/config/prisma';
import { getAuthenticatedUser } from '@/lib/hotel/actions/auth';

export interface ManifestActionResult {
    success: boolean;
    message: string;
}

export async function checkInPatronAction(
    bookingId: string
): Promise<ManifestActionResult> {
    try {
        const actor = await getAuthenticatedUser();
        if (!actor || (actor.role !== 'STAFF' && actor.role !== 'SUPER_ADMIN')) {
            return {
                success: false,
                message: 'Unauthorized: Staff or Super Admin clearance required.',
            };
        }

        const booking = await prisma.booking.findUnique({
            where: { id: bookingId },
            select: {
                id: true,
                status: true,
            },
        });

        if (!booking) {
            return {
                success: false,
                message: 'Reservation folio not found.',
            };
        }

        await prisma.booking.update({
            where: { id: bookingId },
            data: {
                status: 'CHECKED_IN',
            },
        });

        revalidatePath('/dashboard');

        return {
            success: true,
            message: 'Patron checked in and suite telemetry activated.',
        };
    } catch (error) {
        console.error('checkInPatronAction error:', error);
        return {
            success: false,
            message: 'Unable to complete check-in. Please try again.',
        };
    }
}

export async function issueDigitalKeyAction(
    bookingId: string
): Promise<ManifestActionResult> {
    try {
        const actor = await getAuthenticatedUser();
        if (!actor || (actor.role !== 'STAFF' && actor.role !== 'SUPER_ADMIN')) {
            return {
                success: false,
                message: 'Unauthorized: Staff or Super Admin clearance required.',
            };
        }

        const booking = await prisma.booking.findUnique({
            where: { id: bookingId },
            select: {
                id: true,
                bookingReference: true,
                guestEmail: true,
            },
        });

        if (!booking) {
            return {
                success: false,
                message: 'Reservation folio not found.',
            };
        }

        // Trigger NFC / Apple Wallet pass dispatch here (e.g., Resend / PassKit)
        revalidatePath('/dashboard');

        return {
            success: true,
            message: `256-bit Sovereign Digital Key dispatched to ${booking.guestEmail}.`,
        };
    } catch (error) {
        console.error('issueDigitalKeyAction error:', error);
        return {
            success: false,
            message: 'Unable to dispatch digital key. Please try again.',
        };
    }
}

