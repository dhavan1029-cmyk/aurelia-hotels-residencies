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
                        className="bg-[#f6f3ee] border border-[#e8e4dc] flex flex-col min-h-105"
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
                            {columnSuites.length === 0 ? (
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
                            )}
                        </div>
                    </div>
                );
            })}
        </section>
    );
}

export default HousekeepingMatrixBoard;
