import { connection } from 'next/server';
import { prisma } from '@/lib/config/prisma';
import { ConfirmationPage } from '@/components/pages/hotel/ConfirmationPage';
import {
    mapBookingToConfirmationHero,
    mapBookingToSovereignVoucher,
    mapBookingToArrivalCalibration,
    mapBookingToArrivalCoordinates,
    DbBookingPayload,
} from '@/lib/hotel/mappers/confirmationMapper';
import { notFound, redirect } from 'next/navigation';
import { getAuthenticatedUser } from '@/lib/hotel/actions/auth';

// ============================================================================
// PAGE PROPS CONTRACT
// ============================================================================

export interface ConfirmationRouteProps {
    searchParams: Promise<{
        bookingRef?: string;
    }>;
}

// ============================================================================
// SERVER PAGE COMPONENT IMPLEMENTATION
// ============================================================================

export default async function Page({ searchParams }: ConfirmationRouteProps) {
    await connection();

    const user = await getAuthenticatedUser();

    if (!user) {
        redirect('/login');
    }

    const params = await searchParams;
    const bookingRef = params.bookingRef;

    let dbBooking: DbBookingPayload | null = null;

    // 1. Primary Lookup: Retrieve specific booking by reference
    if (bookingRef) {
        try {
            const rawBooking = await prisma.booking.findFirst({
                where: {
                    bookingReference: bookingRef,
                    userId: user.id,
                },
                include: {
                    sanctuary: true,
                    roomUnit: true,
                    accommodationCategory: {
                        include: {
                            sanctuary: true,
                        },
                    },
                    assignedMajordomo: true,
                    folio: true,
                    user: {
                        include: {
                            primaryMajordomo: true,
                        },
                    },
                    lineItems: {
                        include: {
                            experience: true
                        }
                    },
                },
            });

            if (rawBooking) {
                dbBooking = rawBooking as unknown as DbBookingPayload;
            }
        } catch (err) {
            console.error('[Aurelia] Failed to retrieve booking docket:', err);
            redirect('/profile');
        }
    }

    // 2. Fallback Lookup: If no ref provided or lookup missed, fetch the most recent docket
    if (!dbBooking) {
        try {
            const latestBooking = await prisma.booking.findFirst({
                where: {
                    userId: user.id,
                },
                orderBy: {
                    createdAt: 'desc',
                },
                include: {
                    sanctuary: true,
                    roomUnit: true,
                    accommodationCategory: {
                        include: {
                            sanctuary: true,
                        },
                    },
                    assignedMajordomo: true,
                    folio: true,
                    user: {
                        include: {
                            primaryMajordomo: true,
                        },
                    },
                    lineItems: true,
                },
            });

            if (latestBooking) {
                dbBooking = latestBooking as unknown as DbBookingPayload;
            }
        } catch (err) {
            console.warn('[Aurelia] Fallback preview booking not available:', err);
        }
    }

    if (!dbBooking) {
        notFound();
    }

    // 3. Transform Database Payload into Pure Dynamic ViewModels
    const heroData = mapBookingToConfirmationHero(dbBooking);
    const voucherData = mapBookingToSovereignVoucher(dbBooking);
    const calibrationData = mapBookingToArrivalCalibration(dbBooking);
    const coordinatesData = mapBookingToArrivalCoordinates(dbBooking);

    const canCancel = ['CONFIRMED', 'GUARANTEED', 'PENDING_PAYMENT'].includes(
        dbBooking.status
    );

    return (
        <ConfirmationPage
            bookingReference={dbBooking.bookingReference}
            heroData={heroData}
            voucherData={voucherData}
            calibrationData={calibrationData}
            coordinatesData={coordinatesData}
            canCancel={canCancel}
        />
    );
}