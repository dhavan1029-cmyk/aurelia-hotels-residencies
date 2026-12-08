import React from 'react';
import Image from 'next/image';

export interface HeritageHeroData {
    name: string;
    eyebrow: string;
    accolades: string[];
    architect: string;
    manifesto: string;
    description?: string | null;
    heroImage: string;
    heroAlt: string;
    elevationDisplay?: string;
    coordinatesDisplay?: string;
}

export interface HeritageHeroAndManifestoProps {
    data: HeritageHeroData;
}

export function HeritageHeroAndManifesto({ data }: HeritageHeroAndManifestoProps) {
    const primaryAccolade = data.accolades[0];

    return (
        <section aria-labelledby="heritage-hero-heading" className="w-full bg-[#191817] text-[#fcf9f4]">
            {/* Full-Bleed Architectural Hero */}
            <div className="relative w-full min-h-135 lg:min-h-155 flex items-end overflow-hidden">
                <Image
                    src={data.heroImage}
                    alt={data.heroAlt}
                    fill
                    priority
                    sizes="100vw"
                    className="object-cover opacity-75"
                />
                <div className="absolute inset-0 bg-linear-to-t from-[#191817] via-[#191817]/45 to-black/25" />

                <div className="relative z-10 w-full max-w-7xl mx-auto px-6 sm:px-8 pb-12 pt-28 lg:pb-16">
                    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
                        {/* Left: Eyebrow, Accolade, Title & Manifesto */}
                        <div className="max-w-2xl space-y-4">
                            <div className="flex flex-wrap items-center gap-3">
                                <span className="text-[10px] font-mono tracking-[0.25em] uppercase text-[#bfa76f] font-semibold">
                                    {data.eyebrow}
                                </span>
                                {primaryAccolade && (
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#262422]/90 border border-[#bfa76f]/40 text-[10px] font-mono tracking-[0.14em] uppercase text-[#fcf9f4]">
                                        <span className="text-[#bfa76f]">✦</span>
                                        {primaryAccolade}
                                    </span>
                                )}
                            </div>

                            <h1
                                id="heritage-hero-heading"
                                className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal tracking-tight leading-[1.08] text-[#fcf9f4]"
                            >
                                {data.name}
                            </h1>

                            <p className="font-serif italic text-lg sm:text-xl text-[#dcdad5] leading-relaxed">
                                &ldquo;{data.manifesto}&rdquo;
                            </p>
                        </div>

                        {/* Right: Architectural Authorship Card */}
                        <div className="w-full lg:w-80 bg-[#211f1c]/90 backdrop-blur-xs border border-[#3a3630] p-5 space-y-2 shrink-0">
                            <span className="block text-[9px] font-mono tracking-[0.24em] uppercase text-[#bfa76f]">
                                ARCHITECTURAL AUTHORSHIP
                            </span>
                            <p className="font-serif text-lg text-[#fcf9f4] leading-snug">
                                {data.architect}
                            </p>
                            {(data.elevationDisplay || data.coordinatesDisplay) && (
                                <p className="text-[10px] font-mono tracking-[0.16em] uppercase text-[#9c9489] pt-1 border-t border-[#3a3630]">
                                    {[data.elevationDisplay, data.coordinatesDisplay]
                                        .filter(Boolean)
                                        .join(' • ')}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Subtle Editorial Description Strip */}
            <div className="bg-[#fcf9f4] text-[#1f1e1d] border-b border-[#e8e4dc]">
                <div className="max-w-7xl mx-auto px-6 sm:px-8 py-8 lg:py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <p className="font-sans text-sm sm:text-base text-[#52504b] leading-relaxed max-w-3xl">
                        {data.description}
                    </p>
                    <span className="text-[10px] font-mono tracking-[0.22em] uppercase text-[#8e763b] shrink-0">
                        MONOLITHIC HERITAGE ARCHIVE
                    </span>
                </div>
            </div>
        </section>
    );
}

export default HeritageHeroAndManifesto;
