'use client';

import React, { useState, useEffect } from 'react';
import {
    DateRangeCalendar,
    formatDateDisplay,
} from '@/components/ui/DateRangeCalendar';
import type { BookedDateRange } from '@/lib/utils/availability';
import { SingleDateCalendar } from '@/components/ui/SingleDateCalendar';

export type ManualReservationType =
    | 'ACCOMMODATION'
    | 'EXPERIENCE'
    | 'DINING_RESERVATION';

export interface ManualReservationDailySlot {
    id: string;
    label: string;
    time?: string;
    maxCapacity?: number;
    maxBookings?: number;
}

export interface ManualReservationRoomOption {
    id: string;
    unitCode: string;
    housekeepingStatus: string;
    bookedRanges?: BookedDateRange[];
}

export interface ManualReservationCategoryOption {
    id: string;
    name: string;
    basePriceNightly: number;
    currency: string;
    roomUnits: ManualReservationRoomOption[];
    bookedRanges?: BookedDateRange[];
}

export interface ManualReservationExperienceOption {
    id: string;
    title: string;
    pricePerPerson: number;
    currency: string;
    maxPartySize: number;
    operatingDays?: number[];
    dailySlots?: ManualReservationDailySlot[];
    slotBookingsByDate?: Record<string, Record<string, number>>;
    fullyBookedDates?: string[];
}

export interface ManualReservationDiningOption {
    id: string;
    name: string;
    tastingMenuPrice: number;
    currency: string;
    maxPartySize: number;
    operatingDays?: number[];
    dailySlots?: ManualReservationDailySlot[];
    slotBookingsByDate?: Record<string, Record<string, number>>;
    fullyBookedDates?: string[];
}


export interface ManualReservationSanctuaryOption {
    id: string;
    name: string;
    code: string;
    categories: ManualReservationCategoryOption[];
    experiences?: ManualReservationExperienceOption[];
    diningVenues?: ManualReservationDiningOption[];
}

function getTodayIso(): string {
    return new Date().toISOString().slice(0, 10);
}

export interface ManualReservationAllocationSectionProps {
    bookingType: ManualReservationType;
    onBookingTypeChange: (nextType: ManualReservationType) => void;
    sanctuaries: ManualReservationSanctuaryOption[];
    sanctuaryId: string;
    onSanctuaryChange: (nextId: string) => void;
    categories: ManualReservationCategoryOption[];
    categoryId: string;
    onCategoryChange: (nextCatId: string) => void;
    roomUnits: ManualReservationRoomOption[];
    roomUnitId: string;
    onRoomUnitChange: (nextUnitId: string) => void;
    experiences: ManualReservationExperienceOption[];
    experienceId: string;
    onExperienceChange: (nextExpId: string) => void;
    diningVenues: ManualReservationDiningOption[];
    diningVenueId: string;
    onDiningVenueChange: (nextDinId: string) => void;
    checkInDate: string;
    checkOutDate: string;
    nightsCount: number;
    isCalendarOpen: boolean;
    onToggleCalendar: () => void;
    onCloseCalendar: () => void;
    onApplyDates: (range: { checkIn: string; checkOut: string }) => void;
    scheduledDate: string;
    onScheduledDateChange: (nextDate: string) => void;
    scheduledTime: string;
    onScheduledTimeChange: (nextTime: string) => void;
    partySize: number;
    onPartySizeChange: (nextSize: number) => void;
}

