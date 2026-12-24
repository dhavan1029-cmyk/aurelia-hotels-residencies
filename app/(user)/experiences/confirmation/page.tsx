import React from 'react';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { prisma } from '@/lib/config/prisma';
import { getAuthenticatedUser } from '@/lib/hotel/actions/auth';
import { ExperienceConfirmationPage } from '@/components/pages/hotel/ExperienceConfirmationPage';
import { mapBookingToExperienceConfirmation } from '@/lib/hotel/mappers/experienceConfirmationMapper';

interface ExperienceConfirmationRouteProps {
    searchParams: Promise<{
        ref?: string;
        bookingRef?: string;
    }>;
}

export default async function ExperienceConfirmationRoute({
    searchParams,
}: ExperienceConfirmationRouteProps) {
    await connection();

    const resolvedParams = await searchParams;
    const reference = resolvedParams.ref || resolvedParams.bookingRef;

    if (!reference) {
        notFound();
    }

    const [booking, user] = await Promise.all([
        prisma.booking.findUnique({
            where: {
                bookingReference: reference,
            },
            include: {
                user: {
                    select: {
                        sovereignTier: true,
                    },
                },
                sanctuary: {
                    include: {
                        diningVenues: true,
                    },
                },
                accommodationCategory: true,
                roomUnit: true,
                assignedMajordomo: true,
                folio: true,
                lineItems: {
                    include: {
                        experience: true,
                    },
                },
            },
        }),
        getAuthenticatedUser(),
    ]);

    if (!booking) {
        notFound();
    }

    const pageData = mapBookingToExperienceConfirmation(booking);

    const primaryLineItem =
        booking.lineItems?.find(function (item) {
            return (
                item.itemType === 'DINING_RESERVATION' ||
                item.itemType === 'EXPERIENCE' ||
                Boolean(item.experience)
            );
        }) || booking.lineItems?.[0];

    const departureDateObj =
        primaryLineItem?.scheduledDate ||
        primaryLineItem?.scheduledTime ||
        booking.checkInDate;
    const departureIso = new Date(departureDateObj).toISOString();

    const isOwner = Boolean(user && booking.userId && user.id === booking.userId);
    const canCancel =
        isOwner &&
        ['CONFIRMED', 'GUARANTEED', 'PENDING_PAYMENT'].includes(booking.status);

    return (
        <ExperienceConfirmationPage
            hero={pageData.hero}
            boardingPass={pageData.boardingPass}
            boardingPasses={pageData.boardingPasses}
            logistics={pageData.logistics}
            departureIso={departureIso}
            canCancel={canCancel}
        />
    );
}