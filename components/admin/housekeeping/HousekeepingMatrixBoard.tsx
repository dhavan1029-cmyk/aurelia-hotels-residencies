'use client';

import React from 'react';
import {
    HousekeepingSuiteCard,
    HousekeepingSuiteCardData,
    MatrixColumnKey,
} from './HousekeepingSuiteCard';

export interface HousekeepingMatrixBoardProps {
    suites: HousekeepingSuiteCardData[];
    onAssignStaff: (suite: HousekeepingSuiteCardData) => void;
    onLaunchInspection: (suite: HousekeepingSuiteCardData) => void;
    onTriggerRush: (suite: HousekeepingSuiteCardData) => void;
}

interface MatrixColumnConfig {
    key: MatrixColumnKey;
    title: string;
    subtitle: string;
    accentDotClass: string;
}

const MATRIX_COLUMNS: MatrixColumnConfig[] = [
    {
        key: 'AWAITING_DEPARTURE',
        title: 'Awaiting Departure',
        subtitle: 'Pending checkout & room release',
        accentDotClass: 'bg-[#b4653f]',
    },
    {
        key: 'CLEANING_IN_PROGRESS',
        title: 'Cleaning in Progress',
        subtitle: 'Active turnaround & touch-up',
        accentDotClass: 'bg-[#8e763b]',
    },
    {
        key: 'INSPECTED_READY',
        title: 'Inspected & Ready',
        subtitle: 'White-glove seal verified',
        accentDotClass: 'bg-[#3f6a4f]',
    },
    {
        key: 'SPECIAL_PROTOCOLS',
        title: 'Special Protocols',
        subtitle: 'Engineering & out-of-order',
        accentDotClass: 'bg-[#9e3f3f]',
    },
];


