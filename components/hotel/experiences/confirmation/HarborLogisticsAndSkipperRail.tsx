import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { HarborLogisticsData } from './experienceConfirmation';

export interface HarborLogisticsAndSkipperRailProps {
    data: HarborLogisticsData;
}

export function HarborLogisticsAndSkipperRail({ data }: HarborLogisticsAndSkipperRailProps) {
    const isDining = data.bookingType === 'DINING_RESERVATION';
    const isMaritime = !isDining && Boolean(data.swellTelemetry);

    return (
        <aside
            aria-label={
                isDining
                    ? 'Sommelier Command and Table Arrival Logistics'
                    : 'Harbor Command Logistics and Vessel Telemetry'
            }
            className="w-full space-y-6 text-[#1f1e1d]"
        >
            {/* 1. COMMAND & HOST DISPATCH CARD */}
            <article className="bg-[#fcf9f4] border border-[#ded9ce] p-6 shadow-[0_4px_24px_rgba(31,30,29,0.03)] space-y-5">
                <div className="flex items-center justify-between border-b border-[#ece7de] pb-3.5">
                    <span className="text-[9.5px] font-mono tracking-[0.2em] uppercase text-[#78756e]">
                        {isDining ? 'MAÎTRE D’ & SOMMELIER' : isMaritime ? 'VESSEL COMMAND' : 'SANCTUARY HOST & DESK'}
                    </span>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-[#f6f2ea] border border-[#ded9ce] text-[9px] font-mono tracking-[0.14em] uppercase text-[#1f1e1d]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#10b981] animate-pulse" />
                        <span>{data.captain.radioChannel}</span>
                    </div>
                </div>

                <div className="flex items-start gap-4">
                    <div className="relative w-14 h-14 shrink-0 overflow-hidden border border-[#ded9ce] bg-[#ece7de]">
                        {data.captain.avatarUrl && (
                            <Image
                                src={data.captain.avatarUrl}
                                alt={data.captain.name}
                                fill
                                className="object-cover object-center"
                            />
                        )}
                    </div>

                    <div className="space-y-1">
                        <h3 className="font-serif text-lg text-[#1f1e1d] font-normal leading-tight">
                            {data.captain.name}
                        </h3>
                        <p className="text-[11px] font-sans text-[#78756e]">
                            {data.captain.title}
                        </p>
                        <p className="text-[10px] font-mono text-[#8e763b] tracking-wide">
                            {data.captain.assistedBy}
                        </p>
                    </div>
                </div>

                <div className="pt-2 border-t border-[#ece7de] grid grid-cols-2 gap-3 text-[11px]">
                    <div>
                        <span className="block text-[8.5px] font-mono uppercase tracking-[0.18em] text-[#78756e]">
                            Standby Readiness
                        </span>
                        <p className="font-sans text-[#1f1e1d] font-medium pt-0.5">
                            {data.captain.standbyReadiness}
                        </p>
                    </div>

                    <div className="text-right">
                        <span className="block text-[8.5px] font-mono uppercase tracking-[0.18em] text-[#78756e]">
                            {isDining ? 'Salon Direct Line' : isMaritime ? 'Harbor Liaison Phone' : 'Concierge Direct Line'}
                        </span>
                        <a
                            href={`tel:${data.captain.harborPhone.replace(/\s+/g, '')}`}
                            className="font-mono text-[#8e763b] hover:text-[#6e5a2b] transition-colors pt-0.5 inline-block"
                        >
                            {data.captain.harborPhone}
                        </a>
                    </div>
                </div>
            </article>

            {/* 2. EMBARKATION / ARRIVAL PROTOCOL & CARTOGRAPHY */}
            <article className="bg-[#fcf9f4] border border-[#ded9ce] p-6 shadow-[0_4px_24px_rgba(31,30,29,0.03)] space-y-4">
                <div className="flex items-center justify-between border-b border-[#ece7de] pb-3">
                    <span className="text-[9.5px] font-mono tracking-[0.2em] uppercase text-[#78756e]">
                        {isDining ? 'SALON ARRIVAL PROTOCOL' : isMaritime ? 'EMBARKATION PROTOCOL' : 'ARRIVAL PROTOCOL'}
                    </span>
                    <span className="text-[9.5px] font-mono tracking-[0.16em] uppercase text-[#8e763b]">
                        {data.embarkationProtocol.berthLabel}
                    </span>
                </div>

                <div className="relative w-full h-36 overflow-hidden border border-[#ded9ce] bg-[#ece7de]">
                    <Image
                        src={data.embarkationProtocol.mapImageUrl}
                        alt={isDining ? 'Sanctuary Salon Coordinates' : isMaritime ? 'Harbor Pontoon Mooring Coordinates' : 'Sanctuary Arrival Coordinates'}
                        fill
                        className="object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-linear-to-t from-black/50 via-transparent to-black/20" />

                    <div className="absolute top-2.5 left-2.5 px-2.5 py-1 bg-[#191817]/85 backdrop-blur-xs border border-white/15 text-white text-[9px] font-mono tracking-widest">
                        {data.embarkationProtocol.coordinates}
                    </div>

                    <div className="absolute bottom-2.5 right-2.5 px-2.5 py-0.5 bg-[#191817]/90 text-[#bfa76f] text-[8.5px] font-mono tracking-wider uppercase border border-[#bfa76f]/30">
                        {data.embarkationProtocol.mooringTag}
                    </div>
                </div>

                <div className="space-y-3 pt-1">
                    {data.embarkationProtocol.steps.map(function (step) {
                        return (
                            <div key={step.id} className="flex items-start gap-2.5 text-xs font-sans text-[#615e58]">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#8e763b] shrink-0 mt-1.5" />
                                <div className="leading-relaxed">
                                    <strong className="text-[#1f1e1d] font-medium mr-1">
                                        {step.timeOrTag}:
                                    </strong>
                                    <span>{step.description}</span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </article>

            {/* 3. TYRRHENIAN SWELL & TIDE TELEMETRY (Only rendered for Maritime Experiences) */}
            {!isDining && data.swellTelemetry && (
                <article className="bg-[#fcf9f4] border border-[#ded9ce] p-6 shadow-[0_4px_24px_rgba(31,30,29,0.03)] space-y-4">
                    <div className="flex items-center justify-between border-b border-[#ece7de] pb-3">
                        <span className="text-[9.5px] font-mono tracking-[0.2em] uppercase text-[#78756e]">
                            TYRRHENIAN SWELL TELEMETRY
                        </span>
                        <span className="px-2 py-0.5 bg-[#f0fdf4] border border-[#bbf7d0] text-[#15803d] text-[8.5px] font-mono tracking-[0.14em] uppercase font-medium">
                            {data.swellTelemetry.statusBadge}
                        </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5 pt-1">
                        <div className="bg-[#f8f5ee] border border-[#e8e4dc] p-3 text-center space-y-0.5">
                            <span className="block text-[8px] font-mono uppercase tracking-[0.16em] text-[#78756e]">
                                WAVE SWELL
                            </span>
                            <p className="font-serif text-base text-[#1f1e1d] font-medium">
                                {data.swellTelemetry.waveSwell}
                            </p>
                            <span className="text-[9.5px] font-sans text-[#8e763b] block">
                                {data.swellTelemetry.waveNote}
                            </span>
                        </div>

                        <div className="bg-[#f8f5ee] border border-[#e8e4dc] p-3 text-center space-y-0.5">
                            <span className="block text-[8px] font-mono uppercase tracking-[0.16em] text-[#78756e]">
                                WIND VECTOR
                            </span>
                            <p className="font-serif text-base text-[#1f1e1d] font-medium">
                                {data.swellTelemetry.windVector}
                            </p>
                            <span className="text-[9.5px] font-sans text-[#8e763b] block">
                                {data.swellTelemetry.windNote}
                            </span>
                        </div>

                        <div className="bg-[#f8f5ee] border border-[#e8e4dc] p-3 text-center space-y-0.5">
                            <span className="block text-[8px] font-mono uppercase tracking-[0.16em] text-[#78756e]">
                                SEA TEMP
                            </span>
                            <p className="font-serif text-base text-[#1f1e1d] font-medium">
                                {data.swellTelemetry.seaTemp}
                            </p>
                            <span className="text-[9.5px] font-sans text-[#8e763b] block">
                                {data.swellTelemetry.seaNote}
                            </span>
                        </div>
                    </div>

                    <div className="p-3.5 bg-white border border-[#e8e4dc] space-y-2">
                        <div className="flex items-center justify-between text-[9px] font-mono text-[#78756e]">
                            <span>TIDE CURVE (06:00 - 14:00)</span>
                            <span className="text-[#8e763b]">{data.swellTelemetry.peakSlackTime}</span>
                        </div>

                        <div className="relative h-12 w-full">
                            <svg
                                viewBox="0 0 300 60"
                                className="w-full h-full text-[#8e763b]"
                                preserveAspectRatio="none"
                            >
                                <defs>
                                    <linearGradient id="tideGradient" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#8e763b" stopOpacity="0.25" />
                                        <stop offset="100%" stopColor="#8e763b" stopOpacity="0.0" />
                                    </linearGradient>
                                </defs>
                                <path
                                    d="M 0 45 Q 75 10 150 25 T 300 20 L 300 60 L 0 60 Z"
                                    fill="url(#tideGradient)"
                                />
                                <path
                                    d="M 0 45 Q 75 10 150 25 T 300 20"
                                    fill="none"
                                    stroke="#8e763b"
                                    strokeWidth="2"
                                />
                                <circle cx="100" cy="22" r="3.5" fill="#1f1e1d" stroke="#fcf9f4" strokeWidth="1.5" />
                                <text
                                    x="108"
                                    y="24"
                                    fill="#1f1e1d"
                                    fontSize="7"
                                    fontFamily="monospace"
                                    letterSpacing="0.05em"
                                >
                                    {data.swellTelemetry.departureMarkerLabel}
                                </text>
                            </svg>
                        </div>
                    </div>
                </article>
            )}

            {/* 4. PASSAGE CONTINUITY */}
            <article className="bg-[#fcf9f4] border border-[#ded9ce] p-6 shadow-[0_4px_24px_rgba(31,30,29,0.03)] space-y-3">
                <div className="flex items-center gap-2 text-[9.5px] font-mono tracking-[0.2em] uppercase text-[#78756e]">
                    <svg className="w-3.5 h-3.5 text-[#8e763b] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                    </svg>
                    <span>PASSAGE CONTINUITY</span>
                </div>

                <h3 className="font-serif text-lg text-[#1f1e1d] font-normal leading-snug">
                    {data.passageContinuity.title}
                </h3>

                <p className="text-xs font-sans text-[#615e58] leading-relaxed">
                    {data.passageContinuity.description}
                </p>

                <div className="pt-2">
                    <Link
                        href={data.passageContinuity.menuHref}
                        className="inline-flex items-center gap-1.5 text-xs font-sans font-medium text-[#8e763b] hover:text-[#1f1e1d] transition-colors"
                    >
                        <span>{isDining ? 'Explore Maritime Charters' : 'View Curated Tasting Menu'}</span>
                        <span aria-hidden="true">→</span>
                    </Link>
                </div>
            </article>
        </aside>
    );
}

export default HarborLogisticsAndSkipperRail;
