import Image from 'next/image';
import type { ExperienceConfirmationHeroData } from './experienceConfirmation';

export interface ExperienceConfirmationHeroProps {
    data: ExperienceConfirmationHeroData;
}

function isMaritimeExperience(data: ExperienceConfirmationHeroData): boolean {
    const text = `${data.vesselRegistered.title} ${data.embarkation.location} ${data.headline}`.toLowerCase();
    return (
        text.includes('riva') ||
        text.includes('yacht') ||
        text.includes('boat') ||
        text.includes('maritime') ||
        text.includes('harbor') ||
        text.includes('pontoon') ||
        text.includes('sail') ||
        text.includes('capri')
    );
}

export function ExperienceConfirmationHero({ data }: ExperienceConfirmationHeroProps) {
    const isDining = data.bookingType === 'DINING_RESERVATION';
    const isMaritime = !isDining && isMaritimeExperience(data);
    const isLinkedFolio = data.settlementMode === 'LINKED_FOLIO';

    console.log(data.departureTide.time)

    return (
        <section
            aria-labelledby="confirmation-hero-heading"
            className="relative w-full bg-[#191817] text-[#fcf9f4] overflow-hidden border-b border-[#2e2c29]"
        >
            {/* Background Atmospheric Photography */}
            <div className="absolute inset-0 z-0">
                <Image
                    src={`/experiencesAndDiningVenues${data.heroImageUrl}`}
                    alt={
                        isDining
                            ? 'Aurelia Sanctuary Gastronomic Venue'
                            : isMaritime
                            ? 'Aurelia Sanctuary Maritime Expedition'
                            : 'Aurelia Sanctuary Curated Experience'
                    }
                    fill
                    priority
                    className="object-cover object-center opacity-35"
                />
                <div className="absolute inset-0 bg-linear-to-b from-[#191817]/40 via-[#191817]/35 to-[#191817]/80" />
            </div>

            {/* Foreground Content Container */}
            <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 space-y-10">
                {/* Top Ratification & Verification Strip */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 bg-[#242220]/90 border border-[#3d3a35] text-[10px] font-mono tracking-[0.2em] uppercase text-[#bfa76f]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#bfa76f]" />
                        <span>
                            REF: {data.referenceCode} • {data.statusBadge}
                        </span>
                    </div>

                    <div className="inline-flex items-center gap-2 text-[11px] font-sans text-[#d6d1c7]">
                        <svg
                            className="w-4 h-4 text-[#bfa76f] shrink-0"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            aria-hidden="true"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="1.5"
                                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                        </svg>
                        <span>{data.verificationLabel}</span>
                    </div>
                </div>

                {/* Editorial Masthead */}
                <div className="max-w-3xl space-y-4">
                    <span className="block text-[10px] font-mono tracking-[0.26em] uppercase text-[#bfa76f]">
                        {data.eyebrow}
                    </span>

                    <h1
                        id="confirmation-hero-heading"
                        className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal tracking-tight text-[#fcf9f4] leading-[1.08]"
                    >
                        {data.headline}
                    </h1>

                    <p className="text-sm sm:text-base font-sans text-[#d6d1c7] leading-relaxed max-w-2xl">
                        {data.summaryText}
                    </p>
                </div>

                {/* 4-Column Key Telemetry Summary Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
                    {/* 1. Vessel / Venue / Experience */}
                    <div className="bg-[#211f1d]/90 border border-[#36332f] p-5 space-y-1.5">
                        <span className="block text-[9.5px] font-mono tracking-[0.22em] uppercase text-[#9e998e]">
                            {isDining
                                ? 'GASTRONOMIC VENUE'
                                : isMaritime
                                ? 'VESSEL REGISTERED'
                                : 'CURATED ENCOUNTER'}
                        </span>
                        <p className="font-serif text-xl text-[#fcf9f4] font-normal">
                            {data.vesselRegistered.title}
                        </p>
                        <p className="text-[11px] font-sans text-[#9e998e]">
                            {data.vesselRegistered.subtitle}
                        </p>
                    </div>

                    {/* 2. Departure Tide / Seating Service / Scheduled Time */}
                    <div className="bg-[#211f1d]/90 border border-[#36332f] p-5 space-y-1.5">
                        <span className="block text-[9.5px] font-mono tracking-[0.22em] uppercase text-[#9e998e]">
                            {isDining
                                ? 'SEATING SERVICE'
                                : isMaritime
                                ? 'DEPARTURE TIDE'
                                : 'SCHEDULED SESSION'}
                        </span>
                        <p className="font-serif text-xl text-[#fcf9f4] font-normal">
                            {data.departureTide.time}
                        </p>
                        <p className="text-[11px] font-sans text-[#9e998e]">
                            {data.departureTide.dateDisplay}
                        </p>
                    </div>

                    {/* 3. Embarkation / Table Placement / Meeting Point */}
                    <div className="bg-[#211f1d]/90 border border-[#36332f] p-5 space-y-1.5">
                        <span className="block text-[9.5px] font-mono tracking-[0.22em] uppercase text-[#9e998e]">
                            {isDining
                                ? 'TABLE PLACEMENT'
                                : isMaritime
                                ? 'EMBARKATION'
                                : 'MEETING POINT'}
                        </span>
                        <p className="font-serif text-xl text-[#fcf9f4] font-normal">
                            {data.embarkation.location}
                        </p>
                        <p className="text-[11px] font-sans text-[#9e998e]">
                            {data.embarkation.detail}
                        </p>
                    </div>

                    {/* 4. Sovereign Folio / Direct Settlement */}
                    <div className="bg-[#211f1d]/90 border border-[#36332f] p-5 space-y-1.5">
                        <span className="block text-[9.5px] font-mono tracking-[0.22em] uppercase text-[#9e998e]">
                            {isLinkedFolio ? 'SOVEREIGN FOLIO' : 'DIRECT SETTLEMENT'}
                        </span>
                        <p className="font-serif text-xl text-[#fcf9f4] font-normal">
                            {data.sovereignFolio.suiteLabel}
                        </p>
                        <p className="text-[11px] font-sans text-[#bfa76f]">
                            {data.sovereignFolio.settlementNote}
                        </p>
                    </div>
                </div>
            </div>
        </section>
    );
}

export default ExperienceConfirmationHero;