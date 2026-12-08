import React from 'react';
import Image from 'next/image';

export interface CraftsmanshipPillarItem {
    id: string;
    number: string;
    label: string;
    tag: string;
    title: string;
    description: string;
    footerLeft?: string;
    badges?: string[];
    imageUrl?: string;
    imageAlt?: string;
}

export interface EcologicalMetricItem {
    id: string;
    eyebrow: string;
    title: string;
    description: string;
}

export interface HeritageCraftsmanshipData {
    architecturalQuote: string;
    architecturalQuoteAuthor: string;
    architecturalQuoteRole: string;
    pillars: CraftsmanshipPillarItem[];
    ecologicalMetrics: EcologicalMetricItem[];
}

export interface HeritageCraftsmanshipPillarsProps {
    data?: Partial<HeritageCraftsmanshipData>;
}

const DEFAULT_PILLARS: CraftsmanshipPillarItem[] = [
    {
        id: 'pillar-01',
        number: '01',
        label: 'MONOLITHIC MATERIALITY',
        tag: 'VALSER QUARTZITE',
        title: 'Stone & Timber in Quiet Dialogue',
        description:
            'Dry-stacked Valser quartzite slabs and honed Roman travertine are precision-milled without synthetic sealants, allowing alpine frost and Mediterranean sun to patina each surface naturally over decades.',
        footerLeft: 'QUARRY ORIGIN: GRAUBÜNDEN & TIVOLI',
        imageUrl: '/images/travertine-detail.jpg',
        imageAlt: 'Carved monolithic stone and timber architectural detail',
    },
    {
        id: 'pillar-02',
        number: '02',
        label: 'ACOUSTIC & SENSORY SECLUSION',
        tag: '14 dB INTERIOR',
        title: 'Engineered Silence',
        description:
            'Triple-glazed acoustic chambers, subterranean thermal vaults, and heavy larch-lined thresholds isolate guests from wind and mechanical resonance, leaving only hearth crackle and glacial melt.',
        badges: ['SUBTERRANEAN THERMAL VAULTS', 'ZERO-ECHO LARCH'],
    },
    {
        id: 'pillar-03',
        number: '03',
        label: 'THE SOVEREIGN PATRON CHARTER',
        tag: 'CHARTER ART. IV',
        title: 'Generational Stewardship',
        description:
            'Residency at Aurelia is governed by a private architectural covenant: no exterior signage, no seasonal over-capacity, and perpetual preservation of surrounding alpine and coastal watersheds.',
        footerLeft: 'PATRON ACCESS • BY INVITATION',
    },
];

const DEFAULT_ECOLOGICAL_METRICS: EcologicalMetricItem[] = [
    {
        id: 'eco-geothermal',
        eyebrow: '100% CLOSED-LOOP',
        title: 'Geothermal',
        description:
            'Deep-bore alpine heat exchange warms all stone floors and thermal pools.',
    },
    {
        id: 'eco-carbon',
        eyebrow: 'LOCAL EXTRACTION',
        title: 'Zero-Carbon',
        description:
            'All quartzite sourced within 42km, eliminating long-haul freight emissions.',
    },
    {
        id: 'eco-biodiversity',
        eyebrow: 'BIODIVERSITY',
        title: 'Flora Recovery',
        description:
            'Native Swiss stone pine and alpine lichen restored across 14 hectares.',
    },
];

