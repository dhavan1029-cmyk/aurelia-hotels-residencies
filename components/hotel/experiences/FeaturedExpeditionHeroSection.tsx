import React from 'react';
import Image from 'next/image';
import Link from 'next/link';

// ============================================================================
// 1. DATA CONTRACTS & VIEWMODELS
// ============================================================================

export interface ExpeditionSchedulePill {
    id: string;
    slotTitle: string;
    timeDisplay: string;
    description: string;
}

export interface FeaturedExpeditionItem {
    id: string;
    slug: string;
    categoryTag: string;
    title: string;
    subtitle: string;
    narrative: string;
    priceFormatted: string;
    priceUnit: string;
    imageUrl: string;
    imageAlt: string;
    durationLabel: string;
    vesselBerth: string;
    commanderName: string;
    inclusionNotes: string[];
    scheduleSlots: ExpeditionSchedulePill[];
    ctaLabel?: string;
    ctaHref?: string;
}

export interface FeaturedExpeditionHeroSectionData {
    sectionEyebrow: string;
    sectionTitle: string;
    sanctuarySlug?: string;
    expedition?: FeaturedExpeditionItem | null;
}

export interface FeaturedExpeditionHeroSectionProps {
    data?: Partial<FeaturedExpeditionHeroSectionData>;
    sanctuarySlug?: string;
    expedition?: FeaturedExpeditionItem | null;
}

// ============================================================================
// 2. MASTER COMPONENT: FeaturedExpeditionHeroSection
// ============================================================================

