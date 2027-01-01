'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { parseISODate, toISODate } from '@/components/ui/DateRangeCalendar';

export interface SingleDateCalendarProps {
    isOpen: boolean;
    selectedDateIso: string | null;
    onSelectDate: (isoDate: string) => void;
    onClose: () => void;
    minDateIso?: string | null;
    maxDateIso?: string | null;
    operatingDays?: number[];
    fullyBookedDates?: string[];
    maxMonthsAhead?: number;
    className?: string;
}

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

export function SingleDateCalendar({
    isOpen,
    selectedDateIso,
    onSelectDate,
    onClose,
    minDateIso,
    maxDateIso,
    operatingDays = [0, 1, 2, 3, 4, 5, 6],
    fullyBookedDates = [],
    maxMonthsAhead = 18,
    className = '',
}: SingleDateCalendarProps) {
    const popoverRef = useRef<HTMLDivElement>(null);

    const operatingDaysSet = useMemo(function () {
        return new Set(operatingDays.map(Number));
    }, [operatingDays]);

    const fullyBookedSet = useMemo(function () {
        return new Set(fullyBookedDates);
    }, [fullyBookedDates]);

    const today = useMemo(function () {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        return d;
    }, []);

    const todayIso = useMemo(function () {
        return toISODate(today);
    }, [today]);

    const defaultMaxDate = useMemo(function () {
        const d = new Date(today);
        d.setMonth(d.getMonth() + maxMonthsAhead);
        return d;
    }, [today, maxMonthsAhead]);

    const defaultMaxDateIso = useMemo(function () {
        return toISODate(defaultMaxDate);
    }, [defaultMaxDate]);

    const effectiveMinDateIso = useMemo(function () {
        if (minDateIso && minDateIso > todayIso) {
            return minDateIso;
        }
        return todayIso;
    }, [minDateIso, todayIso]);

    const effectiveMaxDateIso = useMemo(function () {
        if (maxDateIso && maxDateIso < defaultMaxDateIso) {
            return maxDateIso;
        }
        return defaultMaxDateIso;
    }, [maxDateIso, defaultMaxDateIso]);

    const effectiveMinDate = useMemo(function () {
        const parsed = parseISODate(effectiveMinDateIso);
        return isNaN(parsed.getTime()) ? today : parsed;
    }, [effectiveMinDateIso, today]);

    const effectiveMaxDate = useMemo(function () {
        const parsed = parseISODate(effectiveMaxDateIso);
        return isNaN(parsed.getTime()) ? defaultMaxDate : parsed;
    }, [effectiveMaxDateIso, defaultMaxDate]);

    const [viewMonth, setViewMonth] = useState<Date>(function () {
        if (
            selectedDateIso &&
            selectedDateIso >= effectiveMinDateIso &&
            selectedDateIso <= effectiveMaxDateIso
        ) {
            const parsed = parseISODate(selectedDateIso);
            if (!isNaN(parsed.getTime())) {
                return new Date(parsed.getFullYear(), parsed.getMonth(), 1);
            }
        }
        return new Date(effectiveMinDate.getFullYear(), effectiveMinDate.getMonth(), 1);
    });

    useEffect(function () {
        if (
            selectedDateIso &&
            selectedDateIso >= effectiveMinDateIso &&
            selectedDateIso <= effectiveMaxDateIso
        ) {
            const parsed = parseISODate(selectedDateIso);
            if (!isNaN(parsed.getTime())) {
                setViewMonth(new Date(parsed.getFullYear(), parsed.getMonth(), 1));
                return;
            }
        }
        setViewMonth(new Date(effectiveMinDate.getFullYear(), effectiveMinDate.getMonth(), 1));
    }, [selectedDateIso, effectiveMinDateIso, effectiveMaxDateIso, effectiveMinDate]);

    useEffect(function () {
        if (!isOpen) return;
        function handleKeyDown(e: KeyboardEvent) {
            if (e.key === 'Escape') onClose();
        }
        function handleClickOutside(e: MouseEvent) {
            if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
                onClose();
            }
        }
        document.addEventListener('keydown', handleKeyDown);
        document.addEventListener('mousedown', handleClickOutside);
        return function () {
            document.removeEventListener('keydown', handleKeyDown);
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen, onClose]);

    const canGoPrev =
        viewMonth.getFullYear() > effectiveMinDate.getFullYear() ||
        (viewMonth.getFullYear() === effectiveMinDate.getFullYear() &&
            viewMonth.getMonth() > effectiveMinDate.getMonth());

    const canGoNext =
        viewMonth.getFullYear() < effectiveMaxDate.getFullYear() ||
        (viewMonth.getFullYear() === effectiveMaxDate.getFullYear() &&
            viewMonth.getMonth() < effectiveMaxDate.getMonth());

    const calendarDays = useMemo(function () {
        const year = viewMonth.getFullYear();
        const month = viewMonth.getMonth();
        const firstDay = new Date(year, month, 1);
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const startOffset = (firstDay.getDay() + 6) % 7;

        const cells: Array<{ day: number | null; iso: string; dayOfWeek: number }> = [];
        for (let i = 0; i < startOffset; i++) {
            cells.push({ day: null, iso: `empty-${i}`, dayOfWeek: -1 });
        }
        for (let day = 1; day <= daysInMonth; day++) {
            const dateObj = new Date(year, month, day);
            cells.push({
                day,
                iso: toISODate(dateObj),
                dayOfWeek: dateObj.getDay(),
            });
        }
        return cells;
    }, [viewMonth]);

    if (!isOpen) return null;

    const monthTitle = viewMonth.toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
    });

    const isStayConstrained = Boolean(minDateIso || maxDateIso);

    return (
        <div
            ref={popoverRef}
            role="dialog"
            aria-modal="true"
            aria-label="Single Date Calendar Selector"
            className={`absolute w-80 bg-white border border-[#ded9ce] p-4 shadow-[0_20px_50px_rgba(31,30,29,0.18)] text-[#1f1e1d] z-50 space-y-3 ${className}`}
        >
            {/* Header */}
            <div className="flex items-center justify-between pb-2.5 border-b border-[#f2ede4]">
                <button
                    type="button"
                    disabled={!canGoPrev}
                    onClick={function () {
                        setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1));
                    }}
                    aria-label="Previous month"
                    className="p-1.5 bg-[#f6f3ee] hover:bg-[#eeeae2] border border-[#ded9ce] disabled:opacity-30 cursor-pointer"
                >
                    ←
                </button>
                <span className="font-serif text-base text-[#1f1e1d]">{monthTitle}</span>
                <button
                    type="button"
                    disabled={!canGoNext}
                    onClick={function () {
                        setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1));
                    }}
                    aria-label="Next month"
                    className="p-1.5 bg-[#f6f3ee] hover:bg-[#eeeae2] border border-[#ded9ce] disabled:opacity-30 cursor-pointer"
                >
                    →
                </button>
            </div>

            {/* Weekdays */}
            <div className="grid grid-cols-7 gap-1 text-center border-b border-[#f2ede4] pb-1.5">
                {WEEKDAYS.map(function (wd) {
                    return (
                        <span key={wd} className="text-[9px] font-mono uppercase tracking-wider text-[#78756e]">
                            {wd}
                        </span>
                    );
                })}
            </div>

            {/* Days */}
            <div className="grid grid-cols-7 gap-1">
                {calendarDays.map(function (cell) {
                    if (cell.day === null) return <div key={cell.iso} className="h-8" />;

                    const isOutOfRange = cell.iso < effectiveMinDateIso || cell.iso > effectiveMaxDateIso;
                    const isClosedDay = !operatingDaysSet.has(cell.dayOfWeek);
                    const isFullyBooked = fullyBookedSet.has(cell.iso);
                    const isDisabled = isOutOfRange || isClosedDay || isFullyBooked;
                    const isSelected = cell.iso === selectedDateIso && !isDisabled;
                    const isToday = cell.iso === todayIso;

                    return (
                        <button
                            key={cell.iso}
                            type="button"
                            disabled={isDisabled}
                            title={
                                isClosedDay
                                    ? 'Closed on this day'
                                    : isFullyBooked
                                    ? 'Fully reserved'
                                    : undefined
                            }
                            onClick={function () {
                                onSelectDate(cell.iso);
                            }}
                            className={`h-8 text-xs font-mono transition-colors flex items-center justify-center ${
                                isSelected
                                    ? 'bg-[#8e763b] text-white font-semibold'
                                    : isFullyBooked && !isOutOfRange
                                    ? 'bg-[#1f1e1d] text-[#fcf9f4]/70 line-through cursor-not-allowed'
                                    : isDisabled
                                    ? 'text-[#b3aba0] opacity-35 cursor-not-allowed'
                                    : isToday
                                    ? 'border border-[#8e763b]/50 text-[#8e763b] font-bold hover:bg-[#eeeae2] cursor-pointer'
                                    : 'text-[#1f1e1d] hover:bg-[#eeeae2] cursor-pointer'
                            }`}
                        >
                            {cell.day}
                        </button>
                    );
                })}
            </div>

            {/* Footer */}
            <div className="pt-2 border-t border-[#f2ede4] flex items-center justify-between text-[10px] font-mono text-[#78756e]">
                <span>{isStayConstrained ? 'STAY WINDOW' : '18-MONTH HORIZON'}</span>
                <button
                    type="button"
                    onClick={onClose}
                    className="text-[#8e763b] hover:text-[#1f1e1d] uppercase cursor-pointer"
                >
                    Close
                </button>
            </div>
        </div>
    );
}

export default SingleDateCalendar;