export const MOCK_HOUSEKEEPING_SUITES: HousekeepingSuiteCardData[] = [
    // 1. AWAITING_DEPARTURE — Urgent VIP Rush Arrival (Crimson left border + Rush Protocol)
    {
        id: 'mock_unit_301',
        unitCode: '301',
        floorLevel: 'Level III',
        wing: 'East Cliff',
        accommodationName: 'The Azure Master Ocean Suite',
        accommodationCategory: 'SUITE',
        status: 'DIRTY_CHECKOUT',
        columnKey: 'AWAITING_DEPARTURE',
        isOccupied: false,
        maintenanceFlag: false,
        maintenanceReason: null,
        lastInspectedDisplay: null,
        assignedStaffId: 'staff_matteo_01',
        assignedStaffName: 'Matteo Moretti',
        assignedStaffRole: 'Senior Majordomo',
        progressPercent: 15,
        priorityLabel: 'RUSH_ARRIVAL',
        departingGuestName: 'Lord Julian Sterling',
        departingTimeDisplay: '11:30 CEST',
        arrivingGuestName: 'Duchess Elena Rossi',
        arrivingTimeDisplay: '14:00 CEST',
        targetTemperatureCelsius: 20.5,
    },

    // 2. AWAITING_DEPARTURE — Standard Unassigned (Shows "Unassigned" + full-width Assign button)
    {
        id: 'mock_unit_204',
        unitCode: '204',
        floorLevel: 'Level II',
        wing: 'Lemon Grove',
        accommodationName: 'Garden Pavilion & Solarium',
        accommodationCategory: 'PAVILION',
        status: 'DIRTY_CHECKOUT',
        columnKey: 'AWAITING_DEPARTURE',
        isOccupied: false,
        maintenanceFlag: false,
        maintenanceReason: null,
        lastInspectedDisplay: null,
        assignedStaffId: null,
        assignedStaffName: null,
        assignedStaffRole: null,
        progressPercent: 0,
        priorityLabel: 'STANDARD',
        departingGuestName: 'Marcus Vance',
        departingTimeDisplay: '12:00 CEST',
        arrivingGuestName: null,
        arrivingTimeDisplay: null,
        targetTemperatureCelsius: 21.0,
    },

    // 3. CLEANING_IN_PROGRESS — Active Clean (<75%, standard progress bar)
    {
        id: 'mock_unit_402',
        unitCode: '402',
        floorLevel: 'Level IV',
        wing: 'West Cliff',
        accommodationName: 'The Azure Master Ocean Suite',
        accommodationCategory: 'SUITE',
        status: 'CLEANING_IN_PROGRESS',
        columnKey: 'CLEANING_IN_PROGRESS',
        isOccupied: false,
        maintenanceFlag: false,
        maintenanceReason: 'Bellora unbleached linen pressed; travertine plunge pool refilling.',
        lastInspectedDisplay: null,
        assignedStaffId: 'staff_sofia_03',
        assignedStaffName: 'Sofia Conti',
        assignedStaffRole: 'Lead Housekeeper',
        progressPercent: 45,
        priorityLabel: 'VIP_ARRIVAL',
        departingGuestName: null,
        departingTimeDisplay: null,
        arrivingGuestName: 'Charles Oliveira',
        arrivingTimeDisplay: '15:00 CEST',
        targetTemperatureCelsius: 19.5,
    },

    // 4. CLEANING_IN_PROGRESS — Inspection Requested (>=75%, gold border + Launch Inspection Sheet)
    {
        id: 'mock_unit_villa_1',
        unitCode: 'I',
        floorLevel: 'Level I',
        wing: 'South Promontory',
        accommodationName: 'Villa Monolith Limestone Haven',
        accommodationCategory: 'VILLA',
        status: 'CLEANING_IN_PROGRESS',
        columnKey: 'CLEANING_IN_PROGRESS',
        isOccupied: false,
        maintenanceFlag: false,
        maintenanceReason: 'Hammam steam calibration complete; awaiting final olfactory seal.',
        lastInspectedDisplay: null,
        assignedStaffId: 'staff_evelina_02',
        assignedStaffName: 'Evelina Castiglione',
        assignedStaffRole: 'Sommelier & Majordomo',
        progressPercent: 85,
        priorityLabel: 'VIP_ARRIVAL',
        departingGuestName: null,
        departingTimeDisplay: null,
        arrivingGuestName: 'Aurelia Sovereign Patron',
        arrivingTimeDisplay: '16:00 CEST',
        targetTemperatureCelsius: 19.0,
    },

    // 5. INSPECTED_READY — With Arriving Guest (Warm sand/gold inset telemetry + ✓ READY FOR ARRIVAL)
    {
        id: 'mock_unit_105',
        unitCode: '105',
        floorLevel: 'Level I',
        wing: 'East Cliff',
        accommodationName: 'Cliffside Terrace Sanctuary',
        accommodationCategory: 'SUITE',
        status: 'CLEAN_INSPECTED',
        columnKey: 'INSPECTED_READY',
        isOccupied: false,
        maintenanceFlag: false,
        maintenanceReason: null,
        lastInspectedDisplay: '12:15 CEST',
        assignedStaffId: 'staff_matteo_01',
        assignedStaffName: 'Matteo Moretti',
        assignedStaffRole: 'Senior Majordomo',
        progressPercent: 100,
        priorityLabel: 'VIP_ARRIVAL',
        departingGuestName: null,
        departingTimeDisplay: null,
        arrivingGuestName: 'Claire Beaumont',
        arrivingTimeDisplay: '15:30 CEST',
        targetTemperatureCelsius: 20.0,
    },

    // 6. INSPECTED_READY — Vacant Compact Card (Renders compact CLEAN & SEALED card)
    {
        id: 'mock_unit_108',
        unitCode: '108',
        floorLevel: 'Level I',
        wing: 'East Cliff',
        accommodationName: 'Cliffside Terrace Sanctuary',
        accommodationCategory: 'SUITE',
        status: 'CLEAN_INSPECTED',
        columnKey: 'INSPECTED_READY',
        isOccupied: false,
        maintenanceFlag: false,
        maintenanceReason: null,
        lastInspectedDisplay: '11:45',
        assignedStaffId: 'staff_sofia_03',
        assignedStaffName: 'Sofia Conti',
        assignedStaffRole: 'Lead Housekeeper',
        progressPercent: 100,
        priorityLabel: 'STANDARD',
        departingGuestName: null,
        departingTimeDisplay: null,
        arrivingGuestName: null,
        arrivingTimeDisplay: null,
        targetTemperatureCelsius: null,
    },

    // 7. SPECIAL_PROTOCOLS — Engineering / Out of Order
    {
        id: 'mock_unit_202',
        unitCode: '202',
        floorLevel: 'Level II',
        wing: 'West Cliff',
        accommodationName: 'The Azure Master Ocean Suite',
        accommodationCategory: 'SUITE',
        status: 'OUT_OF_ORDER',
        columnKey: 'SPECIAL_PROTOCOLS',
        isOccupied: false,
        maintenanceFlag: true,
        maintenanceReason: 'Recalibrating acoustic glass seals and cold-atomization diffuser.',
        lastInspectedDisplay: null,
        assignedStaffId: 'staff_luca_04',
        assignedStaffName: 'Luca Ferretti',
        assignedStaffRole: 'Chief Engineer',
        progressPercent: 0,
        priorityLabel: 'MAINTENANCE',
        departingGuestName: null,
        departingTimeDisplay: null,
        arrivingGuestName: null,
        arrivingTimeDisplay: null,
        targetTemperatureCelsius: 18.5,
    },
];


