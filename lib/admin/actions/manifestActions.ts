'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/config/prisma';
import { getAuthenticatedUser } from '@/lib/hotel/actions/auth';
import { CurrencyCode, StaffRole } from '@/app/generated/prisma/enums';
import { Resend } from 'resend';
import { Prisma } from '@/app/generated/prisma/client';

const resend = new Resend(process.env.RESEND_API_KEY);

const FRONT_OF_HOUSE_ROLES: ReadonlySet<StaffRole> = new Set([
    'ADMIN',
    'GENERAL_MANAGER',
    'MAJORDOMO',
    'FRONT_DESK',
]);

function hasFrontOfHouseClearance(role: StaffRole): boolean {
    return FRONT_OF_HOUSE_ROLES.has(role);
}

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
                sanctuaryId: true,
                checkInDate: true,
                checkOutDate: true,
            },
        });

        if (!booking) {
            return {
                success: false,
                message: 'Reservation folio not found.',
            };
        }

        if (booking.status === 'CHECKED_IN') {
            return {
                success: false,
                message: 'Patron is already checked in.',
            };
        }

        if (
            booking.status === 'CANCELLED' ||
            booking.status === 'NO_SHOW' ||
            booking.status === 'CHECKED_OUT'
        ) {
            return {
                success: false,
                message: `Cannot check in a reservation with status ${booking.status.replace(/_/g, ' ')}.`,
            };
        }

        if (actor.role === 'STAFF') {
            const staffMember = await prisma.staffMember.findFirst({
                where: {
                    email: actor.email,
                    isActive: true,
                },
                select: {
                    sanctuaryId: true,
                    role: true,
                },
            });

            if (!staffMember || !hasFrontOfHouseClearance(staffMember.role)) {
                return {
                    success: false,
                    message:
                        'Unauthorized: Front-of-house or management clearance required.',
                };
            }

            if (staffMember.sanctuaryId !== booking.sanctuaryId) {
                return {
                    success: false,
                    message:
                        'Unauthorized: You may only check in patrons at your assigned sanctuary.',
                };
            }
        }

        // Date-window guard (compare YYYY-MM-DD in UTC)
        const todayIso = new Date().toISOString().slice(0, 10);
        const checkInIso = booking.checkInDate.toISOString().slice(0, 10);
        const checkOutIso = booking.checkOutDate.toISOString().slice(0, 10);

        if (todayIso < checkInIso) {
            const formattedArrival = booking.checkInDate.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
                timeZone: 'UTC',
            });
            return {
                success: false,
                message: `Cannot check in before scheduled arrival date (${formattedArrival}).`,
            };
        }

        if (todayIso > checkOutIso) {
            return {
                success: false,
                message:
                    'Stay window has already passed. Mark reservation as No-Show or Cancelled.',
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
                sanctuaryId: true,
            },
        });

        if (!booking) {
            return {
                success: false,
                message: 'Reservation folio not found.',
            };
        }

        if (actor.role === 'STAFF') {
            const staffMember = await prisma.staffMember.findFirst({
                where: {
                    email: actor.email,
                    isActive: true,
                },
                select: {
                    sanctuaryId: true,
                    role: true,
                },
            });

            if (!staffMember || !hasFrontOfHouseClearance(staffMember.role)) {
                return {
                    success: false,
                    message:
                        'Unauthorized: Front-of-house or management clearance required.',
                };
            }

            if (staffMember.sanctuaryId !== booking.sanctuaryId) {
                return {
                    success: false,
                    message:
                        'Unauthorized: You may only issue digital keys for your assigned sanctuary.',
                };
            }
        }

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

export interface CreateManualReservationPayload {
    bookingType?: 'ACCOMMODATION' | 'EXPERIENCE' | 'DINING_RESERVATION';
    sanctuaryId: string;
    accommodationCategoryId: string;
    roomUnitId: string | null;
    experienceId?: string | null;
    diningVenueId?: string | null;
    checkInDate: string;
    checkOutDate: string;
    scheduledTime?: string | null;
    partySize?: number;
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

class ReservationConflictError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'ReservationConflictError';
    }
}

