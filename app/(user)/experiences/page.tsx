import React from 'react';
import { prisma } from '@/lib/config/prisma';
import { getSanctuaryBySlug } from '@/lib/data/sanctuariesCatalog';
import { ExperiencesPage } from '@/components/pages/hotel/ExperiencesPage';
import type { ExperienceCategoryId } from '@/components/hotel/experiences/ExperiencesHeader';
import {
    mapSanctuaryToTelemetry,
    mapSanctuaryToEditorialHeader,
    mapCategoryFilterOptions,
    mapToFeaturedExpeditionData,
    mapDiningVenueToViewModel,
    mapExperienceToSignatureEncounter,
    buildDefaultSanctuaryCredentials,
    mapSanctuaryToPrivatizationData,
} from '@/lib/hotel/mappers/experiencesMapper';

export const metadata = {
    title: 'Curated Encounters & Gastronomic Sanctuaries | Aurelia Hotels & Residences',
    description:
        'Private marine charters, subterranean thermal caldaria, and Michelin-recognized dining across Aurelia sanctuaries in Positano, Cap d’Antibes, and St. Moritz.',
};

export interface ExperiencesRouteProps {
    searchParams?: Promise<{
        sanctuary?: string;
        category?: string;
    }>;
}

/**
 * Normalizes category strings from database enums, slugs, or UI values
 * into canonical ExperienceCategoryId identifiers.
 */
function normalizeCategory(cat?: string | null): ExperienceCategoryId {
    if (!cat) return 'all';
    const clean = cat.toLowerCase().replace(/_/g, '-').trim();

    if (clean.includes('marine') || clean.includes('charter') || clean.includes('maritime')) {
        return 'marine-charters';
    }
    if (clean.includes('thermal') || clean.includes('wellness') || clean.includes('spa') || clean.includes('bath')) {
        return 'thermal-wellness';
    }
    if (clean.includes('gastronomy') || clean.includes('dining') || clean.includes('culinary') || clean.includes('restaurant')) {
        return 'gastronomy-dining';
    }
    if (clean.includes('terroir') || clean.includes('masterclass') || clean.includes('enology') || clean.includes('wine') || clean.includes('olive')) {
        return 'terroir-masterclasses';
    }

    return (clean as ExperienceCategoryId) || 'all';
}

