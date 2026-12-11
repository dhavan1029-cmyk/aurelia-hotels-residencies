import React from 'react';
import Link from 'next/link';

export interface ManifestUtilityHeaderProps {
    sanctuaryName: string;
    sanctuaryLocation: string;
    localTimeDisplay: string;
    weatherDisplay: string;
    occupancyPercent: number;
    adrDisplay: string;
    staffName: string;
    staffRole: string;
    unreadAlertsCount?: number;
}

export function ManifestUtilityHeader({
    sanctuaryName,
    sanctuaryLocation,
    localTimeDisplay,
    weatherDisplay,
    occupancyPercent,
    adrDisplay,
    staffName,
    staffRole,
    unreadAlertsCount = 0,
}: ManifestUtilityHeaderProps) {
    const initials = staffName
        .split(' ')
        .map(function (part) {
            return part.charAt(0).toUpperCase();
        })
        .slice(0, 2)
        .join('');

    return (
        <header className="w-full bg-[#fcf9f4] border-b border-[#e8e4dc] px-4 sm:px-8 py-3.5">
            <div className="max-w-360 mx-auto flex flex-wrap items-center justify-between gap-4">
                {/* Left: Sanctuary Location & Telemetry */}
                <div className="flex flex-wrap items-center gap-5 sm:gap-7">
                    <div className="flex items-center gap-2.5">
                        <span
                            aria-hidden="true"
                            className="w-2 h-2 rounded-full bg-[#2f6f4e]"
                        />
                        <div>
                            <p className="text-xs font-medium text-[#1f1e1d] leading-tight">
                                {sanctuaryName}
                            </p>
                            <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#78756d]">
                                {sanctuaryLocation}
                            </p>
                        </div>
                    </div>

                    <div className="hidden md:flex items-center gap-5 pl-5 border-l border-[#e8e4dc] text-xs text-[#55524b]">
                        <div>
                            <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#78756d] block">
                                Local Time
                            </span>
                            <span className="font-mono text-[11px] text-[#1f1e1d]">
                                {localTimeDisplay}
                            </span>
                        </div>
                        <div>
                            <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#78756d] block">
                                Conditions
                            </span>
                            <span className="font-mono text-[11px] text-[#1f1e1d]">
                                {weatherDisplay}
                            </span>
                        </div>
                    </div>

                    {/* Occupancy & ADR Pills */}
                    <div className="hidden sm:flex items-center gap-2.5">
                        <div className="px-3 py-1.5 bg-[#f6f3ee] border border-[#e8e4dc] text-[11px] font-mono text-[#1f1e1d]">
                            <span className="text-[#78756d] mr-1.5">Occupancy:</span>
                            <span className="font-semibold">{occupancyPercent}%</span>
                        </div>
                        <div className="px-3 py-1.5 bg-[#f6f3ee] border border-[#e8e4dc] text-[11px] font-mono text-[#1f1e1d]">
                            <span className="text-[#78756d] mr-1.5">ADR:</span>
                            <span className="font-semibold">{adrDisplay}</span>
                        </div>
                    </div>
                </div>

                {/* Right: Alerts & Active Majordomo */}
                <div className="flex items-center gap-4">
                    <Link
                        href="/dashboard/concierge"
                        aria-label="Concierge alerts"
                        className="relative px-2.5 py-1.5 border border-[#e8e4dc] bg-white text-[10px] font-mono uppercase tracking-[0.14em] text-[#55524b] hover:border-[#1f1e1d] hover:text-[#1f1e1d] transition-colors"
                    >
                        <span>Dispatch</span>
                        {unreadAlertsCount > 0 && (
                            <span className="ml-1.5 px-1.5 py-0.5 bg-[#8e763b] text-[#fcf9f4] text-[9px]">
                                {unreadAlertsCount}
                            </span>
                        )}
                    </Link>

                    <div className="flex items-center gap-3 pl-4 border-l border-[#e8e4dc]">
                        <div className="text-right hidden sm:block">
                            <p className="text-xs font-medium text-[#1f1e1d] leading-tight">
                                {staffName}
                            </p>
                            <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8e763b]">
                                {staffRole}
                            </p>
                        </div>
                        <div className="w-8 h-8 bg-[#1f1e1d] text-[#fcf9f4] flex items-center justify-center font-serif text-xs shrink-0">
                            {initials || 'MB'}
                        </div>
                    </div>
                </div>
            </div>
        </header>
    );
}

export default ManifestUtilityHeader;