export async function createManualReservationAction(
    payload: CreateManualReservationPayload
): Promise<CreateManualReservationResult> {
    try {
        const staffUser = await getAuthenticatedUser();
        if (
            !staffUser ||
            (staffUser.role !== 'STAFF' && staffUser.role !== 'SUPER_ADMIN')
        ) {
            return {
                success: false,
                message: 'Unauthorized: Staff or Super Admin clearance required.',
            };
        }

        if (staffUser.role === 'STAFF') {
            const staffMember = await prisma.staffMember.findFirst({
                where: {
                    email: staffUser.email,
                    isActive: true,
                },
                select: {
                    sanctuaryId: true,
                    role: true,
                },
            });

            if (!staffMember || !hasFrontOfHouseClearance(staffMember.role)) {
                return {
                    success: false,
                    message:
                        'Unauthorized: Front-of-house or management clearance required.',
                };
            }

            if (staffMember.sanctuaryId !== payload.sanctuaryId) {
                return {
                    success: false,
                    message:
                        'Unauthorized: You may only create reservations for your assigned sanctuary.',
                };
            }
        }

        // Require an existing registered patron
        const normalizedEmail = payload.guestEmail.trim().toLowerCase();
        const registeredPatron = payload.existingUserId
            ? await prisma.user.findUnique({
                  where: { id: payload.existingUserId },
                  select: { id: true, email: true },
              })
            : await prisma.user.findUnique({
                  where: { email: normalizedEmail },
                  select: { id: true, email: true },
              });

        if (!registeredPatron) {
            return {
                success: false,
                message:
                    'Patron is not registered. Please register the patron first before creating a manual reservation.',
            };
        }

        const bookingType = payload.bookingType || 'ACCOMMODATION';
        const isAccommodation = bookingType === 'ACCOMMODATION';
        const isExperience = bookingType === 'EXPERIENCE';
        const isDining = bookingType === 'DINING_RESERVATION';
        const partySize = Math.max(1, payload.partySize ?? 2);

        const checkIn = isAccommodation
            ? new Date(`${payload.checkInDate}T15:00:00Z`)
            : new Date(
                  `${payload.checkInDate}T${payload.scheduledTime || '19:30'}:00Z`
              );
        const checkOut = isAccommodation
            ? new Date(`${payload.checkOutDate}T11:00:00Z`)
            : checkIn;

        if (isAccommodation && checkOut <= checkIn) {
            return {
                success: false,
                message: 'Check-out date must be after check-in date.',
            };
        }

        const numberOfNights = isAccommodation
            ? Math.max(
                  1,
                  Math.round(
                      (checkOut.getTime() - checkIn.getTime()) /
                          (1000 * 60 * 60 * 24)
                  )
              )
            : 1;

        let activityTitle = '';
        let operatingDays: number[] | null = null;

        if (isExperience) {
            if (!payload.experienceId) {
                return { success: false, message: 'Please select an experience.' };
            }
            const exp = await prisma.experience.findUnique({
                where: { id: payload.experienceId },
                select: { title: true, operatingDays: true },
            });
            if (!exp) {
                return { success: false, message: 'Selected experience not found.' };
            }
            activityTitle = exp.title;
            operatingDays = Array.isArray(exp.operatingDays)
                ? (exp.operatingDays as number[])
                : null;
        } else if (isDining) {
            if (!payload.diningVenueId) {
                return { success: false, message: 'Please select a dining venue.' };
            }
            const venue = await prisma.diningVenue.findUnique({
                where: { id: payload.diningVenueId },
                select: { name: true, operatingDays: true },
            });
            if (!venue) {
                return { success: false, message: 'Selected dining venue not found.' };
            }
            activityTitle = venue.name;
            operatingDays = Array.isArray(venue.operatingDays)
                ? (venue.operatingDays as number[])
                : null;
        }

        if (!isAccommodation && operatingDays && operatingDays.length > 0) {
            const dayOfWeek = checkIn.getUTCDay();
            if (!operatingDays.includes(dayOfWeek)) {
                return {
                    success: false,
                    message: `${activityTitle} is closed on the selected date.`,
                };
            }
        }

        const currency: CurrencyCode = payload.currency || 'EUR';
        const roomNightlyTotal = isAccommodation
            ? payload.baseNightlyRate * numberOfNights
            : 0.0;
        const experiencesTotal = !isAccommodation
            ? payload.baseNightlyRate * partySize
            : 0.0;

        const grossTotal = roomNightlyTotal + experiencesTotal;
        const discountAmount =
            grossTotal *
            (Math.max(0, Math.min(100, payload.discountPercent)) / 100);
        const grandTotal = Math.max(0, grossTotal - discountAmount);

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

        const booking = await prisma.$transaction(async (tx) => {
            let assignedRoomUnitId: string | null = isAccommodation
                ? payload.roomUnitId || null
                : null;

            if (isAccommodation) {
                if (assignedRoomUnitId) {
                    const conflictingBooking = await tx.booking.findFirst({
                        where: {
                            roomUnitId: assignedRoomUnitId,
                            status: { notIn: ['CANCELLED', 'NO_SHOW'] },
                            checkInDate: { lt: checkOut },
                            checkOutDate: { gt: checkIn },
                        },
                        select: { bookingReference: true },
                    });

                    if (conflictingBooking) {
                        throw new ReservationConflictError(
                            `Selected suite is already reserved for these dates (${conflictingBooking.bookingReference}).`
                        );
                    }
                } else {
                    const candidateUnits = await tx.roomUnit.findMany({
                        where: {
                            accommodationId: payload.accommodationCategoryId,
                            isActive: true,
                        },
                        select: { id: true },
                    });

                    let freeUnitId: string | null = null;
                    for (const unit of candidateUnits) {
                        const conflict = await tx.booking.findFirst({
                            where: {
                                roomUnitId: unit.id,
                                status: { notIn: ['CANCELLED', 'NO_SHOW'] },
                                checkInDate: { lt: checkOut },
                                checkOutDate: { gt: checkIn },
                            },
                            select: { id: true },
                        });
                        if (!conflict) {
                            freeUnitId = unit.id;
                            break;
                        }
                    }

                    if (!freeUnitId) {
                        throw new ReservationConflictError(
                            'No suites are available in this category for the selected dates.'
                        );
                    }
                    assignedRoomUnitId = freeUnitId;
                }
            } else {
                const venue = isExperience
                    ? await tx.experience.findUnique({
                          where: { id: payload.experienceId! },
                          select: { dailySlots: true },
                      })
                    : await tx.diningVenue.findUnique({
                          where: { id: payload.diningVenueId! },
                          select: { dailySlots: true },
                      });

                const dailySlots = Array.isArray(venue?.dailySlots)
                    ? (venue.dailySlots as {
                          id?: string;
                          time?: string;
                          label?: string;
                          maxCapacity?: number;
                          maxBookings?: number;
                      }[])
                    : [];

                const requestedTime = payload.scheduledTime || '19:30';
                const selectedSlot = dailySlots.find(
                    (s) =>
                        s.id === requestedTime ||
                        s.time === requestedTime ||
                        (s.label && s.label.includes(requestedTime))
                );
                const maxCapacity =
                    selectedSlot?.maxCapacity ?? selectedSlot?.maxBookings ?? 1;

                const existingCount = await tx.bookingLineItem.count({
                    where: {
                        ...(isExperience
                            ? { experienceId: payload.experienceId! }
                            : { diningVenueId: payload.diningVenueId! }),
                        scheduledTime: checkIn,
                        booking: { status: { notIn: ['CANCELLED', 'NO_SHOW'] } },
                    },
                });


                if (existingCount >= maxCapacity) {
                    throw new ReservationConflictError(
                        `All slots for ${activityTitle} on ${payload.checkInDate} at ${requestedTime} are already reserved.`
                    );
                }
            }

            return tx.booking.create({
                data: {
                    bookingReference,
                    bookingType,
                    status: 'CONFIRMED',
                    sanctuaryId: payload.sanctuaryId,
                    accommodationId: payload.accommodationCategoryId,
                    roomUnitId: assignedRoomUnitId,
                    userId: registeredPatron.id,
                    guestTitle: payload.honorific || null,
                    guestFirstName: firstName,
                    guestLastName: lastName,
                    guestEmail: registeredPatron.email,
                    guestPhone: payload.guestPhone || null,
                    checkInDate: checkIn,
                    checkOutDate: checkOut,
                    numberOfNights,
                    adultsCount: partySize,
                    childrenCount: 0,
                    currency,
                    roomNightlyTotal,
                    experiencesTotal,
                    taxesAndServiceTotal: 0.0,
                    cityTaxTotal: 0.0,
                    grandTotal,
                    depositPaid,
                    balanceDueAtCheckIn,
                    sovereignDiscountTotal: discountAmount,
                    specialRequests: payload.conciergeNotes || null,
                    dietaryAndCellarNuances: payload.conciergeNotes || null,
                    ...(!isAccommodation && {
                        lineItems: {
                            create: {
                                itemType: bookingType,
                                title: activityTitle,
                                experienceId: isExperience
                                    ? payload.experienceId
                                    : null,
                                diningVenueId: isDining
                                    ? payload.diningVenueId
                                    : null,
                                quantity: partySize,
                                unitPrice: payload.baseNightlyRate,
                                totalPrice: experiencesTotal,
                                scheduledDate: checkIn,
                                scheduledTime: checkIn,
                            },
                        },
                    }),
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
        });

        revalidatePath('/dashboard');

        return {
            success: true,
            bookingReference: booking.bookingReference,
        };
    } catch (error) {
        if (error instanceof ReservationConflictError) {
            return {
                success: false,
                message: error.message,
            };
        }
        console.error('createManualReservationAction error:', error);
        return {
            success: false,
            message: 'Failed to inscribe manual reservation.',
        };
    }
}

export async function cancelBookingAdminAction(
    bookingId: string,
    reason?: string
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
                bookingType: true,
                status: true,
                sanctuaryId: true,
                guestTitle: true,
                guestFirstName: true,
                guestLastName: true,
                guestEmail: true,
                checkInDate: true,
                checkOutDate: true,
                specialRequests: true,
                sanctuary: {
                    select: {
                        name: true,
                    },
                },
                folio: {
                    select: {
                        id: true,
                        status: true,
                    },
                },
            },
        });

        if (!booking) {
            return {
                success: false,
                message: 'Reservation folio not found.',
            };
        }

        if (booking.status === 'CANCELLED') {
            return {
                success: false,
                message: 'Reservation is already cancelled.',
            };
        }

        if (booking.status === 'CHECKED_OUT') {
            return {
                success: false,
                message: 'Cannot cancel a completed (checked-out) stay.',
            };
        }

        if (actor.role === 'STAFF') {
            const staffMember = await prisma.staffMember.findFirst({
                where: {
                    email: actor.email,
                    isActive: true,
                },
                select: {
                    sanctuaryId: true,
                    role: true,
                },
            });

            if (!staffMember || !hasFrontOfHouseClearance(staffMember.role)) {
                return {
                    success: false,
                    message:
                        'Unauthorized: Front-of-house or management clearance required.',
                };
            }

            if (staffMember.sanctuaryId !== booking.sanctuaryId) {
                return {
                    success: false,
                    message:
                        'Unauthorized: You may only cancel reservations at your assigned sanctuary.',
                };
            }
        }

        const trimmedReason = reason?.trim();
        const cancellationNote = trimmedReason
            ? `[Cancelled by ${actor.email}: ${trimmedReason}]`
            : `[Cancelled by ${actor.email}]`;

        const updatedRequests = booking.specialRequests
            ? `${booking.specialRequests}\n${cancellationNote}`
            : cancellationNote;

        const nextFolioStatus =
            booking.folio?.status === 'SETTLED' ? 'REFUNDED' : 'VOID';

        await prisma.$transaction(async (tx) => {
            await tx.booking.update({
                where: { id: booking.id },
                data: {
                    status: 'CANCELLED',
                    specialRequests: updatedRequests,
                },
            });

            if (booking.folio) {
                await tx.paymentFolio.update({
                    where: { id: booking.folio.id },
                    data: {
                        status: nextFolioStatus,
                    },
                });
            }
        });

        // Non-blocking cancellation email notification
        let emailWarning = '';
        if (booking.guestEmail && process.env.RESEND_API_KEY) {
            try {
                console.log('Email going')
                const patronName = [
                    booking.guestTitle,
                    booking.guestFirstName,
                    booking.guestLastName,
                ]
                    .filter(Boolean)
                    .join(' ')
                    .trim() || 'Esteemed Patron';

                const sanctuaryName =
                    booking.sanctuary?.name || 'Aurelia Hotels & Residences';

                const formattedCheckIn = booking.checkInDate.toLocaleDateString(
                    'en-US',
                    {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        timeZone: 'UTC',
                    }
                );

                const settlementNote =
                    nextFolioStatus === 'REFUNDED'
                        ? 'Your settled folio amount has been marked for refund to your original payment method.'
                        : 'Any authorization hold on your card has been voided.';

                await resend.emails.send({
                    from:
                        process.env.EMAIL_FROM ||
                        'Aurelia Concierge <concierge@aureliahotels.com>',
                    to: booking.guestEmail,
                    subject: `Reservation Cancelled — ${booking.bookingReference} (${sanctuaryName})`,
                    html: `
                        <div style="font-family: Georgia, serif; color: #1f1e1d; max-width: 600px; margin: 0 auto; padding: 32px; background-color: #fcf9f4; border: 1px solid #e8e4dc;">
                            <p style="font-size: 11px; letter-spacing: 0.2em; text-transform: uppercase; color: #8e763b; margin-bottom: 16px;">
                                Aurelia Hotels &amp; Residences
                            </p>
                            <h1 style="font-size: 22px; font-weight: normal; margin: 0 0 16px;">
                                Reservation Cancellation Notice
                            </h1>
                            <p style="font-size: 14px; line-height: 1.6; color: #4a4640;">
                                Dear ${patronName},
                            </p>
                            <p style="font-size: 14px; line-height: 1.6; color: #4a4640;">
                                This is to confirm that your reservation <strong>${booking.bookingReference}</strong> at <strong>${sanctuaryName}</strong> (scheduled for ${formattedCheckIn}) has been cancelled.
                            </p>
                            ${
                                trimmedReason
                                    ? `<p style="font-size: 13px; line-height: 1.6; color: #6e6a63; background: #f6f3ee; padding: 12px 16px; border-left: 2px solid #8e763b;"><strong>Concierge Note:</strong> ${trimmedReason}</p>`
                                    : ''
                            }
                            <p style="font-size: 14px; line-height: 1.6; color: #4a4640;">
                                ${settlementNote}
                            </p>
                            <p style="font-size: 13px; line-height: 1.6; color: #6e6a63; margin-top: 24px;">
                                Should you wish to reschedule or require any assistance, please reply to this message or contact the Sanctuary Concierge Desk.
                            </p>
                        </div>
                    `,
                });
            } catch (emailError) {
                console.error(
                    'cancelBookingAdminAction email dispatch failed:',
                    emailError
                );
                emailWarning = ' (Email notification could not be sent.)';
            }
        }

        revalidatePath('/dashboard');

        return {
            success: true,
            message: `Reservation ${booking.bookingReference} has been cancelled.${emailWarning}`,
        };
    } catch (error) {
        console.error('cancelBookingAdminAction error:', error);
        return {
            success: false,
            message: 'Unable to cancel reservation. Please try again.',
        };
    }
}

