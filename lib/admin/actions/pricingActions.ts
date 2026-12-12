'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/config/prisma';
import { getAuthenticatedUser } from '@/lib/hotel/actions/auth';
import type {
    RateOverridePayload,
    RateOverrideActionResult,
} from '@/components/admin/pricing/RateOverrideDrawer';

export async function updateCategoryYieldAction(
    payload: RateOverridePayload
): Promise<RateOverrideActionResult> {
    try {
        // const user = await getAuthenticatedUser();

        // if (!user || (user.role !== 'STAFF' && user.role !== 'SUPER_ADMIN')) {
        //     return {
        //         success: false,
        //         message: 'Unauthorized: Staff or Super Admin clearance required.',
        //     };
        // }

        if (
            !payload.categoryId ||
            !Number.isFinite(payload.baseNightlyRate) ||
            payload.baseNightlyRate <= 0
        ) {
            return {
                success: false,
                message: 'Invalid base nightly tariff provided.',
            };
        }

        if (
            !Number.isFinite(payload.multiplier) ||
            payload.multiplier < 0.5 ||
            payload.multiplier > 3.0
        ) {
            return {
                success: false,
                message: 'Multiplier must be between 0.50x and 3.00x.',
            };
        }

        const minNights = Math.max(1, Math.min(30, Math.round(payload.minNights || 1)));

        const existingCategory = await prisma.accommodationCategory.findUnique({
            where: { id: payload.categoryId },
            select: {
                id: true,
                name: true,
                sanctuaryId: true,
                rateRules: {
                    where: { isActive: true },
                    orderBy: { updatedAt: 'desc' },
                    take: 1,
                    select: { id: true },
                },
            },
        });

        if (!existingCategory) {
            return {
                success: false,
                message: 'Suite category not found in sanctuary ledger.',
            };
        }

        const ruleName = `${payload.seasonMode.replace('_', ' ')} Yield Rule`;
        const activeRule = existingCategory.rateRules[0];
        const now = new Date();
        const oneYearLater = new Date(now);
        oneYearLater.setFullYear(oneYearLater.getFullYear() + 1);

        await prisma.$transaction(async function (tx) {
            await tx.accommodationCategory.update({
                where: { id: payload.categoryId },
                data: {
                    basePriceNightly: Math.round(payload.baseNightlyRate),
                    minStayNights: minNights,
                },
            });

            if (activeRule) {
                await tx.rateRule.update({
                    where: { id: activeRule.id },
                    data: {
                        name: ruleName,
                        multiplier: Number(payload.multiplier.toFixed(2)),
                        minimumStayNights: minNights,
                        fixedOverridePrice: null,
                    },
                });
            } else {
                await tx.rateRule.create({
                    data: {
                        sanctuaryId: existingCategory.sanctuaryId,
                        accommodationId: existingCategory.id,
                        name: ruleName,
                        startDate: now,
                        endDate: oneYearLater,
                        multiplier: Number(payload.multiplier.toFixed(2)),
                        minimumStayNights: minNights,
                        isActive: true,
                    },
                });
            }
        });

        revalidatePath('/dashboard/pricing');
        revalidatePath('/pricing');
        revalidatePath('/accommodations');

        return {
            success: true,
            message: `${existingCategory.name} calibrated to ${payload.multiplier.toFixed(
                2
            )}x (${payload.seasonMode.replace('_', ' ')}).`,
        };
    } catch (error) {
        console.error('updateCategoryYieldAction error:', error);
        return {
            success: false,
            message: 'Unable to persist tariff calibration. Please try again.',
        };
    }
}

