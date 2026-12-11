'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/config/prisma';

export interface LogPatronNuanceResult {
    success: boolean;
    message: string;
}

export async function logPatronNuanceAction(
    patronId: string,
    nuanceNote: string
): Promise<LogPatronNuanceResult> {
    try {
        const cleanedNote = nuanceNote.trim();
        if (!patronId || !cleanedNote) {
            return {
                success: false,
                message: 'Patron ID and nuance note are required.',
            };
        }

        const existingProfile = await prisma.guestProfile.findUnique({
            where: { userId: patronId },
            select: {
                id: true,
                dietaryRestrictions: true,
            },
        });

        if (existingProfile) {
            const currentList = existingProfile.dietaryRestrictions.filter(
                function (item) {
                    return item !== 'None';
                }
            );

            await prisma.guestProfile.update({
                where: { userId: patronId },
                data: {
                    dietaryRestrictions: [...currentList, cleanedNote],
                },
            });
        } else {
            const randomPin = String(Math.floor(1000 + Math.random() * 9000));
            await prisma.guestProfile.create({
                data: {
                    userId: patronId,
                    dietaryRestrictions: [cleanedNote],
                    verbalConciergePin: randomPin,
                },
            });
        }

        revalidatePath('/dashboard/guests');

        return {
            success: true,
            message: 'Patron nuance inscribed to dossier.',
        };
    } catch (error) {
        console.error('logPatronNuanceAction error:', error);
        return {
            success: false,
            message: 'Unable to save patron nuance. Please try again.',
        };
    }
}