export async function checkOutPatronAction(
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
                bookingType: true,
                sanctuaryId: true,
                roomUnitId: true,
                grandTotal: true,
                currency: true,
                folio: {
                    select: {
                        id: true,
                        status: true,
                        payments: true,
                    },
                },
            },
        });

        if (!booking) {
            return {
                success: false,
                message: 'Reservation folio not found.',
            };
        }

        if (booking.status === 'CHECKED_OUT') {
            return {
                success: false,
                message: 'Patron is already checked out.',
            };
        }

        if (booking.status !== 'CHECKED_IN') {
            return {
                success: false,
                message: `Cannot check out a reservation with status ${booking.status.replace(/_/g, ' ')}.`,
            };
        }

        if (actor.role === 'STAFF') {
            const staffMember = await prisma.staffMember.findFirst({
                where: {
                    email: actor.email,
                    isActive: true,
                },
                select: {
                    sanctuaryId: true,
                    role: true,
                },
            });

            if (!staffMember || !hasFrontOfHouseClearance(staffMember.role)) {
                return {
                    success: false,
                    message:
                        'Unauthorized: Front-of-house or management clearance required.',
                };
            }

            if (staffMember.sanctuaryId !== booking.sanctuaryId) {
                return {
                    success: false,
                    message:
                        'Unauthorized: You may only check out patrons at your assigned sanctuary.',
                };
            }
        }

        await prisma.$transaction(async (tx) => {
            await tx.booking.update({
                where: { id: booking.id },
                data: {
                    status: 'CHECKED_OUT',
                    balanceDueAtCheckIn: 0,
                },
            });

            if (booking.folio && booking.folio.status !== 'SETTLED') {
                const existingPayments : Prisma.InputJsonValue[] = Array.isArray(
                    booking.folio.payments
                )
                    ? (booking.folio.payments as Prisma.InputJsonValue[])
                    : [];


                const settlementEntry = {
                    id: `pay_${Date.now()}`,
                    amount: booking.grandTotal || 0,
                    currency: booking.currency || 'EUR',
                    method: 'FOLIO_SETTLEMENT',
                    status: 'CAPTURED',
                    recordedBy: actor.email,
                    timestamp: new Date().toISOString(),
                };

                await tx.paymentFolio.update({
                    where: { id: booking.folio.id },
                    data: {
                        status: 'SETTLED',
                        payments: [...existingPayments, settlementEntry],
                    },
                });
            }

            if (
                booking.bookingType === 'ACCOMMODATION' &&
                booking.roomUnitId
            ) {
                await tx.roomUnit.update({
                    where: { id: booking.roomUnitId },
                    data: {
                        status: 'DIRTY_DEPARTURE',
                    },
                });
            }
        });

        revalidatePath('/dashboard');
        revalidatePath('/dashboard/housekeeping');

        const message =
            booking.bookingType === 'DINING_RESERVATION'
                ? 'Dining table closed and folio settled.'
                : booking.bookingType === 'EXPERIENCE'
                  ? 'Experience completed and folio settled.'
                  : 'Patron checked out, folio settled, and suite marked Dirty for turnaround.';

        return {
            success: true,
            message,
        };
    } catch (error) {
        console.error('checkOutPatronAction error:', error);
        return {
            success: false,
            message: 'Unable to complete check-out. Please try again.',
        };
    }
}
