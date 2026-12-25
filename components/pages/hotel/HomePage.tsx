import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Footer } from '@/components/layout/Footer';
import { BookingBar } from '@/components/hotel/BookingBar';
import { SuiteCard } from '@/components/hotel/SuiteCard';
import { SanctuarySelectorStrip } from '@/components/hotel/SanctuarySelectorStrip';
import { getSanctuaryBySlug } from '@/lib/data/sanctuariesCatalog';
import { prisma } from '@/lib/config/prisma';
import { mapAccommodationCategoriesToSuiteCards } from '@/lib/hotel/mappers/accommodationsMapper';
import type { AccommodationBookingContext } from '@/lib/hotel/mappers/AccommodationDetailsMapper';
import type { Prisma } from '@/app/generated/prisma/client';

// ============================================================================
// 1. EXACT PRISMA TYPE CONTRACTS
// ============================================================================

export type AccommodationWithDetails = Prisma.AccommodationCategoryGetPayload<{
    include: {
        sanctuary: {
            select: {
                id: true;
                name: true;
                slug: true;
                code: true;
                currency: true;
            };
        };
        roomUnits: true;
    };
}>;

export interface HomePageProps {
    searchParams?: Promise<{
        sanctuary?: string;
        checkIn?: string;
        checkOut?: string;
        guests?: string;
    }>;
}

// ============================================================================
// 2. HELPER UTILITIES: Safe Json Extractors for Actual Schema Fields
// ============================================================================

interface SanctuaryMediaData {
    heroImage?: string;
    heroAlt?: string;
    gallery?: string[];
}

interface SanctuaryEditorialData {
    monographShort?: string;
    climateNote?: string;
    elevation?: string;
    seasonalityTag?: string;
}

interface DiningMediaData {
    heroImage?: string;
    heroAlt?: string;
    secondaryImage?: string;
}

function parseJsonField<T>(field: unknown, fallback: T): T {
    if (!field) return fallback;
    if (typeof field === 'object') return field as T;
    try {
        return JSON.parse(String(field)) as T;
    } catch {
        return fallback;
    }
}

// ============================================================================
// 3. SUB-COMPONENT: Empty Enclave Suites Architectural Notice
// ============================================================================

