'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/config/prisma';
import { getAuthenticatedUser } from '@/lib/hotel/actions/auth';

export interface CancelBookingActionResult {
    success: boolean;
    message: string;
}

const ACCOMMODATION_CUTOFF_HOURS = 48;
const ACTIVITY_CUTOFF_HOURS = 24;

function getHoursUntil(targetDate: Date): number {
    return (targetDate.getTime() - Date.now()) / (1000 * 60 * 60);
}

function calculateTierDiscountPercent(tier?: string | null): number {
    if (!tier) return 0;
    switch (tier) {
        case 'IMPERIAL_HONORARY':
            return 20;
        case 'SOVEREIGN_KEY':
            return 15;
        case 'EXPLORER':
            return 10;
        default:
            return 0;
    }
}

/**
 * Cancels an entire Booking (Accommodation stay OR Standalone Experience/Dining).
 */
export async function cancelBookingAction(
    bookingReference: string
): Promise<CancelBookingActionResult> {
    try {
        const user = await getAuthenticatedUser();
        if (!user) {
            return {
                success: false,
                message: 'Authentication required to cancel a reservation.',
            };
        }

        const booking = await prisma.booking.findUnique({
            where: { bookingReference },
            include: {
                folio: true,
                lineItems: true,
            },
        });

        if (!booking) {
            return {
                success: false,
                message: 'Reservation folio not found.',
            };
        }

        const isStaffOrAdmin = user.role === 'STAFF' || user.role === 'SUPER_ADMIN';
        if (!isStaffOrAdmin && booking.userId !== user.id) {
            return {
                success: false,
                message: 'You are not authorized to cancel this reservation.',
            };
        }

        if (booking.status === 'CANCELLED') {
            return {
                success: false,
                message: 'This reservation has already been cancelled.',
            };
        }

        if (booking.status === 'CHECKED_IN' || booking.status === 'CHECKED_OUT') {
            return {
                success: false,
                message:
                    'Active or completed stays cannot be cancelled online. Please contact the Sanctuary Concierge Desk.',
            };
        }

        // Enforce strict cutoff window for guests (no tier courtesy)
        if (!isStaffOrAdmin) {
            const isAccommodation = booking.bookingType === 'ACCOMMODATION';
            const cutoffHours = isAccommodation
                ? ACCOMMODATION_CUTOFF_HOURS
                : ACTIVITY_CUTOFF_HOURS;

            const referenceDate =
                !isAccommodation && booking.lineItems[0]?.scheduledDate
                    ? booking.lineItems[0].scheduledDate
                    : booking.checkInDate;

            if (getHoursUntil(referenceDate) < cutoffHours) {
                return {
                    success: false,
                    message: isAccommodation
                        ? 'Self-service cancellation is closed within 48 hours of arrival. Please contact the Sanctuary Concierge Desk.'
                        : 'Self-service cancellation is closed within 24 hours of your scheduled time. Please contact the Sanctuary Concierge Desk.',
                };
            }
        }

        await prisma.$transaction(async function (tx) {
            await tx.booking.update({
                where: { id: booking.id },
                data: { status: 'CANCELLED' },
            });

            if (booking.folio) {
                const existingPayments = Array.isArray(booking.folio.payments)
                    ? booking.folio.payments
                    : [];

                const hasDeposit = booking.depositPaid > 0;
                const cancellationEntry = {
                    type: hasDeposit ? 'REFUND_INITIATED' : 'RESERVATION_CANCELLED',
                    amount: hasDeposit ? booking.depositPaid : 0,
                    currency: booking.currency,
                    note: `Cancelled by ${isStaffOrAdmin ? 'Sanctuary Operations' : 'Patron'} on ${new Date().toISOString()}`,
                    timestamp: new Date().toISOString(),
                };

                await tx.paymentFolio.update({
                    where: { id: booking.folio.id },
                    data: {
                        status: hasDeposit ? 'REFUNDED' : 'OPEN',
                        payments: [...existingPayments, cancellationEntry],
                    },
                });
            }
        });

        revalidatePath('/profile');
        revalidatePath('/confirmation');
        revalidatePath('/experiences/confirmation');
        revalidatePath('/dashboard');

        return {
            success: true,
            message: `Reservation ${bookingReference} has been cancelled.`,
        };
    } catch (error) {
        console.error('cancelBookingAction error:', error);
        return {
            success: false,
            message: 'Unable to process cancellation. Please contact the Sanctuary Concierge Desk.',
        };
    }
}

/**
 * Cancels a single inscribed Experience or Dining BookingLineItem from a parent stay folio.
 */