export default async function ExperiencesRoute({ searchParams }: ExperiencesRouteProps) {
    const resolvedParams = searchParams ? await searchParams : {};
    const requestedSanctuarySlug = resolvedParams.sanctuary?.trim() || undefined;
    const rawCategory = resolvedParams.category || 'all';
    const activeCategory = normalizeCategory(rawCategory);

    // 1. Resolve sanctuary specification only when a sanctuary query is provided
    const sanctuarySpec = requestedSanctuarySlug
        ? getSanctuaryBySlug(requestedSanctuarySlug)
        : null;

    const sanctuaryWhereClause = requestedSanctuarySlug
        ? {
              sanctuary: {
                  OR: [
                      { slug: requestedSanctuarySlug },
                      ...(sanctuarySpec ? [{ code: sanctuarySpec.code }] : []),
                  ],
              },
          }
        : {};

    // 2. Query relational database with defensive error trapping
    let sanctuaryDb: any = null;
    let allExperiences: Array<any> = [];
    let diningVenues: Array<any> = [];

    try {
        const [sanctuaryRes, experiencesRes, diningRes] = await Promise.all([
            requestedSanctuarySlug
                ? prisma.sanctuary.findFirst({
                      where: {
                          OR: [
                              { slug: requestedSanctuarySlug },
                              ...(sanctuarySpec ? [{ code: sanctuarySpec.code }] : []),
                          ],
                      },
                  })
                : Promise.resolve(null),
            prisma.experience.findMany({
                where: sanctuaryWhereClause,
                include: { sanctuary: true },
            }),
            prisma.diningVenue.findMany({
                where: sanctuaryWhereClause,
                include: { sanctuary: true },
                orderBy: { michelinStars: 'desc' },
            }),
        ]);

        sanctuaryDb = sanctuaryRes;
        allExperiences = experiencesRes || [];
        diningVenues = diningRes || [];
    } catch {
        sanctuaryDb = null;
        allExperiences = [];
        diningVenues = [];
    }

    // Resolved sanctuary canonical slug (empty string when viewing all sanctuaries)
    const resolvedSanctuarySlug =
        sanctuaryDb?.slug || sanctuarySpec?.slug || requestedSanctuarySlug || '';

    // 3. Compute category counts for filter tabs with normalized category keys
    const categoryCounts: Record<string, number> = {};
    for (let i = 0; i < allExperiences.length; i++) {
        const normalizedCat = normalizeCategory(allExperiences[i].category);
        categoryCounts[normalizedCat] = (categoryCounts[normalizedCat] || 0) + 1;
    }
    if (diningVenues.length > 0) {
        categoryCounts['gastronomy-dining'] =
            (categoryCounts['gastronomy-dining'] || 0) + diningVenues.length;
    }

    const categoryOptions = mapCategoryFilterOptions(categoryCounts, allExperiences.length);

    // 4. Filter experiences by activeCategory
    const filteredExperiences =
        activeCategory === 'all'
            ? allExperiences
            : allExperiences.filter(function (e) {
                  return normalizeCategory(e.category) === activeCategory;
              });

    // 5. Category-aware display decisions
    const flagshipExperience =
        filteredExperiences.find(function (e) {
            return e.isFlagship;
        }) ||
        (activeCategory === 'all'
            ? allExperiences.find(function (e) {
                  return e.isFlagship;
              }) || allExperiences[0]
            : filteredExperiences[0]);

    const shouldShowFlagshipHero =
        Boolean(flagshipExperience) &&
        (activeCategory === 'all' || activeCategory === 'marine-charters');

    const shouldShowDiningSection =
        diningVenues.length > 0 &&
        (activeCategory === 'all' || activeCategory === 'gastronomy-dining');

    // 6. Map data into ViewModels
    const telemetryData = mapSanctuaryToTelemetry(sanctuaryDb || null);
    const editorialData = mapSanctuaryToEditorialHeader(sanctuaryDb || null);

    const featuredExpeditionData = flagshipExperience
        ? mapToFeaturedExpeditionData(
              flagshipExperience,
              flagshipExperience.sanctuary || sanctuaryDb
          )
        : undefined;

    const gastronomicVenuesData = diningVenues.map(function (v) {
        return mapDiningVenueToViewModel(v);
    });

    const signatureEncounters = filteredExperiences.map(function (e) {
        return mapExperienceToSignatureEncounter(e);
    });

    const sanctuaryCredentials = buildDefaultSanctuaryCredentials();
    const privatizationData = mapSanctuaryToPrivatizationData(sanctuaryDb || null);

    const hasAnyContent = allExperiences.length > 0 || diningVenues.length > 0;

    return (
        <ExperiencesPage
            resolvedSanctuarySlug={resolvedSanctuarySlug}
            sanctuaryName={sanctuarySpec?.name || 'All Aurelia Sanctuaries'}
            sanctuaryCode={sanctuarySpec?.code || 'GLOBAL'}
            sanctuaryRegionTag={
                sanctuarySpec?.regionTag || 'POSITANO • CAP D’ANTIBES • ST. MORITZ'
            }
            majordomoDirectPhone={
                sanctuarySpec?.majordomoDirectPhone || '+39 089 875 111'
            }
            activeCategory={activeCategory}
            telemetryData={telemetryData}
            editorialData={editorialData}
            categoryOptions={categoryOptions}
            hasAnyContent={hasAnyContent}
            shouldShowFlagshipHero={shouldShowFlagshipHero}
            featuredExpeditionData={featuredExpeditionData}
            shouldShowDiningSection={shouldShowDiningSection}
            gastronomicVenuesData={gastronomicVenuesData}
            signatureEncounters={signatureEncounters}
            sanctuaryCredentials={sanctuaryCredentials}
            privatizationData={privatizationData}
        />
    );
}