
import React from 'react';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/config/prisma';
import { ExperienceConfirmationPage } from '@/components/pages/hotel/ExperienceConfirmationPage';
import { mapBookingToExperienceConfirmation } from '@/lib/hotel/mappers/experienceConfirmationMapper';
import { connection } from 'next/server';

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

    const booking = await prisma.booking.findUnique({
        where: {
            bookingReference: reference,
        },
        include: {
            sanctuary: {
                include: {
                    diningVenues: {
                        take: 1,
                    },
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
    });

    if (!booking) {
        notFound();
    }

    const pageData = mapBookingToExperienceConfirmation(booking);

    const primaryLineItem =
        booking.lineItems?.find(function (item) {
            return item.itemType === 'EXPERIENCE' || Boolean(item.experience);
        }) || booking.lineItems?.[0];

    const departureDateObj =
        primaryLineItem?.scheduledDate ||
        primaryLineItem?.scheduledTime ||
        booking.checkInDate;
    const departureIso = new Date(departureDateObj).toISOString();

    return (
        <ExperienceConfirmationPage
            hero={pageData.hero}
            boardingPass={pageData.boardingPass}
            logistics={pageData.logistics}
            departureIso={departureIso}
        />
    );
}
