'use client';

import React, { useState, useTransition } from 'react';
import { HousekeepingMatrixBoard } from './HousekeepingMatrixBoard';
import { HousekeepingSuiteCardData } from './HousekeepingSuiteCard';
import { StaffFilterOption } from './HousekeepingFilterBar';
import {
    InspectionSheetDrawer,
    StaffAssignmentModal,
} from './HousekeepingActionDrawers';
import { flagRushProtocolAction } from '@/lib/admin/actions/housekeepingActions';

export interface HousekeepingMatrixCoordinatorProps {
    suites: HousekeepingSuiteCardData[];
    staffOptions: StaffFilterOption[];
}

export function HousekeepingMatrixCoordinator({
    suites,
    staffOptions,
}: HousekeepingMatrixCoordinatorProps) {
    const [assigningSuite, setAssigningSuite] =
        useState<HousekeepingSuiteCardData | null>(null);
    const [inspectingSuite, setInspectingSuite] =
        useState<HousekeepingSuiteCardData | null>(null);
    const [actionBanner, setActionBanner] = useState<string | null>(null);
    const [, startTransition] = useTransition();

    function handleTriggerRush(suite: HousekeepingSuiteCardData) {
        setActionBanner(null);

        startTransition(async () => {
            const res = await flagRushProtocolAction(
                suite.id,
                `Rush arrival protocol flagged for Suite ${suite.unitCode}.`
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
                onAssignStaff={(suite) => setAssigningSuite(suite)}
                onLaunchInspection={(suite) => setInspectingSuite(suite)}
                onTriggerRush={handleTriggerRush}
            />

            {assigningSuite && (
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

export default HousekeepingMatrixCoordinator;
