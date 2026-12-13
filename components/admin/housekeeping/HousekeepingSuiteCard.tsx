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
                label: 'URGENT VIP',
                className: 'bg-[#f8e7e7] text-[#9e3f3f] border-[#e8c5c5]',
            };
        case 'VIP_ARRIVAL':
            return {
                label: 'HIGH',
                className: 'bg-[#f6f3ee] text-[#55524b] border-[#e8e4dc]',
            };
        case 'MAINTENANCE':
            return {
                label: 'OUT OF ORDER',
                className: 'bg-[#f6f3ee] text-[#55524b] border-[#e8e4dc]',
            };
        case 'STANDARD':
        default:
            return {
                label: 'STANDARD',
                className: 'bg-[#f6f3ee] text-[#55524b] border-[#e8e4dc]',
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

    const isUrgent = suite.priorityLabel === 'RUSH_ARRIVAL';
    const isCleaning = suite.columnKey === 'CLEANING_IN_PROGRESS';
    const isReady = suite.columnKey === 'INSPECTED_READY';
    const isSpecial = suite.columnKey === 'SPECIAL_PROTOCOLS';
    const isInspectionRequested = isCleaning && clampedProgress >= 75;

    // Card outer border styling matching the reference columns
    const cardBorderClass = isUrgent
        ? 'border-[#e8e4dc] border-l-[3px] border-l-[#9e3f3f]'
        : isInspectionRequested
        ? 'border-[#bfa76f] shadow-[0_2px_12px_rgba(142,118,59,0.08)]'
        : 'border-[#e8e4dc] hover:border-[#bfa76f]';

    // Compact card layout for secondary Inspected & Ready suites
    if (isReady && !suite.arrivingGuestName && !suite.departingGuestName) {
        return (
            <article
                className={`bg-white border p-4 space-y-3 transition-colors ${cardBorderClass}`}
            >
                <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5">
                        <h3 className="font-serif text-xl text-[#1f1e1d] leading-tight">
                            Suite {suite.unitCode}
                        </h3>
                        <p className="text-[11px] text-[#6e6a63] line-clamp-1">
                            {suite.accommodationName}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => onLaunchInspection(suite)}
                        title="Open Inspection Sheet"
                        className="w-5 h-5 rounded-full bg-[#1f1e1d] text-[#fcf9f4] flex items-center justify-center text-[10px] shrink-0 hover:bg-[#33312f] transition-colors"
                    >
                        ✓
                    </button>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 text-[10.5px] font-mono text-[#6e6a63]">
                    <span>
                        Inspected{' '}
                        {suite.lastInspectedDisplay ||
                            suite.departingTimeDisplay ||
                            '11:45'}
                    </span>
                    <span className="uppercase tracking-[0.08em] text-[#1f1e1d]">
                        CLEAN &amp; SEALED
                    </span>
                </div>
            </article>
        );
    }

    return (
        <article
            className={`bg-white border p-4 space-y-3.5 transition-colors ${cardBorderClass}`}
        >
            {/* Top Eyebrow + Badge Row */}
            <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                    {isUrgent ? (
                        <div className="space-y-0.5">
                            <span className="block text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#9e3f3f] font-medium">
                                URGENT • VIP
                            </span>
                            {suite.arrivingTimeDisplay && (
                                <span className="block text-[9.5px] font-mono uppercase tracking-[0.12em] text-[#9e3f3f]">
                                    ARRIVAL {suite.arrivingTimeDisplay}
                                </span>
                            )}
                        </div>
                    ) : isInspectionRequested ? (
                        <span className="block text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#8e763b] font-medium">
                            ☆ INSPECTION REQUESTED
                        </span>
                    ) : isReady ? (
                        <span className="block text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#3f6a4f] font-medium">
                            ✓ READY FOR ARRIVAL
                        </span>
                    ) : isSpecial ? (
                        <span className="block text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#6e6a63]">
                            {suite.status.replace(/_/g, ' ')}
                        </span>
                    ) : (
                        <span className="block text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#6e6a63]">
                            {suite.floorLevel}
                            {suite.wing ? ` • ${suite.wing}` : ''}
                        </span>
                    )}

                    {/* Suite Title & Category */}
                    <h3 className="font-serif text-[22px] text-[#1f1e1d] leading-tight pt-0.5">
                        Suite {suite.unitCode}
                    </h3>
                    <p className="text-[11.5px] text-[#6e6a63] line-clamp-1">
                        {suite.accommodationName}
                    </p>
                </div>

                {/* Right-hand Status / Progress / Checkmark Badge */}
                {isCleaning ? (
                    <span
                        className={`px-2 py-0.5 text-[10px] font-mono border shrink-0 ${
                            clampedProgress >= 75
                                ? 'bg-[#f5ebd6] text-[#8e763b] border-[#e6d5b8]'
                                : 'bg-[#f6f3ee] text-[#55524b] border-[#e8e4dc]'
                        }`}
                    >
                        {clampedProgress}%
                    </span>
                ) : isReady ? (
                    <button
                        type="button"
                        onClick={() => onLaunchInspection(suite)}
                        title="Open Inspection Sheet"
                        className="w-5 h-5 rounded-full bg-[#8e763b] text-[#fcf9f4] flex items-center justify-center text-[10px] shrink-0 hover:bg-[#75612f] transition-colors"
                    >
                        ✓
                    </button>
                ) : (
                    <span
                        className={`px-2 py-0.5 text-[9.5px] font-mono uppercase tracking-widest border shrink-0 text-center leading-tight ${priorityBadge.className}`}
                    >
                        {priorityBadge.label}
                    </span>
                )}
            </div>

            {/* Cleaning Progress Bar & Note (Column 2) */}
            {isCleaning && (
                <div className="space-y-2">
                    <div className="w-full h-1 bg-[#f6f3ee] overflow-hidden">
                        <div
                            className={`h-full transition-all duration-300 ${
                                clampedProgress >= 75
                                    ? 'bg-[#8e763b]'
                                    : 'bg-[#d8ceb8]'
                            }`}
                            style={{ width: `${clampedProgress}%` }}
                        />
                    </div>
                    {suite.maintenanceReason && (
                        <p className="text-[11.5px] text-[#55524b] leading-relaxed">
                            {suite.maintenanceReason}
                        </p>
                    )}
                </div>
            )}

            {/* Inset Warm Sand Telemetry Box */}
            <div
                className={`p-3 space-y-1.5 text-[11px] ${
                    isReady && suite.arrivingGuestName
                        ? 'bg-[#f5ebd6]/65 border border-[#e6d5b8]'
                        : 'bg-[#f6f3ee] border border-[#e8e4dc]/70'
                }`}
            >
                {suite.departingGuestName && (
                    <div className="flex items-start justify-between gap-2">
                        <span className="text-[#6e6a63]">
                            {isUrgent ? 'Checkout Time' : 'Checked Out'}
                        </span>
                        <span className="text-[#1f1e1d] text-right font-mono text-[10.5px]">
                            {suite.departingTimeDisplay || '11:30 CEST'}
                        </span>
                    </div>
                )}

                <div className="flex items-start justify-between gap-2">
                    <span className="text-[#6e6a63]">
                        {isSpecial
                            ? 'Technician'
                            : isReady
                            ? 'Inspected by'
                            : 'Assigned Majordomo'}
                    </span>
                    <span
                        className={`text-right font-medium ${
                            suite.assignedStaffName
                                ? 'text-[#1f1e1d]'
                                : 'text-[#9e3f3f]'
                        }`}
                    >
                        {suite.assignedStaffName || 'Unassigned'}
                    </span>
                </div>

                {suite.arrivingGuestName && (
                    <div className="flex items-start justify-between gap-2">
                        <span className="text-[#6e6a63]">Next Guest</span>
                        <span className="text-[#8e763b] font-medium text-right">
                            {suite.arrivingGuestName}
                        </span>
                    </div>
                )}

                {isReady && suite.lastInspectedDisplay && (
                    <div className="flex items-start justify-between gap-2">
                        <span className="text-[#6e6a63]">Passed At</span>
                        <span className="font-mono text-[10.5px] text-[#1f1e1d] text-right">
                            {suite.lastInspectedDisplay}
                        </span>
                    </div>
                )}

                {typeof suite.targetTemperatureCelsius === 'number' && (
                    <div className="flex items-start justify-between gap-2">
                        <span className="text-[#6e6a63]">Climate Preset</span>
                        <span className="font-mono text-[10.5px] text-[#1f1e1d] text-right">
                            {suite.targetTemperatureCelsius.toFixed(1)}°C Ambient
                        </span>
                    </div>
                )}
            </div>

            {/* Maintenance / Engineering Log Note (Special Protocols) */}
            {suite.maintenanceFlag && suite.maintenanceReason && !isCleaning && (
                <div className="bg-[#f6f3ee] border border-[#e8e4dc] p-2.5 space-y-1">
                    <span className="block text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#55524b]">
                        ENGINEERING LOG NOTE
                    </span>
                    <p className="text-[11px] text-[#55524b] leading-snug">
                        {suite.maintenanceReason}
                    </p>
                </div>
            )}

            {/* Bottom Action Footer */}
            <div className="pt-1 border-t border-[#f0ece3] flex items-center justify-between gap-2 text-[11px] print:hidden">
                {!suite.assignedStaffName ? (
                    <button
                        type="button"
                        onClick={() => onAssignStaff(suite)}
                        className="w-full py-2 border border-[#ded9ce] bg-[#f6f3ee] text-[11px] text-[#1f1e1d] hover:border-[#1f1e1d] transition-colors"
                    >
                        Assign Staff Member
                    </button>
                ) : isInspectionRequested ? (
                    <button
                        type="button"
                        onClick={() => onLaunchInspection(suite)}
                        className="w-full flex items-center justify-between text-[#1f1e1d] hover:text-[#8e763b] transition-colors py-0.5"
                    >
                        <span>Launch Inspection Sheet</span>
                        <span className="font-mono">→</span>
                    </button>
                ) : isUrgent ? (
                    <>
                        <button
                            type="button"
                            onClick={() => onLaunchInspection(suite)}
                            className="text-[#6e6a63] hover:text-[#1f1e1d] transition-colors"
                        >
                            Linen Stripped
                        </button>
                        <button
                            type="button"
                            onClick={() => onTriggerRush(suite)}
                            className="text-[#9e3f3f] font-medium hover:underline"
                        >
                            Rush Protocol
                        </button>
                    </>
                ) : isReady ? (
                    <>
                        <span className="text-[#6e6a63]">Keycard Encoded</span>
                        <button
                            type="button"
                            onClick={() => onLaunchInspection(suite)}
                            className="text-[#1f1e1d] hover:text-[#8e763b] transition-colors"
                        >
                            Front Desk Released
                        </button>
                    </>
                ) : (
                    <>
                        <span className="text-[#6e6a63] truncate">
                            Staff: {suite.assignedStaffName}
                        </span>
                        <button
                            type="button"
                            onClick={() => onAssignStaff(suite)}
                            className="text-[#1f1e1d] hover:text-[#8e763b] transition-colors shrink-0"
                        >
                            Reassign
                        </button>
                    </>
                )}
            </div>
        </article>
    );
}

export default HousekeepingSuiteCard;