function EmptySuitesNotice({ sanctuaryName, contactPhone }: { sanctuaryName: string; contactPhone: string }) {
    return (
        <div className="w-full bg-white border border-[#e8e4dc] p-10 sm:p-14 text-center space-y-5 shadow-[0_4px_24px_rgba(31,30,29,0.02)]">
            <div className="w-10 h-10 mx-auto rounded-full bg-[#f6f2ea] border border-[#ded9ce] flex items-center justify-center text-[#8e763b]">
                <span className="font-serif text-lg leading-none">✦</span>
            </div>
            <div className="space-y-2 max-w-md mx-auto">
                <span className="text-[10px] font-mono tracking-[0.25em] text-[#8e763b] uppercase block">
                    RESIDENTIAL SECLUSION • SEASONAL AVAILABILITY
                </span>
                <h3 className="text-xl sm:text-2xl font-serif text-[#1f1e1d] tracking-tight">
                    All Enclaves Reserved or Under Calibration
                </h3>
                <p className="text-xs sm:text-[13px] leading-relaxed text-[#6e685f] font-sans font-light">
                    Accommodations for {sanctuaryName} are currently held for private sovereign buyouts. Consult the Majordomo desk to arrange an individual docket.
                </p>
            </div>
            <div className="pt-2">
                <a
                    href={`tel:${contactPhone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#1f1e1d] hover:bg-[#343230] text-[#fcf9f4] text-[10px] font-mono tracking-[0.2em] uppercase transition-colors"
                >
                    <span>Telephone Direct ({contactPhone})</span>
                    <span className="text-xs">→</span>
                </a>
            </div>
        </div>
    );
}

// ============================================================================
// 4. MASTER HOMEPAGE SERVER COMPONENT
// ============================================================================

export async function HomePage({ searchParams }: HomePageProps = {}) {
    // 1. Resolve search parameters defensively (Supports Next.js 15+ promise searchParams)
    const resolvedParams = searchParams ? await searchParams : {};
    const rawSanctuaryParam = resolvedParams.sanctuary?.toLowerCase() || '';

    // Match catalog specification by slug or fallback
    const catalogSpec = getSanctuaryBySlug(rawSanctuaryParam);
    const activeSlug = catalogSpec.slug;

    // 2. Fetch authentic Sanctuary, Accommodations, and Dining from Prisma
    let sanctuaryRecord: Prisma.SanctuaryGetPayload<{
        include: {
            diningVenues: true;
        };
    }> | null = null;

    let accommodations: AccommodationWithDetails[] = [];

    try {
        const [sanctuaryRes, accommodationsRes] = await Promise.all([
            prisma.sanctuary.findFirst({
                where: {
                    OR: [
                        { slug: activeSlug },
                        { code: catalogSpec.code },
                    ],
                },
                include: {
                    diningVenues: {
                        orderBy: {
                            michelinStars: 'desc',
                        },
                    },
                },
            }),
            prisma.accommodationCategory.findMany({
                where: {
                    sanctuary: {
                        OR: [
                            { slug: activeSlug },
                            { code: catalogSpec.code },
                        ],
                    },
                },
                include: {
                    sanctuary: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            code: true,
                            currency: true,
                        },
                    },
                    roomUnits: true,
                },
                orderBy: {
                    basePriceNightly: 'desc',
                },
                take: 2
            }),
        ]);

        sanctuaryRecord = sanctuaryRes;
        accommodations = accommodationsRes || [];
    } catch {
        sanctuaryRecord = null;
        accommodations = [];
    }

    // 3. Extract actual values strictly from Sanctuary table and its JSON fields
    const sanctuaryName = sanctuaryRecord?.name || catalogSpec.name;
    const sanctuaryCode = sanctuaryRecord?.code || catalogSpec.code;
    const sanctuaryTagline = sanctuaryRecord?.tagline || catalogSpec.tagline;
    const sanctuaryCurrency = sanctuaryRecord?.currency || (sanctuaryRecord?.country === 'Switzerland' ? 'CHF' : 'EUR');
    const currencySymbol = sanctuaryCurrency === 'CHF' ? 'CHF ' : '€';
    const contactPhone = sanctuaryRecord?.contactPhone || catalogSpec.majordomoDirectPhone || '+39 089 875 111';

    // Format coordinates from actual Float fields: latitude & longitude
    const lat = sanctuaryRecord?.latitude ?? 40.6281;
    const lng = sanctuaryRecord?.longitude ?? 14.485;
    const coordinatesDisplay = `${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E`;

    // Parse Sanctuary mediaData & editorial Json fields safely
    const sanctuaryMedia = parseJsonField<SanctuaryMediaData>(sanctuaryRecord?.mediaData, {
        heroImage: catalogSpec.heroImage || '/limestone-villa.png',
        heroAlt: `${sanctuaryName} architecture and sea view`,
    });

    // console.log('Sanctuary Media:', sanctuaryMedia);

    const heroImage = sanctuaryMedia.heroImage || catalogSpec.heroImage || '/limestone-villa.png';
    const heroAlt = sanctuaryMedia.heroAlt || `${sanctuaryName} architecture and sea view`;

    const sanctuaryEditorial = parseJsonField<SanctuaryEditorialData>(sanctuaryRecord?.editorial, {
        monographShort: sanctuaryRecord?.description || catalogSpec.monographShort,
        climateNote: catalogSpec.climateNote || 'Mediterranean Microclimate',
        elevation: catalogSpec.elevation || '180m Above Sea Level',
        seasonalityTag: catalogSpec.seasonalityTag || 'Spring – Autumn Residency',
    });
    const monographText = sanctuaryEditorial.monographShort || sanctuaryRecord?.description || catalogSpec.monographShort;

    // 4. Map Database Entities to Master & Coastal Suite ViewModels
    const targetMasterSlug = accommodations[0]?.slug || '';
    const { masterSuite, coastalSuites } = accommodations.length > 0
        ? mapAccommodationCategoriesToSuiteCards(accommodations, targetMasterSlug)
        : { masterSuite: undefined, coastalSuites: [] };

    // 5. Compute Standard Initial Booking Window
    const now = Date.now();
    const defaultCheckInDate = resolvedParams.checkIn || new Date(now + 14 * 86400000).toISOString().split('T')[0];
    const defaultCheckOutDate = resolvedParams.checkOut || new Date(now + 19 * 86400000).toISOString().split('T')[0];
    const defaultNightsCount = 5;
    const defaultGuestsCount = resolvedParams.guests ? parseInt(resolvedParams.guests, 10) : 2;

    // 6. Construct Typed Master Suite Booking Context
    const masterBookingParams: AccommodationBookingContext = {
        sanctuaryId: masterSuite?.sanctuaryId || sanctuaryRecord?.id || catalogSpec.id,
        sanctuarySlug: masterSuite?.sanctuarySlug || activeSlug,
        sanctuaryName: masterSuite?.sanctuaryName || sanctuaryName,
        accommodationId: masterSuite?.id || 'suite-master',
        suiteSlug: masterSuite?.slug || targetMasterSlug,
        suiteName: masterSuite?.name || sanctuaryName,
        checkInDate: defaultCheckInDate,
        checkOutDate: defaultCheckOutDate,
        nightsCount: defaultNightsCount,
        guestsCount: defaultGuestsCount,
        baseRateNightly: masterSuite?.pricePerNight || 0,
        currency: sanctuaryCurrency,
        currencySymbol: currencySymbol,
    };

    // 7. Resolve Primary Dining Venue directly from actual DiningVenue model
    const diningRecord = sanctuaryRecord?.diningVenues?.[0] || null;
    const diningMedia = parseJsonField<DiningMediaData>(diningRecord?.mediaData, {
        heroImage: heroImage,
        heroAlt: diningRecord?.name || 'Sanctuary Dining Room',
        secondaryImage: heroImage,
    });

    const hasAccommodations = Boolean(masterSuite) || coastalSuites.length > 0;

    return (
        <div className="min-h-screen bg-[#fcf9f4] text-[#1f1e1d] flex flex-col font-sans selection:bg-[#bfa76f] selection:text-white">
            {/* ========================================================================= */}
            {/* 1. FUNCTIONAL MULTI-SANCTUARY SELECTOR STRIP                              */}
            {/* ========================================================================= */}
            <SanctuarySelectorStrip
                activeSanctuarySlug={activeSlug}
                targetRoute="/"
            />

            {/* ========================================================================= */}
            {/* 2. DYNAMIC EDITORIAL HERO SECTION                                         */}
            {/* ========================================================================= */}
            <header className="relative w-full min-h-[90vh] lg:min-h-[94vh] flex flex-col justify-between overflow-hidden bg-[#181716]">
                {/* Hero Photography */}
                <div className="absolute inset-0 z-0">
                    <Image
                        src={heroImage}
                        alt={heroAlt}
                        fill
                        priority
                        quality={95}
                        sizes="100vw"
                        className="object-cover object-center transform scale-[1.01] transition-transform duration-1000 ease-out"
                    />

                    {/* Architectural Vignette & Editorial Grain Layers */}
                    <div className="absolute inset-0 bg-black/40" />
                    <div className="absolute inset-0 bg-linear-to-t from-[#181716] via-black/40 to-black/25" />
                    <div className="absolute inset-0 bg-linear-to-r from-black/70 via-black/30 to-transparent" />
                </div>

                {/* Spatial Top Padding for Global Navigation */}
                <div className="relative z-10 h-12 lg:h-16 w-full" aria-hidden="true" />

                {/* Central Editorial Monograph Container */}
                <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1 flex flex-col justify-center">
                    <div className="max-w-3xl space-y-6">
                        {/* Enclave Metadata Pill: code • name • lat/lng coordinates from DB */}
                        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-black/50 backdrop-blur-md border border-white/20 text-[#fcf9f4] shadow-sm">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#bfa76f] animate-pulse" />
                            <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.28em] font-mono font-medium text-white/90">
                                {sanctuaryCode} • {sanctuaryName} • {coordinatesDisplay}
                            </span>
                        </div>

                        {/* Master Serif Headline: tagline directly from Sanctuary */}
                        <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl lg:text-[70px] leading-[1.06] text-white font-normal tracking-tight drop-shadow-md">
                            {sanctuaryTagline}
                        </h1>

                        {/* Monograph Narrative Excerpt */}
                        <p className="text-sm sm:text-base md:text-[17px] leading-relaxed text-[#fcf9f4]/90 font-sans max-w-2xl font-light drop-shadow">
                            {monographText}
                        </p>

                        {/* Action Callouts Strip */}
                        <div className="pt-2 flex flex-wrap items-center gap-4 sm:gap-6">
                            <Link
                                href={`/accommodations?sanctuary=${encodeURIComponent(activeSlug)}`}
                                className="inline-flex items-center gap-2.5 px-8 py-4 bg-[#bfa76f] hover:bg-[#a99159] text-white font-mono text-[11px] font-semibold uppercase tracking-[0.2em] rounded-xs transition-all duration-300 shadow-xl hover:-translate-y-0.5"
                            >
                                <span>RESERVE SANCTUARY SUITE</span>
                                <span className="text-sm font-normal">→</span>
                            </Link>

                            <Link
                                href={`/experiences?sanctuary=${encodeURIComponent(activeSlug)}`}
                                className="group inline-flex items-center gap-2 text-white hover:text-[#bfa76f] font-mono text-[11px] font-semibold uppercase tracking-[0.2em] transition-colors py-2"
                            >
                                <span>SIGNATURE ENCOUNTERS</span>
                                <span className="text-sm font-normal transform transition-transform duration-300 group-hover:translate-x-1">
                                    →
                                </span>
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Telemetry Footnote Bar */}
                <div className="relative z-10 w-full border-t border-white/10 bg-black/40 backdrop-blur-xs py-3 px-4 sm:px-8">
                    <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 text-[9.5px] font-mono tracking-[0.2em] text-white/70 uppercase">
                        <span>SEASONALITY: {sanctuaryEditorial.seasonalityTag || 'ALL YEAR SECLUSION'}</span>
                        <span>
                            MICHELIN DINING:{' '}
                            {diningRecord
                                ? `${diningRecord.name.toUpperCase()} (${diningRecord.michelinStars ? `${diningRecord.michelinStars} STARS` : 'AUTHENTIC'})`
                                : 'PRIVATE DINING IN-RESIDENCE'}
                        </span>
                        <span>MAJORDOMO DIRECT: {contactPhone}</span>
                    </div>
                </div>
            </header>

            {/* ========================================================================= */}
            {/* 3. RESPONSIVE FLOATING BOOKING BAR CONSOLE                                */}
            {/* ========================================================================= */}
            <div className="relative -mt-10 sm:-mt-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full z-20">
                <BookingBar
                    preselectedSanctuary={rawSanctuaryParam}
                    defaultCheckIn={defaultCheckInDate}
                    defaultCheckOut={defaultCheckOutDate}
                    defaultGuests={defaultGuestsCount}
                />
            </div>

            {/* ========================================================================= */}
            {/* 4. THE AURELIA MANIFESTO & TERROIR STATEMENT                              */}
            {/* ========================================================================= */}
            <section className="max-w-5xl mx-auto px-6 py-20 sm:py-28 text-center">
                <div className="space-y-6">
                    <span className="block text-[10.5px] sm:text-[11.5px] font-mono font-semibold uppercase tracking-[0.35em] text-[#8e763b]">
                        THE AURELIA MANIFESTO • TERROIR {sanctuaryCode}
                    </span>

                    <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl font-normal text-[#1f1e1d] tracking-tight leading-[1.12]">
                        An Architecture of Quiet Unhurried Grace
                    </h2>

                    <blockquote className="mt-8 font-serif italic text-base sm:text-lg md:text-[19px] text-[#55524d] font-light leading-9 max-w-3xl mx-auto">
                        “True luxury is neither rushed nor ostentatious. Chiseled into living cliffside limestone and glacial stone shelves, Aurelia celebrates natural stone, the restorative quiet of solitude, and intuitive hospitality that anticipates every desire without ceremony.”
                    </blockquote>

                    <div className="pt-4 flex items-center justify-center gap-6 text-[10px] font-mono tracking-[0.2em] text-[#8e763b] uppercase">
                        <span>CLIMATE: {sanctuaryEditorial.climateNote || 'MEDITERRANEAN MICROCLIMATE'}</span>
                        <span>•</span>
                        <span>ELEVATION: {sanctuaryEditorial.elevation || 'COASTAL SHORELINE'}</span>
                    </div>
                </div>
            </section>

            {/* ========================================================================= */}
            {/* 5. CURATED SUITES & ASYMMETRIC BENTO GRID                                 */}
            {/* ========================================================================= */}
            <section className="w-full bg-[#fcf9f4] py-20 sm:py-24 px-4 sm:px-6 lg:px-8 border-y border-[#e8e4dc]">
                <div className="max-w-7xl mx-auto space-y-12">
                    {/* Section Header */}
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                        <div className="space-y-2">
                            <span className="block text-[10.5px] sm:text-[11px] font-mono font-semibold uppercase tracking-[0.3em] text-[#8e763b]">
                                {sanctuaryName.toUpperCase()} • RESIDENTIAL COLLECTION
                            </span>
                            <h2 className="font-serif text-3xl sm:text-4xl lg:text-[44px] font-normal text-[#1f1e1d] tracking-tight leading-[1.15]">
                                Curated Suites &amp; Enclave Pavilions
                            </h2>
                        </div>

                        {hasAccommodations && (
                            <Link
                                href={`/accommodations?sanctuary=${encodeURIComponent(activeSlug)}`}
                                className="group inline-flex items-center gap-2 text-[11px] font-mono font-semibold uppercase tracking-[0.25em] text-[#8e763b] hover:text-[#1f1e1d] transition-colors py-1 self-start sm:self-auto"
                            >
                                <span>VIEW ALL ACCOMMODATIONS</span>
                                <span className="text-sm font-normal transform transition-transform duration-300 group-hover:translate-x-1">
                                    →
                                </span>
                            </Link>
                        )}
                    </div>

                    {/* Asymmetric Bento Showcase Grid or Empty State */}
                    {!hasAccommodations ? (
                        <EmptySuitesNotice
                            sanctuaryName={sanctuaryName}
                            contactPhone={contactPhone}
                        />
                    ) : (
                        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                            {/* LEFT COLUMN: Large Featured Master Suite Card (8 Columns) */}
                            {masterSuite && (
                                <div className="order-1 lg:col-span-8 lg:row-start-1">
                                    <SuiteCard
                                        {...masterSuite}
                                        variant="master-featured"
                                        bookingParams={masterBookingParams}
                                    />
                                </div>
                            )}

                            {/* RIGHT COLUMN: Stacked Coastal Suites (4 Columns) */}
                            {coastalSuites && coastalSuites.length > 0 && (
                                <div className="order-2 lg:col-span-4 lg:row-span-2 flex flex-col gap-6">
                                    {coastalSuites.map(function (suite) {
                                        const suiteBookingParams: AccommodationBookingContext = {
                                            sanctuaryId: suite.sanctuaryId || masterBookingParams.sanctuaryId,
                                            sanctuarySlug: suite.sanctuarySlug || masterBookingParams.sanctuarySlug,
                                            sanctuaryName: suite.sanctuaryName || masterBookingParams.sanctuaryName,
                                            accommodationId: suite.id,
                                            suiteSlug: suite.slug,
                                            suiteName: suite.name,
                                            checkInDate: defaultCheckInDate,
                                            checkOutDate: defaultCheckOutDate,
                                            nightsCount: defaultNightsCount,
                                            guestsCount: defaultGuestsCount,
                                            baseRateNightly: suite.pricePerNight,
                                            currency: masterBookingParams.currency,
                                            currencySymbol: masterBookingParams.currencySymbol,
                                        };

                                        return (
                                            <SuiteCard
                                                key={suite.id}
                                                {...suite}
                                                variant="coastal-grid"
                                                bookingParams={suiteBookingParams}
                                            />
                                        );
                                    })}
                                </div>
                            )}

                            {/* Dark Bespoke Inquiries Banner Card */}
                            <div className="order-3 lg:col-span-8 lg:col-start-1 lg:row-start-2 bg-[#181716] text-[#fcf9f4] border border-[#322f2b] rounded-xs p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 shadow-xl">
                                <div className="space-y-1">
                                    <span className="text-[9.5px] font-mono tracking-[0.25em] text-[#8e763b] uppercase">
                                        SOVEREIGN PRIVATIZATION • {sanctuaryCode}
                                    </span>
                                    <h4 className="font-serif text-xl sm:text-2xl font-normal text-white tracking-tight">
                                        Bespoke Multi-Week &amp; Entire Estate Buyouts
                                    </h4>
                                    <p className="text-xs text-[#a4a098] font-sans font-light max-w-md leading-relaxed">
                                        Direct diplomatic confidentiality clearances, private pontoon/helipad transfers, and personal sommelier allocations.
                                    </p>
                                </div>

                                <a
                                    href={`tel:${contactPhone.replace(/\s+/g, '')}`}
                                    className="px-6 py-3.5 rounded-xs bg-[#bfa76f] hover:bg-[#aa935e] text-white font-mono text-[11px] font-semibold uppercase tracking-[0.2em] whitespace-nowrap transition-all shadow-md self-stretch sm:self-auto text-center"
                                >
                                    CALL MAJORDOMO DESK
                                </a>
                            </div>
                        </div>
                    )}
                </div>
            </section>

            {/* ========================================================================= */}
            {/* 6. GASTRONOMY & DINING VENUE SHOWCASE (Strictly from DiningVenue model)   */}
            {/* ========================================================================= */}
            {diningRecord && (
                <section className="px-4 sm:px-6 lg:px-8 py-20 sm:py-28 bg-[#f6f3ee] border-b border-[#e8e4dc]">
                    <article className="max-w-7xl mx-auto bg-white border border-[#e8e4dc] p-8 sm:p-10 lg:p-12 shadow-[0_4px_30px_rgba(0,0,0,0.03)]">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                            {/* Left Content Column */}
                            <div className="lg:col-span-6 flex flex-col justify-between h-full space-y-6">
                                <div>
                                    {/* Michelin Star Eyebrow Pill */}
                                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#f6f2ea] border border-[#ebe5d8] text-[#8e763b] text-[10px] sm:text-[10.5px] font-mono font-medium uppercase tracking-[0.22em] mb-4">
                                        <svg
                                            className="w-3.5 h-3.5 text-[#bfa76f] shrink-0"
                                            viewBox="0 0 24 24"
                                            fill="currentColor"
                                        >
                                            <path d="M12 2l2.4 7.4h7.6l-6 4.5 2.3 7.1-6.3-4.6-6.3 4.6 2.3-7.1-6-4.5h7.6z" />
                                        </svg>
                                        <span>
                                            {diningRecord.michelinStars && diningRecord.michelinStars > 0
                                                ? `${diningRecord.michelinStars === 3 ? 'THREE' : diningRecord.michelinStars === 2 ? 'TWO' : 'ONE'} MICHELIN STARS`
                                                : 'TERROIR GASTRONOMY'}
                                        </span>
                                    </div>

                                    {/* Dining Venue Name from DiningVenue.name */}
                                    <h2 className="font-serif text-3xl sm:text-4xl lg:text-[44px] font-normal text-[#1f1e1d] tracking-tight leading-[1.12]">
                                        {diningRecord.name}
                                    </h2>

                                    {/* Cuisine Type from DiningVenue.cuisineType */}
                                    <p className="text-[10px] font-mono tracking-[0.2em] text-[#8e763b] uppercase mt-2">
                                        {diningRecord.cuisineType}
                                    </p>

                                    {/* Narrative / Description */}
                                    <p className="mt-4 text-xs sm:text-[13px] md:text-sm text-[#5f5c56] font-sans font-light leading-relaxed max-w-xl">
                                        Culinary encounters chiseled into {sanctuaryName}, translating authentic terroir and coastal harvests into sensory seasonal preparations.
                                    </p>

                                    {/* Operational Metrics strictly matching DiningVenue: hours & dressCode */}
                                    <div className="mt-8 pt-6 border-t border-[#f0ece3] space-y-3.5 max-w-lg">
                                        <div className="flex items-baseline justify-between text-xs sm:text-sm font-sans">
                                            <span className="text-[#64615a] font-normal font-mono text-[11px] uppercase tracking-wider">
                                                SEATINGS / HOURS
                                            </span>
                                            <span className="font-sans font-semibold text-[#1f1e1d] tracking-tight">
                                                {diningRecord.hours}
                                            </span>
                                        </div>
                                        <div className="flex items-baseline justify-between text-xs sm:text-sm font-sans">
                                            <span className="text-[#64615a] font-normal font-mono text-[11px] uppercase tracking-wider">
                                                ATTIRE / DRESS CODE
                                            </span>
                                            <span className="font-sans font-semibold text-[#1f1e1d] tracking-tight">
                                                {diningRecord.dressCode}
                                            </span>
                                        </div>
                                        <div className="flex items-baseline justify-between text-xs sm:text-sm font-sans">
                                            <span className="text-[#64615a] font-normal font-mono text-[11px] uppercase tracking-wider">
                                                SANCTUARY REGISTRY
                                            </span>
                                            <span className="font-sans font-semibold text-[#1f1e1d] tracking-tight">
                                                {sanctuaryCode} • {sanctuaryName}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Bottom CTA & Notice Area */}
                                <div className="pt-4 border-t border-[#f0ece3] flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
                                    <Link
                                        href={`/experiences?sanctuary=${encodeURIComponent(activeSlug)}&category=gastronomy-dining`}
                                        className="inline-flex items-center justify-center px-7 py-3.5 bg-[#bfa76f] hover:bg-[#aa935e] text-white font-mono text-[11px] font-semibold uppercase tracking-[0.2em] rounded-xs transition-all duration-300 shadow-sm text-center"
                                    >
                                        REQUEST DINING TABLE
                                    </Link>
                                    <span className="text-xs text-[#8c8880] font-sans font-light">
                                        Direct patron reservations recommended
                                    </span>
                                </div>
                            </div>

                            {/* Right Dual Photography Column (from diningRecord.mediaData or sanctuary) */}
                            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 w-full">
                                <div className="relative aspect-4/5 sm:aspect-3/4 w-full rounded-xs overflow-hidden bg-[#eeeae2] shadow-sm">
                                    <Image
                                        src={`/experiencesAndDiningVenues${diningMedia.heroImage}` || heroImage}
                                        alt={diningMedia.heroAlt || diningRecord.name}
                                        fill
                                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 30vw"
                                        className="object-cover object-center transform transition-transform duration-700 hover:scale-105"
                                    />
                                </div>

                                <div className="relative aspect-4/5 sm:aspect-3/4 w-full rounded-xs overflow-hidden bg-[#eeeae2] shadow-sm">
                                    <Image
                                        src={diningMedia.secondaryImage || heroImage}
                                        alt={`${sanctuaryName} architecture and setting`}
                                        fill
                                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 30vw"
                                        className="object-cover object-center transform transition-transform duration-700 hover:scale-105"
                                    />
                                </div>
                            </div>
                        </div>
                    </article>
                </section>
            )}

            {/* ========================================================================= */}
            {/* 7. SOVEREIGN PATRON RETREAT CTA BANNER                                    */}
            {/* ========================================================================= */}
            <section className="w-full bg-[#fcf9f4] py-16 sm:py-20 px-4 sm:px-6 lg:px-8 border-b border-[#e8e4dc]">
                <div className="max-w-7xl mx-auto">
                    <div className="bg-[#181716] text-[#fcf9f4] border border-[#2d2b27] rounded-xs p-8 sm:p-12 lg:p-14 shadow-2xl">
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 lg:gap-12">
                            {/* Left Content Area */}
                            <div className="max-w-2xl space-y-3">
                                <span className="block text-[10px] font-mono font-semibold uppercase tracking-[0.3em] text-[#bfa76f]">
                                    YOUR ESCAPE AWAITS • {sanctuaryCode}
                                </span>
                                <h3 className="font-serif text-3xl sm:text-4xl lg:text-[46px] font-normal text-white tracking-tight leading-[1.12]">
                                    Begin Your {sanctuaryName} Retreat
                                </h3>
                                <p className="text-sm font-sans text-white/60 leading-relaxed max-w-xl font-light">
                                    Reserve directly with our private concierge team for bespoke itinerary curation, private pontoon or helipad arrival, and preferred suite placement.
                                </p>
                            </div>

                            {/* Right Dual Action Buttons */}
                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 sm:gap-4 shrink-0">
                                <Link
                                    href={`/accommodations?sanctuary=${encodeURIComponent(activeSlug)}`}
                                    className="inline-flex items-center justify-center px-10 py-4 bg-[#bfa76f] hover:bg-[#aa935e] text-white font-mono text-[11px] font-semibold uppercase tracking-[0.22em] rounded-xs transition-all duration-300 shadow-sm text-center whitespace-nowrap"
                                >
                                    CHECK AVAILABILITY
                                </Link>

                                <a
                                    href={`tel:${contactPhone.replace(/\s+/g, '')}`}
                                    className="inline-flex items-center justify-center px-10 py-4 bg-transparent hover:bg-white/5 border border-white/20 hover:border-white/40 text-white font-mono text-[11px] font-medium uppercase tracking-[0.22em] rounded-xs transition-all duration-300 text-center whitespace-nowrap"
                                >
                                    INQUIRE MAJORDOMO
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Global Footer */}
            <Footer />
        </div>
    );
}

export default HomePage;
