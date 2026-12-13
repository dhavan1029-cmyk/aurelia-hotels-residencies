'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/config/prisma';
import { getAuthenticatedUser } from '@/lib/hotel/actions/auth';
import { AromaBlend, CountryIso2, PillowType, SovereignTier } from '@/app/generated/prisma/client';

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

export interface RegisterPatronPayload {
    title: string;
    firstName: string;
    lastName: string;
    email: string;
    phoneCountryIso: CountryIso2;
    phoneNumber: string | null;
    nationality: CountryIso2;
    sovereignTier: SovereignTier;
    primaryMajordomoStaffId: string | null;
    verbalConciergePin: string;
    roomAromaBlend: AromaBlend;
    preferredPillowLeft: PillowType;
    preferredPillowRight: PillowType;
    dietaryRestrictions: string[];
}

function generateSovereignKeyNumber(tier: SovereignTier): string {
    const seq = String(Math.floor(1000 + Math.random() * 9000));
    switch (tier) {
        case 'IMPERIAL_HONORARY':
            return `AUR-IMP-${seq}-S`;
        case 'SOVEREIGN_KEY':
            return `AUR-KEY-${seq}-S`;
        case 'EXPLORER':
        default:
            return `AUR-EXP-${seq}-S`;
    }
}

export async function registerPatronAction(payload: RegisterPatronPayload) {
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

        const existingEmail = await prisma.user.findUnique({
            where: { email: payload.email },
            select: { id: true },
        });

        if (existingEmail) {
            return {
                success: false,
                message: 'A patron with this email address is already registered.',
            };
        }

        if (payload.phoneNumber) {
            const existingPhone = await prisma.user.findUnique({
                where: { phoneNumber: payload.phoneNumber },
                select: { id: true },
            });
            if (existingPhone) {
                return {
                    success: false,
                    message: 'A patron with this phone number is already registered.',
                };
            }
        }

        const sovereignKeyNumber = generateSovereignKeyNumber(
            payload.sovereignTier
        );

        console.log(payload.phoneNumber, payload.phoneCountryIso);

        const createdUser = await prisma.user.create({
            data: {
                email: payload.email,
                title: payload.title,
                firstName: payload.firstName,
                lastName: payload.lastName,
                phoneNumber: payload.phoneNumber,
                phoneCountryIso: payload.phoneCountryIso,
                nationality: payload.nationality,
                role: 'GUEST',
                sovereignTier: payload.sovereignTier,
                sovereignKeyNumber,
                primaryMajordomoStaffId: payload.primaryMajordomoStaffId,
                profile: {
                    create: {
                        verbalConciergePin: payload.verbalConciergePin,
                        roomAromaBlend: payload.roomAromaBlend,
                        preferredPillowLeft: payload.preferredPillowLeft,
                        preferredPillowRight: payload.preferredPillowRight,
                        dietaryRestrictions: payload.dietaryRestrictions,
                    },
                },
            },
        });

        revalidatePath('/dashboard/guests');

        return {
            success: true,
            userId: createdUser.id,
            sovereignKeyNumber,
        };
    } catch (error) {
        console.error('registerPatronAction error:', error);
        return {
            success: false,
            message: 'Unable to register patron. Please try again.',
        };
    }
}


