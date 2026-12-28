'use client';

import React, { useState, useTransition } from 'react';
import { HousekeepingMatrixBoard } from './HousekeepingMatrixBoard';
import { HousekeepingSuiteCardData } from './HousekeepingSuiteCard';
import { HousekeepingMode, StaffFilterOption } from './HousekeepingFilterBar';
import {
    InspectionSheetDrawer,
    StaffAssignmentModal,
} from './HousekeepingActionDrawers';
import { flagRushProtocolAction } from '@/lib/admin/actions/housekeepingActions';

export interface HousekeepingMatrixCoordinatorProps {
    suites: HousekeepingSuiteCardData[];
    staffOptions: StaffFilterOption[];
    activeMode?: HousekeepingMode;
    canAssignStaff?: boolean;
}

export function HousekeepingMatrixCoordinator({
    suites,
    staffOptions,
    activeMode = 'turnaround',
    canAssignStaff = false,
}: HousekeepingMatrixCoordinatorProps) {
    const [assigningSuite, setAssigningSuite] =
        useState<HousekeepingSuiteCardData | null>(null);
    const [inspectingSuite, setInspectingSuite] =
        useState<HousekeepingSuiteCardData | null>(null);
    const [actionBanner, setActionBanner] = useState<string | null>(null);
    const [, startTransition] = useTransition();

    function handleTriggerRush(suite: HousekeepingSuiteCardData) {
        setActionBanner(null);

        const reason =
            activeMode === 'turndown'
                ? `Evening turndown rush flagged for Suite ${suite.unitCode}.`
                : `Rush arrival protocol flagged for Suite ${suite.unitCode}.`;

        startTransition(async () => {
            const res = await flagRushProtocolAction(
                suite.id,
                reason,
                activeMode
            );

            setActionBanner(res.message);
            setTimeout(() => {
                setActionBanner(null);
            }, 3000);
        });
    }

    return (
        <div className="space-y-4">
            {actionBanner && (
                <div
                    role="status"
                    className="bg-[#1f1e1d] text-[#fcf9f4] px-4 py-2.5 text-xs font-mono uppercase tracking-[0.14em] flex items-center justify-between"
                >
                    <span>✦ {actionBanner}</span>
                    <button
                        type="button"
                        onClick={() => setActionBanner(null)}
                        className="text-[#bfa76f] hover:text-white"
                    >
                        Dismiss
                    </button>
                </div>
            )}

            <HousekeepingMatrixBoard
                suites={suites}
                canAssignStaff={canAssignStaff}
                onAssignStaff={(suite) => setAssigningSuite(suite)}
                onLaunchInspection={(suite) => setInspectingSuite(suite)}
                onTriggerRush={handleTriggerRush}
            />

            {canAssignStaff && assigningSuite && (
                <StaffAssignmentModal
                    key={`assign-${assigningSuite.id}`}
                    suite={assigningSuite}
                    staffOptions={staffOptions}
                    onClose={() => setAssigningSuite(null)}
                />
            )}

            {inspectingSuite && (
                <InspectionSheetDrawer
                    key={`inspect-${inspectingSuite.id}`}
                    suite={inspectingSuite}
                    onClose={() => setInspectingSuite(null)}
                />
            )}
        </div>
    );
}

export default HousekeepingMatrixCoordinator