export function HeritageCraftsmanshipPillars({
    data,
}: HeritageCraftsmanshipPillarsProps) {
    const pillars = data?.pillars?.length ? data.pillars : DEFAULT_PILLARS;
    const primaryPillar = pillars[0];
    const secondaryPillars = pillars.slice(1, 3);

    const ecologicalMetrics = data?.ecologicalMetrics?.length
        ? data.ecologicalMetrics
        : DEFAULT_ECOLOGICAL_METRICS;

    const quote =
        data?.architecturalQuote ||
        'We did not design a hotel to sit upon the ridge; we excavated a quiet vessel that belongs to the mountain’s own geological memory.';
    const quoteAuthor = data?.architecturalQuoteAuthor || 'Atelier Lead Architect';
    const quoteRole = data?.architecturalQuoteRole || 'PETER ZUMTHOR ATELIER COLLABORATION';

    return (
        <section
            aria-labelledby="craftsmanship-heading"
            className="w-full bg-[#fcf9f4] text-[#1f1e1d] border-b border-[#e8e4dc]"
        >
            <div className="max-w-7xl mx-auto px-6 sm:px-8 py-16 lg:py-24 space-y-16 lg:space-y-24">
                {/* 1. Three Pillars of Craftsmanship */}
                <div className="space-y-10">
                    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#e8e4dc] pb-8">
                        <div className="space-y-2">
                            <span className="block text-[10px] font-mono tracking-[0.25em] uppercase text-[#8e763b] font-semibold">
                                ARCHITECTURAL DOCTRINE
                            </span>
                            <h2
                                id="craftsmanship-heading"
                                className="font-serif text-3xl sm:text-4xl font-normal tracking-tight text-[#1f1e1d]"
                            >
                                Three Pillars of Craftsmanship
                            </h2>
                        </div>
                        <p className="font-sans text-sm text-[#52504b] max-w-md leading-relaxed">
                            Every Aurelia sanctuary is conceived as a permanent geological
                            intervention—built from the quarry outward to honor its topography.
                        </p>
                    </div>

                    {/* Asymmetric 3-Pillar Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        {/* Left: Featured Pillar 01 */}
                        {primaryPillar && (
                            <article className="lg:col-span-6 bg-[#f6f3ee] border border-[#e8e4dc] flex flex-col justify-between">
                                {primaryPillar.imageUrl && (
                                    <div className="relative w-full h-64 sm:h-80 overflow-hidden border-b border-[#e8e4dc]">
                                        <Image
                                            src={primaryPillar.imageUrl}
                                            alt={primaryPillar.imageAlt || primaryPillar.title}
                                            fill
                                            sizes="(max-width: 1024px) 100vw, 50vw"
                                            className="object-cover"
                                        />
                                    </div>
                                )}

                                <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between space-y-6">
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between gap-4">
                                            <span className="text-[10px] font-mono tracking-[0.22em] uppercase text-[#8e763b] font-semibold">
                                                {primaryPillar.number} • {primaryPillar.label}
                                            </span>
                                            <span className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#716f6a]">
                                                {primaryPillar.tag}
                                            </span>
                                        </div>

                                        <h3 className="font-serif text-2xl font-normal text-[#1f1e1d]">
                                            {primaryPillar.title}
                                        </h3>

                                        <p className="font-sans text-sm text-[#52504b] leading-relaxed">
                                            {primaryPillar.description}
                                        </p>
                                    </div>

                                    {primaryPillar.footerLeft && (
                                        <div className="pt-4 border-t border-[#e8e4dc] flex items-center justify-between text-[10px] font-mono tracking-[0.18em] uppercase text-[#716f6a]">
                                            <span>{primaryPillar.footerLeft}</span>
                                            <span className="text-[#8e763b]">✦</span>
                                        </div>
                                    )}
                                </div>
                            </article>
                        )}

                        {/* Right: Stacked Pillars 02 & 03 */}
                        <div className="lg:col-span-6 flex flex-col gap-6">
                            {secondaryPillars.map(function (pillar) {
                                return (
                                    <article
                                        key={pillar.id}
                                        className="flex-1 bg-[#f6f3ee] border border-[#e8e4dc] p-6 sm:p-8 flex flex-col justify-between space-y-6"
                                    >
                                        <div className="space-y-3">
                                            <div className="flex items-center justify-between gap-4">
                                                <span className="text-[10px] font-mono tracking-[0.22em] uppercase text-[#8e763b] font-semibold">
                                                    {pillar.number} • {pillar.label}
                                                </span>
                                                <span className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#716f6a]">
                                                    {pillar.tag}
                                                </span>
                                            </div>

                                            <h3 className="font-serif text-2xl font-normal text-[#1f1e1d]">
                                                {pillar.title}
                                            </h3>

                                            <p className="font-sans text-sm text-[#52504b] leading-relaxed">
                                                {pillar.description}
                                            </p>
                                        </div>

                                        <div className="pt-4 border-t border-[#e8e4dc]">
                                            {pillar.badges && pillar.badges.length > 0 ? (
                                                <div className="flex flex-wrap gap-2">
                                                    {pillar.badges.map(function (badge) {
                                                        return (
                                                            <span
                                                                key={badge}
                                                                className="px-2.5 py-1 bg-[#fcf9f4] border border-[#e8e4dc] text-[9.5px] font-mono tracking-[0.16em] uppercase text-[#52504b]"
                                                            >
                                                                {badge}
                                                            </span>
                                                        );
                                                    })}
                                                </div>
                                            ) : (
                                                <div className="flex items-center justify-between text-[10px] font-mono tracking-[0.18em] uppercase text-[#716f6a]">
                                                    <span>{pillar.footerLeft}</span>
                                                    <span className="text-[#8e763b]">✦</span>
                                                </div>
                                            )}
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* 2. Precision in Stone & Stewardship — Ecological Custodianship */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
                    {/* Left: Architectural Quote Card */}
                    <blockquote className="lg:col-span-5 bg-[#f6f3ee] border border-[#e8e4dc] p-8 sm:p-10 flex flex-col justify-between space-y-8">
                        <div className="space-y-4">
                            <span className="block font-serif text-3xl text-[#8e763b] leading-none">
                                &ldquo;
                            </span>
                            <p className="font-serif text-xl sm:text-2xl text-[#1f1e1d] leading-snug">
                                {quote}
                            </p>
                        </div>

                        <footer className="pt-5 border-t border-[#e8e4dc] space-y-1">
                            <p className="font-serif text-sm font-medium text-[#1f1e1d]">
                                {quoteAuthor}
                            </p>
                            <p className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#716f6a]">
                                {quoteRole}
                            </p>
                        </footer>
                    </blockquote>

                    {/* Right: Ecological Custodianship Strip */}
                    <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
                        <div className="space-y-2">
                            <span className="block text-[10px] font-mono tracking-[0.25em] uppercase text-[#8e763b] font-semibold">
                                PRECISION IN STONE &amp; STEWARDSHIP
                            </span>
                            <h3 className="font-serif text-2xl sm:text-3xl font-normal text-[#1f1e1d]">
                                Ecological Custodianship
                            </h3>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-1">
                            {ecologicalMetrics.map(function (metric) {
                                return (
                                    <div
                                        key={metric.id}
                                        className="bg-[#f6f3ee] border border-[#e8e4dc] p-5 flex flex-col justify-between space-y-4"
                                    >
                                        <div className="space-y-2">
                                            <span className="block text-[9.5px] font-mono tracking-[0.2em] uppercase text-[#8e763b] font-semibold">
                                                {metric.eyebrow}
                                            </span>
                                            <h4 className="font-serif text-lg text-[#1f1e1d]">
                                                {metric.title}
                                            </h4>
                                        </div>
                                        <p className="font-sans text-xs text-[#52504b] leading-relaxed">
                                            {metric.description}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

export default HeritageCraftsmanshipPillars;
