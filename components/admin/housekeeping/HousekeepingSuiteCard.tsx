
'use client';

import React from 'react';

export type MatrixColumnKey =
    | 'AWAITING_DEPARTURE'
    | 'CLEANING_IN_PROGRESS'
    | 'INSPECTED_READY'
    | 'SPECIAL_PROTOCOLS';

export interface HousekeepingSuiteCardData {
    id: string;
    unitCode: string;
    floorLevel: string;
    wing: string | null;
    accommodationName: string;
    accommodationCategory: string;
    status: string;
    columnKey: MatrixColumnKey;
    isOccupied: boolean;
    maintenanceFlag: boolean;
    maintenanceReason: string | null;
    lastInspectedDisplay: string | null;
    assignedStaffId: string | null;
    assignedStaffName: string | null;
    assignedStaffRole: string | null;
    progressPercent: number;
    priorityLabel: 'RUSH_ARRIVAL' | 'VIP_ARRIVAL' | 'STANDARD' | 'MAINTENANCE';
    departingGuestName: string | null;
    departingTimeDisplay: string | null;
    arrivingGuestName: string | null;
    arrivingTimeDisplay: string | null;
    targetTemperatureCelsius: number | null;
}

export interface HousekeepingSuiteCardProps {
    suite: HousekeepingSuiteCardData;
    onAssignStaff: (suite: HousekeepingSuiteCardData) => void;
    onLaunchInspection: (suite: HousekeepingSuiteCardData) => void;
    onTriggerRush: (suite: HousekeepingSuiteCardData) => void;
}

function getPriorityBadgeStyle(
    priority: HousekeepingSuiteCardData['priorityLabel']
): { label: string; className: string } {
    switch (priority) {
        case 'RUSH_ARRIVAL':
            return {
                label: 'Rush Arrival',
                className: 'bg-[#9e3f3f]/10 text-[#9e3f3f] border-[#9e3f3f]/30',
            };
        case 'VIP_ARRIVAL':
            return {
                label: 'VIP Sovereign',
                className: 'bg-[#8e763b]/15 text-[#8e763b] border-[#8e763b]/30',
            };
        case 'MAINTENANCE':
            return {
                label: 'Engineering',
                className: 'bg-[#1f1e1d] text-[#fcf9f4] border-[#1f1e1d]',
            };
        case 'STANDARD':
        default:
            return {
                label: 'Standard',
                className: 'bg-[#f6f3ee] text-[#55524b] border-[#ded9ce]',
            };
    }
}

