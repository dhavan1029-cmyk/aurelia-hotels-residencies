'use client';

import React, { useState } from 'react';
import {
    PricingMatrixTable,
    PricingMatrixRow,
    HeatmapDayColumn,
} from './PricingMatrixTable';
import {
    RateOverrideDrawer,
    RateOverridePayload,
    RateOverrideActionResult,
} from './RateOverrideDrawer';
import type { HorizonWindowMode } from './PricingFilterBar';

export interface PricingInteractiveCoordinatorProps {
    rows: PricingMatrixRow[];
    days: HeatmapDayColumn[];
    horizon: HorizonWindowMode;
    onSaveOverride: (
        payload: RateOverridePayload
    ) => Promise<RateOverrideActionResult>;
}

export function PricingInteractiveCoordinator({
    rows,
    days,
    horizon,
    onSaveOverride,
}: PricingInteractiveCoordinatorProps) {
    const [selectedRow, setSelectedRow] = useState<PricingMatrixRow | null>(null);

    return (
        <>
            <PricingMatrixTable
                rows={rows}
                days={days}
                horizon={horizon}
                selectedCategoryId={selectedRow?.id ?? null}
                onSelectRow={(row) => setSelectedRow(row)}
            />

            <RateOverrideDrawer
                row={selectedRow}
                onClose={() => setSelectedRow(null)}
                onSave={onSaveOverride}
            />
        </>
    );
}

export default PricingInteractiveCoordinator;

