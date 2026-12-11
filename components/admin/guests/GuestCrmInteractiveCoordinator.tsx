'use client';

import React, { useState, useEffect, useTransition } from 'react';
import {
    PatronRegistryTable,
    PatronRegistryRow,
} from './PatronRegistryTable';
import {
    PatronDossierInspector,
    PatronDossierDetail,
} from './PatronDossierInspector';
import { CuratedCellarAccessCard } from './CuratedCellarAccessCard';
import { logPatronNuanceAction } from '@/lib/admin/actions/guestCrmActions';

export interface GuestCrmInteractiveCoordinatorProps {
    rows: PatronRegistryRow[];
    detailsById: Record<string, PatronDossierDetail>;
    currentPage: number;
    totalPages: number;
    totalFilteredCount: number;
    sanctuaryName: string;
    imperialPatronsCount: number;
    sovereignPatronsCount: number;
}

export function GuestCrmInteractiveCoordinator({
    rows,
    detailsById,
    currentPage,
    totalPages,
    totalFilteredCount,
    sanctuaryName,
    imperialPatronsCount,
    sovereignPatronsCount,
}: GuestCrmInteractiveCoordinatorProps) {
    const [selectedPatronId, setSelectedPatronId] = useState<string | null>(
        rows[0]?.id ?? null
    );
    const [isPending, startTransition] = useTransition();

    useEffect(() => {
        if (rows.length === 0) {
            setSelectedPatronId(null);
            return;
        }
        const stillExists = rows.some(function (row) {
            return row.id === selectedPatronId;
        });
        if (!stillExists) {
            setSelectedPatronId(rows[0].id);
        }
    }, [rows, selectedPatronId]);

    const selectedDetail = selectedPatronId
        ? detailsById[selectedPatronId] ?? null
        : null;

    function handleLogNuance(patronId: string, nuanceNote: string) {
        startTransition(async () => {
            await logPatronNuanceAction(patronId, nuanceNote);
        });
    }

    return (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left 8 Columns: Registry Table & Cellar Access Card */}
            <div className="xl:col-span-8 space-y-6">
                <PatronRegistryTable
                    rows={rows}
                    selectedPatronId={selectedPatronId}
                    onSelectPatron={(id) => setSelectedPatronId(id)}
                    currentPage={currentPage}
                    totalPages={totalPages}
                    totalFilteredCount={totalFilteredCount}
                />

                <CuratedCellarAccessCard
                    sanctuaryName={sanctuaryName}
                    imperialPatronsCount={imperialPatronsCount}
                    sovereignPatronsCount={sovereignPatronsCount}
                />
            </div>

            {/* Right 4 Columns: Sticky Patron Dossier Inspector */}
            <div className="xl:col-span-4">
                <PatronDossierInspector
                    patron={selectedDetail}
                    onLogNuance={handleLogNuance}
                    isLoggingNuance={isPending}
                />
            </div>
        </div>
    );
}

export default GuestCrmInteractiveCoordinator;