export function FeaturedExpeditionHeroSection({
    data,
    sanctuarySlug: propSanctuarySlug,
    expedition: propExpedition,
}: FeaturedExpeditionHeroSectionProps) {
    const item = propExpedition !== undefined ? propExpedition : data?.expedition;
    const sanctuarySlug = propSanctuarySlug || data?.sanctuarySlug;

    // If no featured expedition exists for this sanctuary, suppress render
    if (!item) {
        return null;
    }

    const sectionEyebrow = data?.sectionEyebrow || 'FLAGSHIP MARITIME CHARTER • AMALFI WATERS';
    const sectionTitle = data?.sectionTitle || 'Private Riva Aquarama Faraglioni Expedition';

    // Primary Booking Route targeting /experiences/checkout
    const primaryBookingUrl =
        item.ctaHref ||
        `/experiences/checkout?experience=${encodeURIComponent(item.slug || item.id)}${
            sanctuarySlug ? `&sanctuary=${encodeURIComponent(sanctuarySlug)}` : ''
        }`;

    return (
        <section
            aria-labelledby="featured-expedition-heading"
            className="w-full bg-[#fcf9f4] pt-8 pb-12 sm:pb-16"
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-6 sm:space-y-8">
                {/* Section Eyebrow & Title */}
                <div className="space-y-2 border-b border-[#e8e4dc] pb-4">
                    <p className="text-[10px] sm:text-[10.5px] font-mono tracking-[0.24em] text-[#8e763b] uppercase">
                        {sectionEyebrow}
                    </p>
                    <h2
                        id="featured-expedition-heading"
                        className="text-2xl sm:text-3xl lg:text-4xl font-serif text-[#1f1e1d] tracking-tight"
                    >
                        {sectionTitle}
                    </h2>
                </div>

                {/* Hero Bento Container */}
                <div className="bg-white border border-[#e8e4dc] grid grid-cols-1 lg:grid-cols-12 overflow-hidden shadow-[0_4px_30px_rgba(31,30,29,0.04)]">
                    {/* Left: Full-Bleed Maritime Image Container (7 Cols) */}
                    <div className="lg:col-span-7 relative min-h-90ism:min-h-115in-h-full bg-[#1f1e1d]">
                        {item.imageUrl ? (
                            <Image
                                src={item.imageUrl}
                                alt={item.imageAlt || item.title}
                                fill
                                priority
                                sizes="(max-width: 1024px) 100vw, 58vw"
                                className="object-cover"
                            />
                        ) : (
                            <div className="absolute inset-0 flex items-center justify-center bg-[#22201e] text-[#8e763b] font-mono text-[10px] tracking-widest uppercase">
                                Sanctuary Maritime Archive
                            </div>
                        )}

                        {/* Top Left Flagship Badge */}
                        <div className="absolute top-4 left-4 sm:top-6 sm:left-6">
                            <span className="bg-[#1f1e1d]/90 text-[#fcf9f4] border border-white/10 px-3 py-1.5 text-[9.5px] font-mono tracking-[0.2em] uppercase backdrop-blur-xs">
                                {item.categoryTag || 'FLAGSHIP MARITIME EXPEDITION'}
                            </span>
                        </div>

                        {/* Bottom Left Scrim with Technical Berth Data */}
                        <div className="absolute inset-0 bg-linear-to-t from-[#1f1e1d]/90 via-transparent to-transparent flex items-end p-5 sm:p-7">
                            <div className="space-y-1 text-[#fcf9f4]">
                                <span className="text-[9px] font-mono tracking-[0.2em] text-[#dcdad5] uppercase block">
                                    BERTH ALLOCATION • COMMANDER
                                </span>
                                <p className="text-xs sm:text-[13px] font-mono">
                                    {item.vesselBerth} — {item.commanderName}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Right: Narrative, Inclusions & Inscription Rail (5 Cols) */}
                    <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col justify-between space-y-8 bg-white">
                        <div className="space-y-6">
                            {/* Tariff Header */}
                            <div className="space-y-1 border-b border-[#e8e4dc] pb-5">
                                <span className="text-[10px] font-mono tracking-[0.2em] text-[#8e763b] uppercase">
                                    EXCLUSIVE SANCTUARY CHARTER
                                </span>
                                <div className="flex items-baseline gap-2">
                                    <span className="text-3xl sm:text-4xl font-serif text-[#1f1e1d] tracking-tight">
                                        {item.priceFormatted}
                                    </span>
                                    <span className="text-[10px] font-mono tracking-[0.16em] text-[#716f6a] uppercase">
                                        {item.priceUnit}
                                    </span>
                                </div>
                            </div>

                            {/* Headline & Narrative */}
                            <div className="space-y-3">
                                <h3 className="text-xl sm:text-2xl font-serif text-[#1f1e1d] leading-snug">
                                    {item.title}
                                </h3>
                                <p className="text-[13px] leading-relaxed text-[#5c564f] font-sans font-light">
                                    {item.narrative}
                                </p>
                            </div>

                            {/* Curated Provisions Checklist */}
                            {item.inclusionNotes && item.inclusionNotes.length > 0 && (
                                <div className="space-y-2.5 pt-2">
                                    <span className="text-[9.5px] font-mono tracking-[0.2em] text-[#8e763b] uppercase block">
                                        COMPLIMENTARY ON-BOARD STAGING
                                    </span>
                                    <ul className="space-y-2 text-xs text-[#3f3d3a] font-sans">
                                        {item.inclusionNotes.map(function (note, nIdx) {
                                            return (
                                                <li key={nIdx} className="flex items-start gap-2.5">
                                                    <span className="text-[#8e763b] leading-tight text-xs">✦</span>
                                                    <span className="leading-snug">{note}</span>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </div>
                            )}

                            {/* Departure Slots Grid with Direct Deep-Links */}
                            {item.scheduleSlots && item.scheduleSlots.length > 0 && (
                                <div className="space-y-2.5 pt-2">
                                    <span className="text-[9.5px] font-mono tracking-[0.2em] text-[#8e763b] uppercase block">
                                        SELECT DEPARTURE HORIZON
                                    </span>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                        {item.scheduleSlots.map(function (slot) {
                                            const slotUrl = `${primaryBookingUrl}&slot=${encodeURIComponent(slot.id)}`;
                                            return (
                                                <Link
                                                    key={slot.id}
                                                    href={slotUrl}
                                                    className="p-3 bg-[#fcf9f4] hover:bg-[#f6f2ea] border border-[#e8e4dc] hover:border-[#8e763b] transition-all text-left group"
                                                >
                                                    <div className="flex items-center justify-between text-[9px] font-mono text-[#8e763b] uppercase tracking-wider mb-1">
                                                        <span>{slot.timeDisplay}</span>
                                                        <span className="opacity-0 group-hover:opacity-100 transition-opacity">→</span>
                                                    </div>
                                                    <p className="text-xs font-serif text-[#1f1e1d] font-normal leading-snug">
                                                        {slot.slotTitle}
                                                    </p>
                                                </Link>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Primary Inscription CTA Bar */}
                        <div className="pt-6 border-t border-[#e8e4dc] space-y-3">
                            <Link
                                href={primaryBookingUrl}
                                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#1f1e1d] hover:bg-[#34322e] text-[#fcf9f4] text-[11px] font-mono tracking-[0.2em] uppercase transition-all shadow-xs"
                            >
                                <span>{item.ctaLabel || 'Reserve & Inscribe Expedition'}</span>
                                <span className="text-xs text-[#bfa76f]">→</span>
                            </Link>

                            <p className="text-[10px] font-mono text-center text-[#7c756c] tracking-wider uppercase">
                                INSCRIBE TO ROOM FOLIO • NO UPFRONT GUARANTEE REQUIRED
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

export default FeaturedExpeditionHeroSection;