export function ManualReservationAllocationSection({
    bookingType,
    onBookingTypeChange,
    sanctuaries,
    sanctuaryId,
    onSanctuaryChange,
    categories,
    categoryId,
    onCategoryChange,
    roomUnits,
    roomUnitId,
    onRoomUnitChange,
    experiences,
    experienceId,
    onExperienceChange,
    diningVenues,
    diningVenueId,
    onDiningVenueChange,
    checkInDate,
    checkOutDate,
    nightsCount,
    isCalendarOpen,
    onToggleCalendar,
    onCloseCalendar,
    onApplyDates,
    scheduledDate,
    onScheduledDateChange,
    scheduledTime,
    onScheduledTimeChange,
    partySize,
    onPartySizeChange,
}: ManualReservationAllocationSectionProps) {
    const [isSingleCalendarOpen, setIsSingleCalendarOpen] = useState(false);

    const activeExp = experiences.find((e) => e.id === experienceId);
    const activeDin = diningVenues.find((d) => d.id === diningVenueId);
    const maxParty =
        bookingType === 'EXPERIENCE'
            ? activeExp?.maxPartySize ?? 6
            : activeDin?.maxPartySize ?? 8;

    const activeUnit = roomUnits.find((u) => u.id === roomUnitId);
    const activeCategory = categories.find((c) => c.id === categoryId);
    const activeBookedRanges = roomUnitId
        ? activeUnit?.bookedRanges ?? []
        : activeCategory?.bookedRanges ?? [];

    const activeOperatingDays =
        bookingType === 'EXPERIENCE'
            ? activeExp?.operatingDays
            : activeDin?.operatingDays;

    const activeFullyBookedDates =
        bookingType === 'EXPERIENCE'
            ? activeExp?.fullyBookedDates ?? []
            : activeDin?.fullyBookedDates ?? [];
    
    const activeDailySlots =
        bookingType === 'EXPERIENCE'
            ? activeExp?.dailySlots ?? []
            : activeDin?.dailySlots ?? [];

    const activeSlotBookingsByDate =
        bookingType === 'EXPERIENCE'
            ? activeExp?.slotBookingsByDate ?? {}
            : activeDin?.slotBookingsByDate ?? {};

     useEffect(() => {
        if (activeDailySlots.length === 0) return;

        const isSlotFull = (slotValue: string) => {
            const slot = activeDailySlots.find(
                (s) => (s.time || s.id) === slotValue
            );
            if (!slot) return true;
            const capacity = slot.maxCapacity ?? slot.maxBookings ?? 1;
            const bookedCount = scheduledDate
                ? (activeSlotBookingsByDate[scheduledDate]?.[slot.id] ??
                   (slot.time
                       ? activeSlotBookingsByDate[scheduledDate]?.[slot.time]
                       : 0) ??
                   0)
                : 0;
            return bookedCount >= capacity;
        };



        if (!scheduledTime || isSlotFull(scheduledTime)) {
            const firstAvailable = activeDailySlots.find(
                (s) => !isSlotFull(s.time || s.id)
            );
            onScheduledTimeChange(
                firstAvailable ? firstAvailable.time || firstAvailable.id : ''
            );
        }
    }, [
        scheduledDate,
        activeDailySlots,
        activeSlotBookingsByDate,
        scheduledTime,
        onScheduledTimeChange,
    ]);
    // console.log(scheduledTime);

    return (
        <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#e8e4dc] pb-2">
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#8e763b]">
                    01. Sanctuary &amp; Allocation
                </span>
                <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#9b958c]">
                    {bookingType === 'ACCOMMODATION'
                        ? 'Suite'
                        : bookingType === 'EXPERIENCE'
                          ? 'Experience'
                          : 'Dining'}
                </span>
            </div>

            {/* Reservation Type Switcher */}
            <div className="space-y-1.5">
                <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                    Reservation Type
                </label>
                <div className="grid grid-cols-3 gap-2">
                    {(
                        [
                            { id: 'ACCOMMODATION', label: 'Suite Stay' },
                            { id: 'EXPERIENCE', label: 'Experience' },
                            { id: 'DINING_RESERVATION', label: 'Dining' },
                        ] as const
                    ).map((tab) => {
                        const isActive = bookingType === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => {
                                    setIsSingleCalendarOpen(false);
                                    onBookingTypeChange(tab.id);
                                }}
                                className={`py-2 px-2 text-[10px] font-mono uppercase tracking-[0.14em] border transition-colors ${
                                    isActive
                                        ? 'bg-[#1f1e1d] text-[#fcf9f4] border-[#1f1e1d]'
                                        : 'bg-white text-[#6e6a63] border-[#e8e4dc] hover:border-[#8e763b]'
                                }`}
                            >
                                {tab.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="space-y-1.5">
                <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                    Sanctuary
                </label>
                <select
                    value={sanctuaryId}
                    onChange={(e) => onSanctuaryChange(e.target.value)}
                    className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] focus:outline-none focus:border-[#8e763b]"
                >
                    {sanctuaries.map((s) => (
                        <option key={s.id} value={s.id}>
                            {s.name} ({s.code})
                        </option>
                    ))}
                </select>
            </div>

            {bookingType === 'ACCOMMODATION' ? (
                <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                Accommodation Category
                            </label>
                            <select
                                value={categoryId}
                                onChange={(e) => onCategoryChange(e.target.value)}
                                className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] focus:outline-none focus:border-[#8e763b]"
                            >
                                {categories.map((cat) => (
                                    <option key={cat.id} value={cat.id}>
                                        {cat.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                Room Unit
                            </label>
                            <select
                                value={roomUnitId}
                                onChange={(e) => onRoomUnitChange(e.target.value)}
                                className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] focus:outline-none focus:border-[#8e763b]"
                            >
                                <option value="">Auto-assign at check-in</option>
                                {roomUnits.map((unit) => (
                                    <option key={unit.id} value={unit.id}>
                                        Suite {unit.unitCode} &bull;{' '}
                                        {unit.housekeepingStatus}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Stay Dates Selector */}
                    <div className="relative space-y-1.5">
                        <div className="flex items-center justify-between">
                            <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                Stay Dates
                            </label>
                            <span className="px-1.5 py-0.5 text-[9px] font-mono uppercase tracking-[0.14em] bg-[#f6f3ee] text-[#8e763b] border border-[#e8e4dc]">
                                {nightsCount} {nightsCount === 1 ? 'Night' : 'Nights'}
                            </span>
                        </div>

                        <button
                            type="button"
                            onClick={onToggleCalendar}
                            className="w-full grid grid-cols-2 bg-white border border-[#e8e4dc] hover:border-[#8e763b] transition-colors text-left cursor-pointer"
                        >
                            <div className="px-3 py-2.5 border-r border-[#e8e4dc]">
                                <span className="block text-[9px] font-mono uppercase tracking-[0.16em] text-[#8e763b]">
                                    Check-In
                                </span>
                                <span className="block text-xs font-mono text-[#1f1e1d] mt-0.5">
                                    {formatDateDisplay(checkInDate)}
                                </span>
                            </div>
                            <div className="px-3 py-2.5">
                                <span className="block text-[9px] font-mono uppercase tracking-[0.16em] text-[#8e763b]">
                                    Check-Out
                                </span>
                                <span className="block text-xs font-mono text-[#1f1e1d] mt-0.5">
                                    {formatDateDisplay(checkOutDate)}
                                </span>
                            </div>
                        </button>

                        {isCalendarOpen && (
                            <div className="mt-2 flex justify-center">
                                <DateRangeCalendar
                                    isOpen={isCalendarOpen}
                                    onClose={onCloseCalendar}
                                    checkIn={checkInDate}
                                    checkOut={checkOutDate}
                                    onApplyDates={onApplyDates}
                                    bookedRanges={activeBookedRanges}
                                    compact
                                />
                            </div>
                        )}
                    </div>
                </>
            ) : (
                <>
                    <div className="space-y-1.5">
                        <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                            {bookingType === 'EXPERIENCE'
                                ? 'Curated Experience'
                                : 'Dining Venue'}
                        </label>
                        {bookingType === 'EXPERIENCE' ? (
                            <select
                                value={experienceId}
                                onChange={(e) => onExperienceChange(e.target.value)}
                                className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] focus:outline-none focus:border-[#8e763b]"
                            >
                                {experiences.length === 0 ? (
                                    <option value="">No experiences available</option>
                                ) : (
                                    experiences.map((exp) => (
                                        <option key={exp.id} value={exp.id}>
                                            {exp.title}
                                        </option>
                                    ))
                                )}
                            </select>
                        ) : (
                            <select
                                value={diningVenueId}
                                onChange={(e) => onDiningVenueChange(e.target.value)}
                                className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] focus:outline-none focus:border-[#8e763b]"
                            >
                                {diningVenues.length === 0 ? (
                                    <option value="">No dining venues available</option>
                                ) : (
                                    diningVenues.map((din) => (
                                        <option key={din.id} value={din.id}>
                                            {din.name}
                                        </option>
                                    ))
                                )}
                            </select>
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="relative space-y-1.5">
                            <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                Date
                            </label>
                            <button
                                type="button"
                                onClick={() =>
                                    setIsSingleCalendarOpen((prev) => !prev)
                                }
                                className="w-full bg-white border border-[#e8e4dc] hover:border-[#8e763b] px-3 py-2.5 text-xs font-mono text-[#1f1e1d] text-left transition-colors cursor-pointer"
                            >
                                {formatDateDisplay(scheduledDate)}
                            </button>

                            {isSingleCalendarOpen && (
                                <div className="absolute left-0 top-full mt-2 z-30">
                                    <SingleDateCalendar
                                        isOpen={isSingleCalendarOpen}
                                        selectedDateIso={scheduledDate || null}
                                        onSelectDate={(iso) => {
                                            onScheduledDateChange(iso);
                                            setIsSingleCalendarOpen(false);
                                        }}
                                        onClose={() => setIsSingleCalendarOpen(false)}
                                        operatingDays={activeOperatingDays}
                                        fullyBookedDates={activeFullyBookedDates}
                                    />

                                </div>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                Time Slot
                            </label>
                            <select
                                value={scheduledTime}
                                onChange={(e) => onScheduledTimeChange(e.target.value)}
                                disabled={activeDailySlots.length === 0}
                                className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs font-mono text-[#1f1e1d] focus:outline-none focus:border-[#8e763b] disabled:bg-[#f6f3ee] disabled:text-[#9b958c]"
                            >
                                {activeDailySlots.length === 0 ? (
                                    <option value="">No slots configured</option>
                                ) : (
                                    <>
                                        {scheduledTime === '' && (
                                            <option value="" disabled>
                                                All slots booked for this date
                                            </option>
                                        )}
                                        {activeDailySlots.map((slot) => {
                                            const capacity =
                                                slot.maxCapacity ?? slot.maxBookings ?? 1;
                                            const bookedCount = scheduledDate
                                                ? (activeSlotBookingsByDate[scheduledDate]?.[
                                                      slot.id
                                                  ] ??
                                                   (slot.time
                                                       ? activeSlotBookingsByDate[scheduledDate]?.[
                                                             slot.time
                                                         ]
                                                       : 0) ??
                                                   0)
                                                : 0;
                                                
                                            const isFull = bookedCount >= capacity;

                                            return (
                                                <option
                                                    key={slot.id}
                                                    value={slot.time || slot.id}
                                                    disabled={isFull}
                                                >
                                                    {slot.time
                                                        ? `${slot.label} (${slot.time})`
                                                        : slot.label}
                                                    {isFull ? ' — Fully Booked' : ''}
                                                </option>
                                            );
                                        })}
                                    </>
                                )}
                            </select>
                        </div>


                        <div className="space-y-1.5">
                            <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                Party Size (Max {maxParty})
                            </label>
                            <input
                                type="number"
                                min={1}
                                max={maxParty}
                                value={partySize}
                                onChange={(e) =>
                                    onPartySizeChange(
                                        Math.max(
                                            1,
                                            Math.min(maxParty, Number(e.target.value) || 1)
                                        )
                                    )
                                }
                                className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs font-mono text-[#1f1e1d] focus:outline-none focus:border-[#8e763b]"
                            />
                        </div>
                    </div>
                </>
            )}
        </section>
    );
}
