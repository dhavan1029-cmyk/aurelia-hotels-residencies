import React from 'react';

export interface AccommodationsHeaderSanctuary {
    name: string;
    city: string;
    country: string;
    tagline?: string | null;
    description?: string | null;
    coordinates?: string | null;
}

export interface AccommodationsHeaderProps {
    sanctuary?: AccommodationsHeaderSanctuary | null;
    totalCategoriesCount?: number;
}

export function AccommodationsHeader({
    sanctuary,
    totalCategoriesCount,
}: AccommodationsHeaderProps) {
    const eyebrow = sanctuary
        ? `${sanctuary.name.toUpperCase()} • ${sanctuary.country.toUpperCase()}`
        : 'AURELIA GLOBAL PORTFOLIO • ALL SANCTUARIES';

    const description =
        sanctuary?.tagline ||
        sanctuary?.description ||
        (totalCategoriesCount
            ? `${totalCategoriesCount} oceanfront sanctuaries and private residences crafted for unhurried living.`
            : '18 oceanfront sanctuaries carved into cliffside limestone, crafted for unhurried living.');

    const coordinates = sanctuary?.coordinates || '40°37\'41.2"N • 14°29\'08.6"E';

    return (
        <header className="max-w-7xl mx-auto pt-8 sm:pt-12 pb-6 sm:pb-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                {/* Left: Master Heading Block */}
                <div className="max-w-2xl">
                    <span className="block text-[10px] sm:text-[11px] font-sans font-semibold uppercase tracking-[0.28em] text-[#8e763b] mb-3">
                        {eyebrow}
                    </span>
                    <h1 className="font-serif text-4xl sm:text-5xl lg:text-[54px] font-normal text-[#1f1e1d] tracking-tight leading-[1.06]">
                        Curated Suites &amp; Private Sanctuaries
                    </h1>
                    <p className="mt-3.5 text-sm sm:text-[15px] text-[#636058] font-sans leading-relaxed max-w-xl">
                        {description}
                    </p>
                </div>

                {/* Right: Coordinates & Live Reservation Pulse */}
                <div className="hidden md:flex flex-col lg:items-end lg:text-right shrink-0 pb-1">
                    <span className="block text-[10px] font-sans font-semibold uppercase tracking-[0.24em] text-[#8e8a82]">
                        {sanctuary ? 'SANCTUARY COORDINATES' : 'FLAGSHIP COORDINATES'}
                    </span>
                    <span className="font-mono text-xs sm:text-[13px] text-[#1f1e1d] font-medium tracking-wider mt-1">
                        {coordinates}
                    </span>
                    <div className="inline-flex items-center gap-2 mt-2">
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#8e763b] opacity-75" />
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#8e763b]" />
                        </span>
                        <span className="text-[10px] font-sans font-semibold uppercase tracking-[0.2em] text-[#8e763b]">
                            RESERVATIONS OPEN FOR 2026
                        </span>
                    </div>
                </div>
            </div>
        </header>
    );
}

export default AccommodationsHeader;