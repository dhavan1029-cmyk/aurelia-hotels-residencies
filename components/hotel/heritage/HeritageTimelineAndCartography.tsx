import React from 'react';
import Image from 'next/image';
import Link from 'next/link';

export interface SanctuaryTimelineItem {
    id: string;
    slug: string;
    year: string;
    code: string;
    regionTag: string;
    name: string;
    description?: string | null;
    imageUrl: string;
    imageAlt: string;
}

export interface ArrivalCartographyData {
    sanctuaryName: string;
    city: string;
    coordinatesDisplay: string;
    mapUrl?: string | null;
    privateJetAirport: string;
    helipadCoordinates: string;
    chauffeurNotice: string;
    contactEmail: string;
}

export interface HeritageTimelineAndCartographyProps {
    activeSanctuarySlug: string;
    timelineItems: SanctuaryTimelineItem[];
    cartography: ArrivalCartographyData;
}

export function HeritageTimelineAndCartography({
    activeSanctuarySlug,
    timelineItems,
    cartography,
}: HeritageTimelineAndCartographyProps) {
    const normalizedActiveSlug = activeSanctuarySlug.toLowerCase();

    return (
        <section
            aria-labelledby="timeline-cartography-heading"
            className="w-full bg-[#fcf9f4] text-[#1f1e1d] border-b border-[#e8e4dc]"
        >
            <div className="max-w-7xl mx-auto px-6 sm:px-8 py-16 lg:py-24 space-y-12">
                {/* Section Header */}
                <div className="space-y-2 border-b border-[#e8e4dc] pb-8">
                    <span className="block text-[10px] font-mono tracking-[0.25em] uppercase text-[#8e763b] font-semibold">
                        PORTFOLIO CHRONICLE &amp; ARRIVAL
                    </span>
                    <h2
                        id="timeline-cartography-heading"
                        className="font-serif text-3xl sm:text-4xl font-normal tracking-tight text-[#1f1e1d]"
                    >
                        Sanctuaries Timeline &amp; Cartography
                    </h2>
                </div>

                {/* Split Layout: Timeline (Left) & Arrival Cartography (Right) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
                    {/* Left: Sanctuaries Portfolio Timeline (7 cols) */}
                    <div className="lg:col-span-7 space-y-4">
                        {timelineItems.map(function (item) {
                            const isCurrent = item.slug.toLowerCase() === normalizedActiveSlug;

                            return (
                                <Link
                                    key={item.id}
                                    href={`/heritage?sanctuary=${encodeURIComponent(item.slug)}`}
                                    prefetch={false}
                                    className={`group block bg-[#f6f3ee] border p-4 sm:p-5 transition-colors duration-200 ${
                                        isCurrent
                                            ? 'border-[#8e763b] bg-[#f4efe6]'
                                            : 'border-[#e8e4dc] hover:border-[#c5a86a]'
                                    }`}
                                >
                                    <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-center">
                                        {/* Thumbnail */}
                                        <div className="relative w-full sm:w-44 h-36 sm:h-28 overflow-hidden border border-[#e8e4dc] shrink-0 bg-[#191817]">
                                            <Image
                                                src={item.imageUrl}
                                                alt={item.imageAlt}
                                                fill
                                                sizes="(max-width: 640px) 100vw, 176px"
                                                className="object-cover transition-transform duration-500 group-hover:scale-105"
                                            />
                                        </div>

                                        {/* Details */}
                                        <div className="flex-1 space-y-2">
                                            <div className="flex items-center justify-between gap-3">
                                                <span
                                                    className={`text-[10px] font-mono tracking-[0.2em] uppercase font-semibold ${
                                                        isCurrent ? 'text-[#8e763b]' : 'text-[#716f6a]'
                                                    }`}
                                                >
                                                    {item.year} • {item.code}
                                                </span>
                                                <span className="text-[9.5px] font-mono tracking-[0.18em] uppercase text-[#716f6a]">
                                                    {item.regionTag}
                                                </span>
                                            </div>

                                            <h3 className="font-serif text-xl font-normal text-[#1f1e1d] group-hover:text-[#8e763b] transition-colors">
                                                {item.name}
                                            </h3>

                                            {item.description && (
                                                <p className="font-sans text-xs sm:text-sm text-[#52504b] leading-relaxed line-clamp-2">
                                                    {item.description}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>

                    {/* Right: Arrival Cartography Card (5 cols) */}
                    <aside className="lg:col-span-5 bg-[#f6f3ee] border border-[#e8e4dc] p-6 sm:p-8 space-y-6">
                        <div className="flex items-center justify-between border-b border-[#e8e4dc] pb-4">
                            <span className="text-[10px] font-mono tracking-[0.25em] uppercase text-[#8e763b] font-semibold">
                                CARTOGRAPHY &amp; ARRIVAL
                            </span>
                            <a
                                href={cartography.mapUrl ?? undefined}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[10px] font-mono tracking-[0.16em] uppercase text-[#716f6a] hover:text-[#1f1e1d] transition-colors"
                            >
                                VIEW MAP ↗
                            </a>
                        </div>

                        <div className="space-y-1.5">
                            <h3 className="font-serif text-2xl font-normal text-[#1f1e1d]">
                                {cartography.city} Coordinates
                            </h3>
                            <p className="text-xs font-mono tracking-[0.18em] text-[#8e763b]">
                                {cartography.coordinatesDisplay}
                            </p>
                        </div>

                        <div className="space-y-4 pt-2 border-t border-[#e8e4dc]">
                            {/* Private Aviation */}
                            <div className="space-y-1">
                                <span className="block text-[9.5px] font-mono tracking-[0.2em] uppercase text-[#716f6a]">
                                    PRIVATE AVIATION
                                </span>
                                <p className="font-sans text-sm text-[#1f1e1d] leading-relaxed">
                                    {cartography.privateJetAirport}
                                </p>
                            </div>

                            {/* Helipad Approach */}
                            <div className="space-y-1">
                                <span className="block text-[9.5px] font-mono tracking-[0.2em] uppercase text-[#716f6a]">
                                    PRIVATE HELIPAD
                                </span>
                                <p className="font-mono text-xs text-[#1f1e1d] tracking-wider">
                                    {cartography.helipadCoordinates}
                                </p>
                            </div>

                            {/* Chauffeur Logistics */}
                            <div className="space-y-1">
                                <span className="block text-[9.5px] font-mono tracking-[0.2em] uppercase text-[#716f6a]">
                                    GROUND TRANSFER
                                </span>
                                <p className="font-sans text-sm text-[#52504b] leading-relaxed">
                                    {cartography.chauffeurNotice}
                                </p>
                            </div>
                        </div>

                        <div className="pt-4 border-t border-[#e8e4dc]">
                            <a
                                href={`mailto:${cartography.contactEmail}?subject=${encodeURIComponent(
                                    `Private Flight Brief — ${cartography.sanctuaryName}`
                                )}`}
                                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-[#fcf9f4] border border-[#1f1e1d] text-[11px] font-mono tracking-[0.2em] uppercase text-[#1f1e1d] hover:bg-[#1f1e1d] hover:text-[#fcf9f4] transition-colors"
                            >
                                Request Private Flight Brief →
                            </a>
                        </div>
                    </aside>
                </div>
            </div>
        </section>
    );
}

export default HeritageTimelineAndCartography;