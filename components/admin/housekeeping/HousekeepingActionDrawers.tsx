'use client';

import React, { useState, useTransition } from 'react';
import { HousekeepingSuiteCardData } from './HousekeepingSuiteCard';
import { StaffFilterOption } from './HousekeepingFilterBar';
import {
    assignHousekeepingStaffAction,
    updateRoomInspectionAction,
} from '@/lib/admin/actions/housekeepingActions';
import { HousekeepingStatus } from '@/app/generated/prisma/client';

export interface StaffAssignmentModalProps {
    suite: HousekeepingSuiteCardData | null;
    staffOptions: StaffFilterOption[];
    onClose: () => void;
}

export function StaffAssignmentModal({
    suite,
    staffOptions,
    onClose,
}: StaffAssignmentModalProps) {
    const [selectedStaffId, setSelectedStaffId] = useState<string>(
        suite?.assignedStaffId || ''
    );
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();

    if (!suite) return null;

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!suite) return;
        setErrorMessage(null);

        startTransition(async () => {
            const res = await assignHousekeepingStaffAction(
                suite.id,
                selectedStaffId || null
            );

            if (!res.success) {
                setErrorMessage(res.message);
                return;
            }

            onClose();
        });
    }

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="assign-staff-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1f1e1d]/60 p-4"
        >
            <div className="w-full max-w-md bg-[#fcf9f4] border border-[#e8e4dc] shadow-xl">
                <header className="p-5 border-b border-[#e8e4dc] flex items-start justify-between gap-4">
                    <div className="space-y-1">
                        <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#8e763b]">
                            Suite {suite.unitCode} • {suite.floorLevel}
                        </span>
                        <h2
                            id="assign-staff-modal-title"
                            className="font-serif text-xl text-[#1f1e1d]"
                        >
                            Assign Housekeeping Staff
                        </h2>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isPending}
                        className="text-xs font-mono uppercase tracking-[0.12em] text-[#78756d] hover:text-[#1f1e1d]"
                    >
                        Close
                    </button>
                </header>

                <form onSubmit={handleSubmit} className="p-5 space-y-5">
                    <div className="space-y-2">
                        <label
                            htmlFor="modal-staff-select"
                            className="block text-[10px] font-mono uppercase tracking-[0.14em] text-[#55524b]"
                        >
                            Select Majordomo / Attendant
                        </label>
                        <select
                            id="modal-staff-select"
                            value={selectedStaffId}
                            onChange={(e) => setSelectedStaffId(e.target.value)}
                            disabled={isPending}
                            className="w-full bg-white border border-[#ded9ce] px-3 py-2.5 text-xs text-[#1f1e1d] focus:outline-none focus:border-[#1f1e1d]"
                        >
                            <option value="">Unassigned</option>
                            {staffOptions.map(function (staff) {
                                return (
                                    <option key={staff.id} value={staff.id}>
                                        {staff.name} — {staff.role}
                                    </option>
                                );
                            })}
                        </select>
                    </div>

                    {errorMessage && (
                        <p className="text-xs text-[#9e3f3f] bg-[#9e3f3f]/5 border border-[#9e3f3f]/25 p-2.5">
                            {errorMessage}
                        </p>
                    )}

                    <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#e8e4dc]">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isPending}
                            className="px-4 py-2 border border-[#ded9ce] bg-white text-[10.5px] font-mono uppercase tracking-[0.14em] text-[#55524b] hover:border-[#1f1e1d]"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isPending}
                            className="px-5 py-2 bg-[#1f1e1d] text-[#fcf9f4] text-[10.5px] font-mono uppercase tracking-[0.14em] hover:bg-[#33312f] disabled:opacity-60"
                        >
                            {isPending ? 'Saving...' : 'Confirm Assignment'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export interface InspectionSheetDrawerProps {
    suite: HousekeepingSuiteCardData | null;
    onClose: () => void;
}

const INSPECTION_CHECKLIST_ITEMS = [
    {
        id: 'linens',
        label: 'Unbleached Belgian Linen & Pillow Architecture',
    },
    {
        id: 'olfactory',
        label: 'Signature Olfactory Atomization & Air Purity',
    },
    {
        id: 'climate',
        label: 'Acoustic & Thermal Calibration Verified',
    },
    {
        id: 'travertine',
        label: 'Travertine Bath & Mineral Provisions Restocked',
    },
    {
        id: 'folio',
        label: 'Welcome Dossier & Keycard Sync Confirmed',
    },
];

export function InspectionSheetDrawer({
    suite,
    onClose,
}: InspectionSheetDrawerProps) {
    const isAlreadyInspected =
        suite?.status === 'CLEAN_INSPECTED' ||
        suite?.status === 'INSPECTED_READY';

    const [status, setStatus] = useState<HousekeepingStatus>(
        (suite?.status as HousekeepingStatus) || 'CLEAN_INSPECTED'
    );
    const [maintenanceFlag, setMaintenanceFlag] = useState<boolean>(
        suite?.maintenanceFlag || false
    );
    const [maintenanceReason, setMaintenanceReason] = useState<string>(
        suite?.maintenanceReason || ''
    );
    const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({
        linens: isAlreadyInspected,
        olfactory: isAlreadyInspected,
        climate: isAlreadyInspected,
        travertine: isAlreadyInspected,
        folio: isAlreadyInspected,
    });
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();

    if (!suite) return null;

    function toggleChecklistItem(id: string) {
        setCheckedItems(function (prev) {
            return { ...prev, [id]: !prev[id] };
        });
    }

    function handleSaveInspection(e: React.FormEvent) {
        e.preventDefault();
        if (!suite) return;
        setErrorMessage(null);

        startTransition(async () => {
            const res = await updateRoomInspectionAction({
                roomUnitId: suite.id,
                status,
                maintenanceFlag,
                maintenanceReason: maintenanceFlag ? maintenanceReason : null,
                markInspectedNow:
                    status === 'CLEAN_INSPECTED'
            });

            if (!res.success) {
                setErrorMessage(res.message);
                return;
            }

            onClose();
        });
    }

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="inspection-drawer-title"
            className="fixed inset-0 z-50 flex justify-end bg-[#1f1e1d]/60"
        >
            <div className="w-full max-w-lg bg-[#fcf9f4] border-l border-[#e8e4dc] h-full flex flex-col justify-between overflow-y-auto">
                <div>
                    {/* Drawer Header */}
                    <header className="p-6 bg-white border-b border-[#e8e4dc] flex items-start justify-between gap-4">
                        <div className="space-y-1">
                            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#8e763b]">
                                White-Glove Inspection Sheet
                            </span>
                            <h2
                                id="inspection-drawer-title"
                                className="font-serif text-2xl text-[#1f1e1d]"
                            >
                                Suite {suite.unitCode} — {suite.accommodationName}
                            </h2>
                            <p className="text-xs text-[#78756d]">
                                {suite.floorLevel}
                                {suite.wing ? ` • ${suite.wing}` : ''} • Assigned:{' '}
                                {suite.assignedStaffName || 'Unassigned'}
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isPending}
                            className="text-xs font-mono uppercase tracking-[0.12em] text-[#78756d] hover:text-[#1f1e1d]"
                        >
                            Close
                        </button>
                    </header>

                    <form
                        id="inspection-sheet-form"
                        onSubmit={handleSaveInspection}
                        className="p-6 space-y-6"
                    >
                        {/* 5-Point White-Glove Checklist */}
                        <div className="space-y-3">
                            <span className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#78756d]">
                                5-Point Sanctuary Readiness Protocol
                            </span>
                            <div className="space-y-2">
                                {INSPECTION_CHECKLIST_ITEMS.map(function (item) {
                                    const isChecked = !!checkedItems[item.id];
                                    return (
                                        <label
                                            key={item.id}
                                            className="flex items-center gap-3 p-3 bg-white border border-[#e8e4dc] cursor-pointer hover:border-[#bfa76f] transition-colors"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={isChecked}
                                                onChange={() => toggleChecklistItem(item.id)}
                                                className="h-4 w-4 accent-[#1f1e1d]"
                                            />
                                            <span className="text-xs text-[#1f1e1d]">
                                                {item.label}
                                            </span>
                                        </label>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Housekeeping Status Selector */}
                        <div className="space-y-2">
                            <label
                                htmlFor="inspection-status-select"
                                className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#78756d]"
                            >
                                Housekeeping Status
                            </label>
                            <select
                                id="inspection-status-select"
                                value={status}
                                onChange={(e) =>
                                    setStatus(e.target.value as HousekeepingStatus)
                                }
                                disabled={isPending}
                                className="w-full bg-white border border-[#ded9ce] px-3 py-2.5 text-xs text-[#1f1e1d] focus:outline-none focus:border-[#1f1e1d]"
                            >
                                <option value="DIRTY">
                                    Dirty / Awaiting Turnaround
                                </option>
                                <option value="CLEANING_IN_PROGRESS">
                                    Cleaning in Progress
                                </option>
                                <option value="CLEAN_UNINSPECTED">
                                    Clean &amp; Uninspected (Awaiting Sign-Off)
                                </option>
                                <option value="CLEAN_INSPECTED">
                                    Clean &amp; Inspected
                                </option>
                                <option value="INSPECTED_READY">
                                    Inspected &amp; Ready for Arrival
                                </option>
                                <option value="DO_NOT_DISTURB">
                                    Do Not Disturb (Occupied / Privacy)
                                </option>
                                <option value="OUT_OF_ORDER">
                                    Out of Order (Engineering)
                                </option>
                            </select>
                        </div>

                        {/* Engineering / Special Protocol Flag */}
                        <div className="p-4 bg-white border border-[#e8e4dc] space-y-3">
                            <label className="flex items-center gap-3 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={maintenanceFlag}
                                    onChange={(e) => setMaintenanceFlag(e.target.checked)}
                                    disabled={isPending}
                                    className="h-4 w-4 accent-[#9e3f3f]"
                                />
                                <span className="text-xs font-medium text-[#1f1e1d]">
                                    Flag Special Protocol / Engineering Log
                                </span>
                            </label>

                            {maintenanceFlag && (
                                <textarea
                                    rows={3}
                                    value={maintenanceReason}
                                    onChange={(e) => setMaintenanceReason(e.target.value)}
                                    placeholder="Describe engineering issue, rush arrival note, or special staging..."
                                    disabled={isPending}
                                    className="w-full bg-[#fcf9f4] border border-[#ded9ce] p-3 text-xs text-[#1f1e1d] focus:outline-none focus:border-[#1f1e1d]"
                                />
                            )}
                        </div>

                        {errorMessage && (
                            <p className="text-xs text-[#9e3f3f] bg-[#9e3f3f]/5 border border-[#9e3f3f]/25 p-3">
                                {errorMessage}
                            </p>
                        )}
                    </form>
                </div>

                {/* Drawer Footer */}
                <footer className="p-6 bg-white border-t border-[#e8e4dc] flex items-center justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isPending}
                        className="px-4 py-2.5 border border-[#ded9ce] bg-white text-[10.5px] font-mono uppercase tracking-[0.14em] text-[#55524b] hover:border-[#1f1e1d]"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        form="inspection-sheet-form"
                        disabled={isPending}
                        className="px-5 py-2.5 bg-[#1f1e1d] text-[#fcf9f4] text-[10.5px] font-mono uppercase tracking-[0.14em] hover:bg-[#33312f] disabled:opacity-60"
                    >
                        {isPending ? 'Signing Off...' : 'Sign Off & Update Suite'}
                    </button>
                </footer>
            </div>
        </div>
    );
}
