import Image from 'next/image';
import type { NauticalBoardingPassData } from './experienceConfirmation';

export interface NauticalBoardingPassDocketProps {
    data: NauticalBoardingPassData;
    actionSlot?: React.ReactNode;
}

function isMaritimeDocket(data: NauticalBoardingPassData): boolean {
    const text = `${data.courseTitle} ${data.vesselManifest.title} ${data.qrProtocolPayload}`.toLowerCase();
    return (
        text.includes('riva') ||
        text.includes('yacht') ||
        text.includes('boat') ||
        text.includes('maritime') ||
        text.includes('sail') ||
        text.includes('capri')
    );
}

export function NauticalBoardingPassDocket({ data, actionSlot }: NauticalBoardingPassDocketProps) {
    const isDining = data.bookingType === 'DINING_RESERVATION';
    const isMaritime = !isDining && isMaritimeDocket(data);
    const isLinkedFolio = data.settlementMode === 'LINKED_FOLIO';

    return (
        <article
            aria-label={
                isDining
                    ? 'Official Gastronomic Table Ratification Docket'
                    : isMaritime
                    ? 'Official Maritime Ratification and Boarding Pass Docket'
                    : 'Official Sanctuary Experience Ratification Docket'
            }
            className="w-full bg-[#fcf9f4] border border-[#ded9ce] shadow-[0_8px_32px_rgba(31,30,29,0.06)] text-[#1f1e1d]"
        >
            {/* Top Docket Header */}
            <div className="flex items-center justify-between px-6 py-3.5 border-b border-[#ece7de] bg-[#f7f3ec]/80">
                <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#8e763b]" />
                    <span className="text-[10px] font-mono tracking-[0.2em] uppercase text-[#615e58] font-medium">
                        {isDining
                            ? 'AURELIA GASTRONOMIC SANCTUARY • PRIVATE TABLE DOCKET'
                            : isMaritime
                            ? 'AURELIA MARITIME FLEET • PRIVATE EXPEDITION DOCKET'
                            : 'AURELIA SANCTUARY • PRIVATE EXPERIENCE DOCKET'}
                    </span>
                </div>
                <span className="px-2.5 py-0.5 border border-[#ded9ce] text-[9.5px] font-mono tracking-[0.16em] uppercase text-[#8e763b] bg-[#fcf9f4]">
                    {data.formCode}
                </span>
            </div>

            <div className="p-6 sm:p-8 space-y-7">
                {/* Designated Patron & Tier */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-[#ece7de]">
                    <div className="space-y-1">
                        <span className="block text-[9px] font-mono uppercase tracking-[0.22em] text-[#78756e]">
                            DESIGNATED PATRON
                        </span>
                        <h2 className="font-serif text-2xl sm:text-3xl text-[#1f1e1d] font-normal tracking-tight">
                            {data.patronName}
                        </h2>
                        <p className="text-xs font-sans text-[#78756e]">
                            {data.patronResidence}
                        </p>
                    </div>

                    <div className="text-left sm:text-right space-y-1">
                        <span className="block text-[9px] font-mono uppercase tracking-[0.22em] text-[#78756e]">
                            {isDining
                                ? 'TABLE RESERVATION TIER'
                                : isMaritime
                                ? 'CHARTER PASSAGE TIER'
                                : 'EXPERIENCE PASS TIER'}
                        </span>
                        <span className="inline-block px-3 py-1 bg-[#1f1e1d] text-[#fcf9f4] text-[10px] font-mono tracking-[0.18em] uppercase font-medium">
                            {data.charterTierLabel}
                        </span>
                    </div>
                </div>

                {/* Course / Menu & Objective Banner */}
                <div className="p-5 bg-[#f6f2ea] border-l-2 border-[#8e763b] space-y-2">
                    <span className="block text-[9px] font-mono uppercase tracking-[0.22em] text-[#8e763b]">
                        {isDining
                            ? 'GASTRONOMIC PRESENTATION & SEATING'
                            : isMaritime
                            ? 'NAUTICAL COURSE & OBJECTIVE'
                            : 'EXPERIENCE BRIEF & STAGING'}
                    </span>
                    <h3 className="font-serif text-lg sm:text-xl text-[#1f1e1d] font-normal leading-snug">
                        {data.courseTitle}
                    </h3>
                    <p className="text-xs font-sans text-[#615e58] leading-relaxed">
                        {data.courseDescription}
                    </p>
                </div>

                {/* 2x2 Manifest Specifications Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* 1. Vessel / Table / Venue Staging */}
                    <div className="p-4 bg-white border border-[#ece7de] space-y-1">
                        <div className="flex items-center gap-1.5 text-[9px] font-mono tracking-[0.18em] uppercase text-[#78756e]">
                            <svg className="w-3.5 h-3.5 text-[#8e763b] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M13 10V3L4 14h7v7l9-11h-7z" />
                            </svg>
                            <span>
                                {isDining
                                    ? 'TABLE & SALON STAGING'
                                    : isMaritime
                                    ? 'VESSEL MANIFEST'
                                    : 'SANCTUARY STAGING'}
                            </span>
                        </div>
                        <p className="font-serif text-sm text-[#1f1e1d] font-medium pt-0.5">
                            {data.vesselManifest.title}
                        </p>
                        <p className="text-[11px] font-sans text-[#78756e] leading-relaxed">
                            {data.vesselManifest.specs}
                        </p>
                    </div>

                    {/* 2. Party Capacity / Covers */}
                    <div className="p-4 bg-white border border-[#ece7de] space-y-1">
                        <div className="flex items-center gap-1.5 text-[9px] font-mono tracking-[0.18em] uppercase text-[#78756e]">
                            <svg className="w-3.5 h-3.5 text-[#8e763b] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                            </svg>
                            <span>{isDining ? 'GUEST COVERS' : 'PARTY CAPACITY'}</span>
                        </div>
                        <p className="font-serif text-sm text-[#1f1e1d] font-medium pt-0.5">
                            {data.partyCapacity.countDisplay}
                        </p>
                        <p className="text-[11px] font-sans text-[#78756e] leading-relaxed">
                            {data.partyCapacity.detail}
                        </p>
                    </div>

                    {/* 3. Cellar & Galley / Sommelier Pairings / Bespoke Provisions */}
                    <div className="p-4 bg-white border border-[#ece7de] space-y-1">
                        <div className="flex items-center gap-1.5 text-[9px] font-mono tracking-[0.18em] uppercase text-[#78756e]">
                            <svg className="w-3.5 h-3.5 text-[#8e763b] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M21 15.546c-.523 0-1.046.151-1.5.454a2.704 2.704 0 01-3 0 2.704 2.704 0 00-3 0 2.704 2.704 0 01-3 0 2.704 2.704 0 00-3 0 2.704 2.704 0 01-3 0 2.701 2.701 0 00-1.5-.454M9 6v2m3-2v2m3-2v2M9 3h.01M12 3h.01M15 3h.01M21 21v-7a2 2 0 00-2-2H5a2 2 0 00-2 2v7h18zm-3-9V9a2 2 0 00-2-2H8a2 2 0 00-2 2v3h12z" />
                            </svg>
                            <span>
                                {isDining
                                    ? 'SOMMELIER & CELLAR PAIRINGS'
                                    : isMaritime
                                    ? 'CELLAR & GALLEY PROVISIONS'
                                    : 'BESPOKE PROVISIONS'}
                            </span>
                        </div>
                        <p className="font-serif text-sm text-[#1f1e1d] font-medium pt-0.5">
                            {data.cellarProvisions.title}
                        </p>
                        <p className="text-[11px] font-sans text-[#78756e] leading-relaxed">
                            {data.cellarProvisions.detail}
                        </p>
                    </div>

                    {/* 4. Subsea Equipment / Dietary & Attire / Specialist Preparation */}
                    <div className="p-4 bg-white border border-[#ece7de] space-y-1">
                        <div className="flex items-center gap-1.5 text-[9px] font-mono tracking-[0.18em] uppercase text-[#78756e]">
                            <svg className="w-3.5 h-3.5 text-[#8e763b] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                            </svg>
                            <span>
                                {isDining
                                    ? 'DIETARY & ATTIRE DIRECTIVES'
                                    : isMaritime
                                    ? 'SUBSEA EQUIPMENT'
                                    : 'SPECIALIST PREPARATION'}
                            </span>
                        </div>
                        <p className="font-serif text-sm text-[#1f1e1d] font-medium pt-0.5">
                            {data.subseaEquipment.title}
                        </p>
                        <p className="text-[11px] font-sans text-[#78756e] leading-relaxed">
                            {data.subseaEquipment.detail}
                        </p>
                    </div>
                </div>

                {/* Settlement Modality & Balance Due Receipt */}
                <div className="p-4 bg-[#f8f5ee] border border-[#e5dfd3] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                        <span className="block text-[8.5px] font-mono uppercase tracking-[0.2em] text-[#78756e]">
                            SETTLEMENT MODALITY
                        </span>
                        <div className="flex items-center gap-2 text-xs font-sans text-[#1f1e1d]">
                            <svg className="w-4 h-4 text-[#8e763b] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                            </svg>
                            <span className="font-medium">{data.settlementModality}</span>
                        </div>
                    </div>

                    <div className="text-left sm:text-right space-y-0.5">
                        <span className="block text-[8.5px] font-mono uppercase tracking-[0.2em] text-[#78756e]">
                            {isLinkedFolio
                                ? 'FOLIO LEDGER INSCRIPTION'
                                : isDining
                                ? 'ESTIMATED TABLE SETTLEMENT'
                                : isMaritime
                                ? 'BALANCE DUE AT HARBOR'
                                : 'ESTIMATED SETTLEMENT'}
                        </span>
                        <p className="font-serif text-base text-[#1f1e1d] font-medium">
                            {data.balanceDueDisplay}
                        </p>
                        <p className="text-[10px] font-mono text-[#8e763b] uppercase tracking-wider">
                            {data.balanceStatus}
                        </p>
                    </div>
                </div>

                {/* Perforation Cut / Scanning Separator */}
                <div className="relative py-2">
                    <div className="border-t border-dashed border-[#ded9ce]" />
                    <span className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#fcf9f4] px-4 text-[8.5px] font-mono uppercase tracking-[0.24em] text-[#9e998e]">
                        {isDining
                            ? 'PRESENT UPON SALON ARRIVAL'
                            : isMaritime
                            ? 'CUT OR SCAN UPON EMBARKATION'
                            : 'PRESENT AT SANCTUARY CONCIERGE DESK'}
                    </span>
                </div>

                {/* Bottom Attestation: 256-Bit Ledger Clearance & Action Slot */}
                <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-6 pt-2">
                    <div className="flex items-center gap-4">
                        <div className="w-24 h-24 p-2 bg-white border border-[#ded9ce] shadow-xs shrink-0 flex items-center justify-center">
                            <svg
                                viewBox="0 0 100 100"
                                className="w-full h-full text-[#1f1e1d]"
                                aria-label="Attestation QR Verification Payload"
                            >
                                <rect x="0" y="0" width="100" height="100" fill="white" />
                                <rect x="8" y="8" width="24" height="24" fill="#1f1e1d" />
                                <rect x="12" y="12" width="16" height="16" fill="white" />
                                <rect x="16" y="16" width="8" height="8" fill="#1f1e1d" />
                                <rect x="68" y="8" width="24" height="24" fill="#1f1e1d" />
                                <rect x="72" y="12" width="16" height="16" fill="white" />
                                <rect x="76" y="16" width="8" height="8" fill="#1f1e1d" />
                                <rect x="8" y="68" width="24" height="24" fill="#1f1e1d" />
                                <rect x="12" y="72" width="16" height="16" fill="white" />
                                <rect x="16" y="76" width="8" height="8" fill="#1f1e1d" />
                                <rect x="40" y="12" width="8" height="8" fill="#1f1e1d" />
                                <rect x="52" y="20" width="8" height="8" fill="#8e763b" />
                                <rect x="40" y="36" width="12" height="6" fill="#1f1e1d" />
                                <rect x="20" y="44" width="8" height="8" fill="#1f1e1d" />
                                <rect x="60" y="44" width="16" height="6" fill="#1f1e1d" />
                                <rect x="44" y="60" width="8" height="12" fill="#1f1e1d" />
                                <rect x="68" y="68" width="10" height="8" fill="#8e763b" />
                                <rect x="82" y="76" width="8" height="10" fill="#1f1e1d" />
                                <rect x="56" y="80" width="8" height="8" fill="#1f1e1d" />
                            </svg>
                        </div>

                        <div className="space-y-1">
                            <span className="block text-[8.5px] font-mono tracking-[0.2em] uppercase text-[#78756e]">
                                256-BIT LEDGER CLEARANCE
                            </span>
                            <p className="font-mono text-xs text-[#1f1e1d] font-bold">
                                {data.qrProtocolPayload}
                            </p>
                            <p className="text-[10px] font-mono text-[#8e8a82] max-w-50 truncate" title={data.sha256Hash}>
                                SHA-256: {data.sha256Hash}
                            </p>
                            <span className="inline-flex items-center gap-1 text-[10px] font-sans text-[#8e763b]">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#8e763b]" />
                                {isDining
                                    ? 'Validated against Sanctuary Maître D’ Registry'
                                    : isMaritime
                                    ? 'Validated against Harbourmaster Registry'
                                    : 'Validated against Sanctuary Concierge Registry'}
                            </span>
                        </div>
                    </div>

                    {actionSlot && (
                        <div className="w-fit">
                            {actionSlot}
                        </div>
                    )}
                </div>

                {/* Editorial Photo Inset */}
                {data.charterImageUrl && (
                    <div className="relative pt-2">
                        <div className="relative w-full h-44 sm:h-56 overflow-hidden border border-[#ded9ce]">
                            <Image
                                src={`/experiencesAndDiningVenues${data.charterImageUrl}`}
                                alt={
                                    isDining
                                        ? 'Sanctuary Dining Terrace'
                                        : isMaritime
                                        ? 'Aboard the Private Charter'
                                        : 'Sanctuary Experience Enclave'
                                }
                                fill
                                className="object-cover object-center"
                            />
                            <div className="absolute inset-0 bg-linear-to-t from-[#191817]/70 via-transparent to-transparent" />
                            <div className="absolute bottom-3 left-4 right-4 text-white">
                                <span className="text-[9px] font-mono uppercase tracking-[0.22em] text-[#e0cfab] block">
                                    {isDining
                                        ? 'GASTRONOMIC SALON'
                                        : isMaritime
                                        ? 'MARITIME CORRIDOR'
                                        : 'SANCTUARY ENCLAVE'}
                                </span>
                                <p className="font-serif text-sm font-normal text-white">
                                    {data.charterImageCaption}
                                </p>
                            </div>
                        </div>
                        <div className="flex justify-between items-center text-[9px] font-mono text-[#8e8a82] pt-1.5 px-0.5">
                            <span>
                                {isDining
                                    ? 'AT THE SANCTUARY'
                                    : isMaritime
                                    ? 'ABOARD THE CHARTER'
                                    : 'AT THE SANCTUARY'}
                            </span>
                            <span>{data.fleetUnitLabel}</span>
                        </div>
                    </div>
                )}
            </div>
        </article>
    );
}

export default NauticalBoardingPassDocket;