export async function cancelLineItemAction(
    bookingReference: string,
    lineItemId: string
): Promise<CancelBookingActionResult> {
    try {
        const user = await getAuthenticatedUser();
        if (!user) {
            return {
                success: false,
                message: 'Authentication required to cancel an inscribed activity.',
            };
        }

        const booking = await prisma.booking.findUnique({
            where: { bookingReference },
            include: {
                user: { select: { sovereignTier: true } },
                accommodationCategory: true,
                folio: true,
                lineItems: true,
            },
        });

        if (!booking) {
            return {
                success: false,
                message: 'Master stay folio not found.',
            };
        }

        const isStaffOrAdmin = user.role === 'STAFF' || user.role === 'SUPER_ADMIN';
        if (!isStaffOrAdmin && booking.userId !== user.id) {
            return {
                success: false,
                message: 'You are not authorized to modify this folio.',
            };
        }

        if (booking.status === 'CANCELLED' || booking.status === 'CHECKED_OUT') {
            return {
                success: false,
                message: 'This folio can no longer be modified.',
            };
        }

        const targetItem = booking.lineItems.find(function (item) {
            return item.id === lineItemId;
        });

        if (!targetItem) {
            return {
                success: false,
                message: 'Inscribed activity not found on this folio.',
            };
        }

        if (!isStaffOrAdmin && targetItem.scheduledDate) {
            if (getHoursUntil(targetItem.scheduledDate) < ACTIVITY_CUTOFF_HOURS) {
                return {
                    success: false,
                    message:
                        'Self-service cancellation is closed within 24 hours of the scheduled time. Please contact the Sanctuary Concierge Desk.',
                };
            }
        }

        const discountPercent = calculateTierDiscountPercent(
            booking.user?.sovereignTier ?? user.sovereignTier
        );

        await prisma.$transaction(async function (tx) {
            await tx.bookingLineItem.delete({
                where: { id: targetItem.id },
            });

            const itemTotal =
                targetItem.totalPrice ?? targetItem.unitPrice * targetItem.quantity;
            const remainingExperiencesTotal = Math.max(
                0,
                booking.experiencesTotal - itemTotal
            );

            const vatRatePercent = booking.accommodationCategory?.vatRate ?? 10;
            const cleaningFee = booking.accommodationCategory?.cleaningFee ?? 0;
            const roomSubtotal = booking.roomNightlyTotal;
            const cityTax = booking.cityTaxTotal;

            const newDiscount =
                ((roomSubtotal + remainingExperiencesTotal) *
                    discountPercent) /
                100;

            const taxableBase = Math.max(
                0,
                roomSubtotal + remainingExperiencesTotal + cleaningFee - newDiscount
            );
            const newTaxes = Math.round((taxableBase * vatRatePercent) / 100);
            const newGrandTotal = Math.max(
                0,
                taxableBase + newTaxes + cityTax
            );
            const newBalanceDue = Math.max(0, newGrandTotal - booking.depositPaid);

            await tx.booking.update({
                where: { id: booking.id },
                data: {
                    experiencesTotal: remainingExperiencesTotal,
                    sovereignDiscountTotal: newDiscount,
                    taxesAndServiceTotal: newTaxes,
                    grandTotal: newGrandTotal,
                    balanceDueAtCheckIn: newBalanceDue,
                },
            });

            if (booking.folio && Array.isArray(booking.folio.payments)) {
                let removed = false;
                const existingPayments = booking.folio.payments as Array<
                    Record<string, unknown>
                >;

                const filteredPayments = existingPayments.filter(function (entry) {
                    if (removed) return true;

                    const isPendingInscription =
                        entry.status === 'INSCRIBED_PENDING_SETTLEMENT';
                    if (!isPendingInscription) return true;

                    const matchesLineItemId = entry.lineItemId === targetItem.id;
                    const matchesNoteOrDesc =
                        (typeof entry.note === 'string' &&
                            entry.note.includes(targetItem.title)) ||
                        (typeof entry.description === 'string' &&
                            entry.description.includes(targetItem.title));
                    const matchesAmount =
                        typeof entry.amount === 'number' &&
                        Math.abs(entry.amount - itemTotal) < 0.01;

                    if (matchesLineItemId || matchesNoteOrDesc || matchesAmount) {
                        removed = true;
                        return false;
                    }

                    return true;
                });

                const updatedPayments = filteredPayments.map(function (entry) {
                    if (
                        entry.status === 'AUTHORIZED' &&
                        booking.folio?.status !== 'SETTLED'
                    ) {
                        return {
                            ...entry,
                            amount: newGrandTotal,
                        };
                    }
                    return entry;
                });

                await tx.paymentFolio.update({
                    where: { id: booking.folio.id },
                    data: {
                        payments: updatedPayments as unknown as object[],
                    },
                });
            }
        });

        revalidatePath('/profile');
        revalidatePath('/confirmation');
        revalidatePath('/experiences/confirmation');
        revalidatePath('/dashboard');

        return {
            success: true,
            message: 'Inscribed activity removed from your stay folio.',
        };
    } catch (error) {
        console.error('cancelLineItemAction error:', error);
        return {
            success: false,
            message:
                'Unable to remove inscribed activity. Please contact the Sanctuary Concierge Desk.',
        };
    }
}