export function HousekeepingSuiteCard({
    suite,
    onAssignStaff,
    onLaunchInspection,
    onTriggerRush,
}: HousekeepingSuiteCardProps) {
    const priorityBadge = getPriorityBadgeStyle(suite.priorityLabel);
    const clampedProgress = Math.max(
        0,
        Math.min(100, Math.round(suite.progressPercent))
    );

    return (
        <article className="bg-white border border-[#e8e4dc] p-4 space-y-3.5 hover:border-[#bfa76f] transition-colors">
            {/* Top Row: Unit Code, Floor & Priority Badge */}
            <div className="flex items-start justify-between gap-2">
                <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                        <span className="font-serif text-lg text-[#1f1e1d] leading-none">
                            {suite.unitCode}
                        </span>
                        <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#78756d]">
                            {suite.floorLevel}
                            {suite.wing ? ` • ${suite.wing}` : ''}
                        </span>
                    </div>
                    <p className="text-xs font-medium text-[#3b3936] line-clamp-1">
                        {suite.accommodationName}
                    </p>
                </div>

                <span
                    className={`px-2 py-0.5 text-[9.5px] font-mono uppercase tracking-[0.12em] border shrink-0 ${priorityBadge.className}`}
                >
                    {priorityBadge.label}
                </span>
            </div>

            {/* Guest Movement & Climate Telemetry */}
            <div className="bg-[#fcf9f4] border border-[#e8e4dc] p-2.5 space-y-1.5 text-[11px]">
                {suite.departingGuestName && (
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[9.5px] font-mono uppercase tracking-[0.12em] text-[#78756d]">
                            Departing
                        </span>
                        <span className="text-[#1f1e1d] truncate">
                            {suite.departingGuestName}
                            {suite.departingTimeDisplay
                                ? ` (${suite.departingTimeDisplay})`
                                : ''}
                        </span>
                    </div>
                )}

                {suite.arrivingGuestName && (
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[9.5px] font-mono uppercase tracking-[0.12em] text-[#8e763b]">
                            Arriving
                        </span>
                        <span className="text-[#1f1e1d] font-medium truncate">
                            {suite.arrivingGuestName}
                            {suite.arrivingTimeDisplay
                                ? ` (${suite.arrivingTimeDisplay})`
                                : ''}
                        </span>
                    </div>
                )}

                {!suite.departingGuestName && !suite.arrivingGuestName && (
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[9.5px] font-mono uppercase tracking-[0.12em] text-[#78756d]">
                            Occupancy
                        </span>
                        <span className="text-[#55524b]">
                            {suite.isOccupied ? 'In-House Stay' : 'Vacant Sanctuary'}
                        </span>
                    </div>
                )}

                {typeof suite.targetTemperatureCelsius === 'number' && (
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#e8e4dc]">
                        <span className="text-[9.5px] font-mono uppercase tracking-[0.12em] text-[#78756d]">
                            Climate Preset
                        </span>
                        <span className="font-mono text-[10.5px] text-[#1f1e1d]">
                            {suite.targetTemperatureCelsius.toFixed(1)}°C
                        </span>
                    </div>
                )}
            </div>

            {/* Maintenance / Engineering Log Note */}
            {suite.maintenanceFlag && suite.maintenanceReason && (
                <div className="bg-[#9e3f3f]/5 border border-[#9e3f3f]/25 p-2.5 space-y-1">
                    <span className="block text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#9e3f3f]">
                        Engineering Log Note
                    </span>
                    <p className="text-[11px] text-[#55524b] leading-snug">
                        {suite.maintenanceReason}
                    </p>
                </div>
            )}

            {/* Turnaround Progress Bar (Shown for Active Cleans & Pending) */}
            {suite.columnKey !== 'SPECIAL_PROTOCOLS' && (
                <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.12em]">
                        <span className="text-[#78756d]">Readiness</span>
                        <span className="text-[#1f1e1d]">{clampedProgress}%</span>
                    </div>
                    <div className="w-full h-1 bg-[#f6f3ee] overflow-hidden">
                        <div
                            className={`h-full transition-all duration-300 ${
                                clampedProgress === 100
                                    ? 'bg-[#3f6a4f]'
                                    : 'bg-[#8e763b]'
                            }`}
                            style={{ width: `${clampedProgress}%` }}
                        />
                    </div>
                </div>
            )}

            {/* Assigned Staff & Last Inspected */}
            <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#e8e4dc] text-[11px]">
                <div className="truncate">
                    <span className="text-[9.5px] font-mono uppercase tracking-[0.12em] text-[#78756d] block">
                        Assigned Staff
                    </span>
                    <span className="text-[#1f1e1d] font-medium">
                        {suite.assignedStaffName || 'Unassigned'}
                    </span>
                </div>

                {suite.lastInspectedDisplay && (
                    <div className="text-right shrink-0">
                        <span className="text-[9.5px] font-mono uppercase tracking-[0.12em] text-[#78756d] block">
                            Inspected
                        </span>
                        <span className="font-mono text-[10px] text-[#55524b]">
                            {suite.lastInspectedDisplay}
                        </span>
                    </div>
                )}
            </div>

            {/* Inline Action Triggers */}
            <div className="grid grid-cols-2 gap-2 pt-1 print:hidden">
                <button
                    type="button"
                    onClick={() => onAssignStaff(suite)}
                    className="px-2.5 py-2 border border-[#ded9ce] bg-[#fcf9f4] text-[10px] font-mono uppercase tracking-[0.12em] text-[#1f1e1d] hover:border-[#1f1e1d] transition-colors"
                >
                    {suite.assignedStaffName ? 'Reassign Staff' : 'Assign Staff'}
                </button>

                <button
                    type="button"
                    onClick={() => onLaunchInspection(suite)}
                    className="px-2.5 py-2 bg-[#1f1e1d] text-[#fcf9f4] text-[10px] font-mono uppercase tracking-[0.12em] hover:bg-[#33312f] transition-colors"
                >
                    Inspection Sheet
                </button>

                {suite.priorityLabel !== 'RUSH_ARRIVAL' &&
                    suite.columnKey !== 'INSPECTED_READY' && (
                        <button
                            type="button"
                            onClick={() => onTriggerRush(suite)}
                            className="col-span-2 px-2.5 py-1.5 border border-[#9e3f3f]/30 bg-[#9e3f3f]/5 text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#9e3f3f] hover:bg-[#9e3f3f] hover:text-white transition-colors"
                        >
                            Flag Rush Protocol
                        </button>
                    )}
            </div>
        </article>
    );
}

export default HousekeepingSuiteCard;