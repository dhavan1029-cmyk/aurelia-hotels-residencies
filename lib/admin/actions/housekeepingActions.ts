'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/config/prisma';
import { HousekeepingStatus } from '@/app/generated/prisma/client';
import { getAuthenticatedUser } from '@/lib/hotel/actions/auth';

export interface HousekeepingActionResult {
    success: boolean;
    message: string;
}

export async function assignHousekeepingStaffAction(
    roomUnitId: string,
    staffId: string | null
): Promise<HousekeepingActionResult> {
    try {
        const user = await getAuthenticatedUser();
        if (!user) {
            return {
                success: false,
                message: 'Authentication required.',
            };
        }

        if (user.role !== 'SUPER_ADMIN') {
            return {
                success: false,
                message:
                    'Only Operations Directors (SUPER_ADMIN) can assign or reassign housekeeping staff.',
            };
        }

        if (!roomUnitId) {
            return {
                success: false,
                message: 'Suite identifier is required.',
            };
        }

        await prisma.roomUnit.update({
            where: { id: roomUnitId },
            data: {
                assignedStaffId: staffId || null,
            },
        });

        revalidatePath('/dashboard/housekeeping');

        return {
            success: true,
            message: staffId
                ? 'Staff member assigned to suite.'
                : 'Suite unassigned.',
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
    mode?: 'turnaround' | 'turndown';
}

export async function updateRoomInspectionAction(
    payload: UpdateRoomInspectionPayload
): Promise<HousekeepingActionResult> {
    try {
        const user = await getAuthenticatedUser();
        if (!user || (user.role !== 'STAFF' && user.role !== 'SUPER_ADMIN')) {
            return {
                success: false,
                message: 'Unauthorized: Operations access required.',
            };
        }

        if (!payload.roomUnitId) {
            return {
                success: false,
                message: 'Room unit identifier is required.',
            };
        }

        const activeMode = payload.mode === 'turndown' ? 'turndown' : 'turnaround';

        // Enforce suite assignment & inspection transition rules for STAFF
        if (user.role === 'STAFF') {
            const roomUnit = await prisma.roomUnit.findUnique({
                where: { id: payload.roomUnitId },
                select: {
                    status: true,
                    assignedStaffId: true,
                    assignedStaff: {
                        select: {
                            email: true,
                        },
                    },
                },
            });

            if (!roomUnit) {
                return {
                    success: false,
                    message: 'Room unit not found.',
                };
            }

            const assignedEmail = roomUnit.assignedStaff?.email?.toLowerCase();
            const userEmail = user.email?.toLowerCase();

            if (
                !roomUnit.assignedStaffId ||
                !assignedEmail ||
                assignedEmail !== userEmail
            ) {
                return {
                    success: false,
                    message:
                        'Unauthorized: You can only update the status of suites assigned to you.',
                };
            }

            if (
                activeMode === 'turnaround' &&
                payload.status === 'CLEAN_INSPECTED' &&
                roomUnit.status !== 'CLEAN_UNINSPECTED'
            ) {
                return {
                    success: false,
                    message:
                        'Suite must be marked Clean & Uninspected before it can be sealed as Clean & Inspected.',
                };
            }
        }

        await prisma.roomUnit.update({
            where: { id: payload.roomUnitId },
            data: {
                status: payload.status,
                maintenanceFlag: payload.maintenanceFlag,
                maintenanceReason: payload.maintenanceFlag
                    ? payload.maintenanceReason?.trim() ||
                      'Engineering inspection required.'
                    : null,
                lastInspectedAt:
                    payload.markInspectedNow ||
                    payload.status === 'CLEAN_INSPECTED'
                        ? new Date()
                        : undefined,
                assignedStaffId: null,
            },
        });

        revalidatePath('/dashboard/housekeeping');

        return {
            success: true,
            message:
                activeMode === 'turndown'
                    ? 'Evening turndown service updated.'
                    : 'Suite inspection & readiness status updated.',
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
    reason?: string,
    mode: 'turnaround' | 'turndown' = 'turnaround'
): Promise<HousekeepingActionResult> {
    try {
        const user = await getAuthenticatedUser();
        if (!user || (user.role !== 'STAFF' && user.role !== 'SUPER_ADMIN')) {
            return {
                success: false,
                message: 'Unauthorized: Operations access required.',
            };
        }

        if (!roomUnitId) {
            return {
                success: false,
                message: 'Room unit identifier is required.',
            };
        }

        const defaultReason =
            mode === 'turndown'
                ? 'Evening turndown rush requested for in-house patron.'
                : 'Rush arrival protocol flagged by Operations Desk.';

        await prisma.roomUnit.update({
            where: { id: roomUnitId },
            data: {
                maintenanceFlag: true,
                maintenanceReason: reason?.trim() || defaultReason,
            },
        });

        revalidatePath('/dashboard/housekeeping');

        return {
            success: true,
            message:
                mode === 'turndown'
                    ? 'Evening turndown rush flagged.'
                    : 'Rush arrival protocol flagged.',
        };
    } catch (error) {
        console.error('flagRushProtocolAction error:', error);
        return {
            success: false,
            message: 'Unable to flag rush protocol. Please try again.',
        };
    }
}
