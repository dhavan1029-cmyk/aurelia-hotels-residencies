'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/config/prisma';
import { HousekeepingStatus } from '@/app/generated/prisma/client';

export interface HousekeepingActionResult {
    success: boolean;
    message: string;
}

export async function assignHousekeepingStaffAction(
    roomUnitId: string,
    staffMemberId: string | null
): Promise<HousekeepingActionResult> {
    try {
        if (!roomUnitId) {
            return {
                success: false,
                message: 'Room unit identifier is required.',
            };
        }

        await prisma.roomUnit.update({
            where: { id: roomUnitId },
            data: {
                assignedStaffId: staffMemberId || null,
            },
        });

        revalidatePath('/dashboard/housekeeping');

        return {
            success: true,
            message: staffMemberId
                ? 'Majordomo / housekeeping staff assigned.'
                : 'Staff assignment cleared.',
        };
    } catch (error) {
        console.error('assignHousekeepingStaffAction error:', error);
        return {
            success: false,
            message: 'Unable to update staff assignment. Please try again.',
        };
    }
}

export interface UpdateRoomInspectionPayload {
    roomUnitId: string;
    status: HousekeepingStatus;
    maintenanceFlag: boolean;
    maintenanceReason: string | null;
    markInspectedNow: boolean;
}

export async function updateRoomInspectionAction(
    payload: UpdateRoomInspectionPayload
): Promise<HousekeepingActionResult> {
    try {
        if (!payload.roomUnitId) {
            return {
                success: false,
                message: 'Room unit identifier is required.',
            };
        }

        await prisma.roomUnit.update({
            where: { id: payload.roomUnitId },
            data: {
                status: payload.status,
                maintenanceFlag: payload.maintenanceFlag,
                maintenanceReason: payload.maintenanceFlag
                    ? payload.maintenanceReason?.trim() || 'Engineering inspection required.'
                    : null,
                lastInspectedAt: payload.markInspectedNow ? new Date() : undefined,
            },
        });

        revalidatePath('/dashboard/housekeeping');

        return {
            success: true,
            message: 'Suite inspection & readiness status updated.',
        };
    } catch (error) {
        console.error('updateRoomInspectionAction error:', error);
        return {
            success: false,
            message: 'Unable to save inspection record. Please try again.',
        };
    }
}

export async function flagRushProtocolAction(
    roomUnitId: string,
    reason?: string
): Promise<HousekeepingActionResult> {
    try {
        if (!roomUnitId) {
            return {
                success: false,
                message: 'Room unit identifier is required.',
            };
        }

        await prisma.roomUnit.update({
            where: { id: roomUnitId },
            data: {
                maintenanceFlag: true,
                maintenanceReason:
                    reason?.trim() || 'Rush arrival protocol flagged by Operations Desk.',
            },
        });

        revalidatePath('/dashboard/housekeeping');

        return {
            success: true,
            message: 'Rush arrival protocol flagged.',
        };
    } catch (error) {
        console.error('flagRushProtocolAction error:', error);
        return {
            success: false,
            message: 'Unable to flag rush protocol. Please try again.',
        };
    }
}
