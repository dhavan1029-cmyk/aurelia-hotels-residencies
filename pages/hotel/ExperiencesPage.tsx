import React from 'react';
import Link from 'next/link';
import { SanctuarySelectorStrip } from '@/components/hotel/SanctuarySelectorStrip';
import {
    ExperiencesHeaderComposite,
    ExperienceCategoryId,
    ExperiencesTelemetryData,
    ExperiencesEditorialData,
    ExperienceCategoryOption,
} from '@/components/hotel/experiences/ExperiencesHeader';
import {
    FeaturedExpeditionHeroSection,
    FeaturedExpeditionItem,
} from '@/components/hotel/experiences/FeaturedExpeditionHeroSection';
import {
    GastronomicSanctuariesSection,
    GastronomicVenueData
} from '@/components/hotel/experiences/GastronomicSanctuariesSection';
import {
    CuratedEncountersSection,
    SanctuaryCredentialMetric,
    SignatureEncounterItem,
} from '@/components/hotel/experiences/CuratedEncountersSection';
import {
    SovereignPrivatizationSection,
    SovereignPrivatizationData,
} from '@/components/hotel/experiences/SovereignPrivatizationSection';
import { Footer } from '@/components/layout/Footer';

// ============================================================================
// 1. TYPE CONTRACTS
// ============================================================================

export interface ExperiencesPageComponentProps {
    resolvedSanctuarySlug: string;
    sanctuaryName: string;
    sanctuaryCode: string;
    sanctuaryRegionTag: string;
    majordomoDirectPhone?: string;
    activeCategory: ExperienceCategoryId;
    telemetryData: ExperiencesTelemetryData;
    editorialData: ExperiencesEditorialData;
    categoryOptions: ExperienceCategoryOption[];
    hasAnyContent: boolean;
    shouldShowFlagshipHero: boolean;
    featuredExpeditionData?: FeaturedExpeditionItem;
    shouldShowDiningSection: boolean;
    gastronomicVenuesData: GastronomicVenueData[];
    signatureEncounters: SignatureEncounterItem[];
    sanctuaryCredentials: SanctuaryCredentialMetric[];
    privatizationData: SovereignPrivatizationData;
}

// ============================================================================
// 2. SUB-COMPONENT: Editorial Sanctuary Empty / Offline Notice
// ============================================================================

interface SanctuaryNoticeProps {
    sanctuaryName: string;
    sanctuaryCode: string;
    majordomoDirectPhone?: string;
}

function SanctuaryCuratingNotice({
    sanctuaryName,
    sanctuaryCode,
    majordomoDirectPhone = '+39 089 875 111',
}: SanctuaryNoticeProps) {
    return (
        <section
            aria-labelledby="sanctuary-curation-notice"
            className="w-full max-w-7xl mx-auto px-4 sm:px-8 py-10"
        >
            <div className="bg-white border border-[#ded9ce] p-8 sm:p-12 lg:p-16 text-center space-y-6 shadow-[0_4px_30px_rgba(31,30,29,0.03)]">
                {/* Monogram Seal Pin */}
                <div className="w-12 h-12 mx-auto rounded-full bg-[#f6f2ea] border border-[#ded9ce] flex items-center justify-center text-[#8e763b]">
                    <span className="font-serif text-lg font-semibold leading-none">✦</span>
                </div>

                {/* Editorial Typography */}
                <div className="space-y-2 max-w-2xl mx-auto">
                    <span className="text-[10px] font-mono font-semibold tracking-[0.28em] text-[#8e763b] uppercase block">
                        TERROIR CALIBRATION • {sanctuaryCode}
                    </span>
                    <h2
                        id="sanctuary-curation-notice"
                        className="text-2xl sm:text-3xl lg:text-[34px] font-serif text-[#1f1e1d] font-normal tracking-tight"
                    >
                        Expeditions &amp; Terroir Tastings Under Seasonal Curation
                    </h2>
                    <p className="text-xs sm:text-[13px] leading-relaxed text-[#6e685f] font-sans font-light pt-1">
                        Private marine charters, glacial helicopter excursions, and Michelin cellar tastings for{' '}
                        <strong className="font-medium text-[#1f1e1d]">{sanctuaryName}</strong> are being individually curated for upcoming reservations or reserved exclusively for full-enclave buyouts.
                    </p>
                </div>

                {/* Telemetry Indicator Strip */}
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#fcfaf7] border border-[#e8e4dc] text-[9.5px] font-mono tracking-[0.18em] text-[#8e763b] uppercase">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#8e763b] animate-pulse" />
                    <span>DIRECT INQUIRIES ROUTED TO ENCLAVE MAJORDOMO</span>
                </div>

                {/* Primary Contact CTAs */}
                <div className="pt-3 flex flex-wrap items-center justify-center gap-4">
                    <Link
                        href={`/contact?sanctuary=${encodeURIComponent(sanctuaryCode)}&subject=bespoke-encounters`}
                        className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#1f1e1d] hover:bg-[#343230] text-[#fcf9f4] text-[10.5px] font-mono font-semibold tracking-[0.2em] uppercase transition-all shadow-sm"
                    >
                        <span>Consult Majordomo Desk</span>
                        <span className="text-xs">→</span>
                    </Link>

                    <a
                        href={`tel:${majordomoDirectPhone.replace(/\s+/g, '')}`}
                        className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#fcfaf7] hover:bg-[#f6f2ea] text-[#1f1e1d] border border-[#ded9ce] text-[10.5px] font-mono tracking-[0.18em] uppercase transition-colors"
                    >
                        <span>Telephone Direct</span>
                        <span className="text-xs text-[#8e763b]">({majordomoDirectPhone})</span>
                    </a>
                </div>
            </div>
        </section>
    );
}

