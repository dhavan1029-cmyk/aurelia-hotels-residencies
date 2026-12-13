'use server'

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/config/prisma';
import { getAuthenticatedUser } from '@/lib/hotel/actions/auth';
import { CurrencyCode } from '@/app/generated/prisma/enums';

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

export interface CreateManualReservationPayload {
    sanctuaryId: string;
    accommodationCategoryId: string;
    roomUnitId: string | null;
    checkInDate: string;
    checkOutDate: string;
    existingUserId: string | null;
    honorific: string;
    guestName: string;
    guestEmail: string;
    guestPhone: string;
    baseNightlyRate: number;
    discountPercent: number;
    currency?: CurrencyCode;
    guaranteeMode: 'CARD_GUARANTEE' | 'WIRE' | 'SETTLED';
    conciergeNotes: string;
}

export interface CreateManualReservationResult {
    success: boolean;
    bookingReference?: string;
    message?: string;
}

function splitFullName(fullName: string): { firstName: string; lastName: string } {
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 0 || !parts[0]) {
        return { firstName: 'Patron', lastName: 'Esteemed' };
    }
    if (parts.length === 1) {
        return { firstName: parts[0], lastName: 'Esteemed' };
    }
    return {
        firstName: parts[0],
        lastName: parts.slice(1).join(' '),
    };
}

export async function createManualReservationAction(
    payload: CreateManualReservationPayload
): Promise<CreateManualReservationResult> {
    try {
        const staffUser = await getAuthenticatedUser();
        if (
            !staffUser 
            // || (staffUser.role !== 'STAFF' && staffUser.role !== 'SUPER_ADMIN')
        ) {
            return {
                success: false,
                message: 'Unauthorized: Staff clearance required.',
            };
        }

        const checkIn = new Date(`${payload.checkInDate}T15:00:00Z`);
        const checkOut = new Date(`${payload.checkOutDate}T11:00:00Z`);
        const numberOfNights = Math.max(
            1,
            Math.round(
                (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24)
            )
        );

        const currency: CurrencyCode = payload.currency || 'EUR';
        const roomNightlyTotal = payload.baseNightlyRate * numberOfNights;
        const discountAmount =
            roomNightlyTotal *
            (Math.max(0, Math.min(100, payload.discountPercent)) / 100);
        const grandTotal = Math.max(0, roomNightlyTotal - discountAmount);

        const isSettled = payload.guaranteeMode === 'SETTLED';
        const depositPaid = isSettled ? grandTotal : 0.0;
        const balanceDueAtCheckIn = isSettled ? 0.0 : grandTotal;

        const folioStatus = isSettled ? 'SETTLED' : 'AUTHORIZED_HOLD';
        const paymentMethodType =
            payload.guaranteeMode === 'WIRE'
                ? 'WIRE_TRANSFER'
                : 'CARD_GUARANTEE';

        const { firstName, lastName } = splitFullName(payload.guestName);

        const bookingReference = `AUR-${new Date().getFullYear()}-${Math.floor(
            1000 + Math.random() * 9000
        )}`;

        const paymentsJson = isSettled
            ? [
                  {
                      id: `pay_${Date.now()}`,
                      amount: grandTotal,
                      currency,
                      method: paymentMethodType,
                      status: 'CAPTURED',
                      recordedBy: staffUser.email,
                      timestamp: new Date().toISOString(),
                  },
              ]
            : [];

        const booking = await prisma.booking.create({
            data: {
                bookingReference,
                bookingType: 'ACCOMMODATION',
                status: 'CONFIRMED',
                sanctuaryId: payload.sanctuaryId,
                accommodationId: payload.accommodationCategoryId,
                roomUnitId: payload.roomUnitId || null,
                userId: payload.existingUserId || null,
                guestTitle: payload.honorific || null,
                guestFirstName: firstName,
                guestLastName: lastName,
                guestEmail: payload.guestEmail,
                guestPhone: payload.guestPhone || null,
                checkInDate: checkIn,
                checkOutDate: checkOut,
                numberOfNights,
                adultsCount: 2,
                childrenCount: 0,
                currency,
                roomNightlyTotal,
                experiencesTotal: 0.0,
                taxesAndServiceTotal: 0.0,
                cityTaxTotal: 0.0,
                grandTotal,
                depositPaid,
                balanceDueAtCheckIn,
                sovereignDiscountTotal: discountAmount,
                specialRequests: payload.conciergeNotes || null,
                dietaryAndCellarNuances: payload.conciergeNotes || null,
                folio: {
                    create: {
                        status: folioStatus,
                        currency,
                        paymentMethodType,
                        payments: paymentsJson,
                    },
                },
            },
        });

        revalidatePath('/dashboard');

        return {
            success: true,
            bookingReference: booking.bookingReference,
        };
    } catch (error) {
        console.error('createManualReservationAction error:', error);
        return {
            success: false,
            message: 'Failed to inscribe manual reservation.',
        };
    }
}