export function HousekeepingMatrixBoard({
    suites,
    onAssignStaff,
    onLaunchInspection,
    onTriggerRush,
}: HousekeepingMatrixBoardProps) {
    return (
        <section
            aria-label="4-Column Turnaround Matrix"
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 items-start"
        >
            {MATRIX_COLUMNS.map(function (column) {
                const columnSuites = suites.filter(function (s) {
                    return s.columnKey === column.key;
                });

                return (
                    <div
                        key={column.key}
                        className="bg-[#fcf9f4] border border-[#e8e4dc] flex flex-col min-h-105"
                    >
                        {/* Column Header */}
                        <header className="p-4 bg-[#fcf9f4] border-b border-[#e8e4dc] flex items-start justify-between gap-3">
                            <div className="space-y-0.5">
                                <div className="flex items-center gap-2">
                                    <span
                                        className={`w-2 h-2 rounded-full ${column.accentDotClass}`}
                                    />
                                    <h2 className="font-serif text-base text-[#1f1e1d]">
                                        {column.title}
                                    </h2>
                                </div>
                                <p className="text-[10.5px] text-[#78756d]">
                                    {column.subtitle}
                                </p>
                            </div>

                            <span className="px-2 py-0.5 bg-[#f6f3ee] border border-[#ded9ce] text-[10px] font-mono text-[#1f1e1d]">
                                {columnSuites.length}
                            </span>
                        </header>

                        {/* Column Cards */}
                        <div className="p-3 space-y-3 flex-1">
                            {/* {columnSuites.length === 0 ? (
                                <div className="border border-dashed border-[#ded9ce] bg-[#fcf9f4]/60 p-6 text-center">
                                    <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                                        No Suites in Queue
                                    </p>
                                </div>
                            ) : (
                                columnSuites.map(function (suite) {
                                    return (
                                        <HousekeepingSuiteCard
                                            key={suite.id}
                                            suite={suite}
                                            onAssignStaff={onAssignStaff}
                                            onLaunchInspection={onLaunchInspection}
                                            onTriggerRush={onTriggerRush}
                                        />
                                    );
                                })
                            )} */}

                            {MOCK_HOUSEKEEPING_SUITES.map((suite) => (
                                <HousekeepingSuiteCard
                                    key={suite.id}
                                    suite={suite}
                                    onAssignStaff={(s) => console.log('Assign:', s.unitCode)}
                                    onLaunchInspection={(s) => console.log('Inspect:', s.unitCode)}
                                    onTriggerRush={(s) => console.log('Rush:', s.unitCode)}
                                />
                            ))}
                        </div>
                    </div>
                );
            })}
        </section>
    );
}

export default HousekeepingMatrixBoard;