// ============================================================================
// 3. MASTER PAGE COMPONENT
// ============================================================================

export function ExperiencesPage({
    resolvedSanctuarySlug,
    sanctuaryName,
    sanctuaryCode,
    sanctuaryRegionTag,
    majordomoDirectPhone,
    activeCategory,
    telemetryData,
    editorialData,
    categoryOptions,
    hasAnyContent,
    shouldShowFlagshipHero,
    featuredExpeditionData,
    shouldShowDiningSection,
    gastronomicVenuesData,
    signatureEncounters,
    sanctuaryCredentials,
    privatizationData,
}: ExperiencesPageComponentProps) {
    const activeCategoryLabel =
        categoryOptions.find(function (c) {
            return c.id === activeCategory;
        })?.label || 'Signature';

    return (
        <main className="min-h-screen bg-[#fcf9f4] text-[#1f1e1d] flex flex-col font-sans">
            {/* 1. Global Multi-Sanctuary Navigation Strip */}
            <SanctuarySelectorStrip
                activeSanctuarySlug={resolvedSanctuarySlug}
                targetRoute="/experiences"
            />

            {/* 2. Institutional Monograph & Category Filter Bar */}
            <ExperiencesHeaderComposite
                telemetry={telemetryData}
                editorial={editorialData}
                categories={categoryOptions}
                activeCategory={activeCategory}
            />

            {/* If Content Exists: Render full luxury bento modules */}
            {hasAnyContent ? (
                <>
                    {/* 3. Flagship Expedition Hero Bento Card */}
                    {shouldShowFlagshipHero && featuredExpeditionData && (
                        <FeaturedExpeditionHeroSection
                            data={{
                                ...featuredExpeditionData,
                                sanctuarySlug: resolvedSanctuarySlug,
                            }}
                            sanctuarySlug={resolvedSanctuarySlug}
                        />
                    )}

                    {/* 4. Gastronomic Sanctuaries & Michelin Showcase */}
                    {shouldShowDiningSection && (
                        <GastronomicSanctuariesSection
                            data={{
                                sectionEyebrow: `CULINARY RESIDENCES • ${sanctuaryRegionTag.toUpperCase()}`,
                                sanctuarySlug: resolvedSanctuarySlug,
                                venues: gastronomicVenuesData,
                            }}
                            sanctuarySlug={resolvedSanctuarySlug}
                            venues={gastronomicVenuesData}
                        />
                    )}

                    {/* 5. Curated Signature Encounters & Institutional Credentials */}
                    <CuratedEncountersSection
                        data={{
                            sectionEyebrow:
                                activeCategory === 'all'
                                    ? 'PRIVATE RITES • SENSORY CATALOG'
                                    : `${activeCategory.toUpperCase().replace(/-/g, ' ')} • CURATION`,
                            sectionTitle:
                                activeCategory === 'all'
                                    ? 'Curated Signature Encounters'
                                    : `${activeCategoryLabel} Encounters`,
                            sanctuarySlug: resolvedSanctuarySlug,
                            encounters: signatureEncounters,
                            credentials: sanctuaryCredentials,
                        }}
                        sanctuarySlug={resolvedSanctuarySlug}
                        encounters={signatureEncounters}
                        credentials={sanctuaryCredentials}
                    />
                </>
            ) : (
                /* Empty / Curation Notice when this Sanctuary has no entries in DB */
                <SanctuaryCuratingNotice
                    sanctuaryName={sanctuaryName}
                    sanctuaryCode={sanctuaryCode}
                    majordomoDirectPhone={majordomoDirectPhone}
                />
            )}

            {/* 6. Sovereign Privatization & Seasonal Dispatch Strip */}
            <SovereignPrivatizationSection data={privatizationData} />

            {/* 7. Institutional Footer */}
            <Footer />
        </main>
    );
}

export default ExperiencesPage;
