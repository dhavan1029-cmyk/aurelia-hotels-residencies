import React from 'react';
import { prisma } from '@/lib/config/prisma';
import {
    PricingMastheadAndKpis,
    type PricingKpiMetrics,
} from '@/components/admin/pricing/PricingMastheadAndKpis';
import {
    PricingFilterBar,
    type SeasonFilterMode,
    type HorizonWindowMode,
    type SanctuaryFilterOption,
} from '@/components/admin/pricing/PricingFilterBar';
import {
    type PricingMatrixRow,
    type HeatmapDayColumn,
} from '@/components/admin/pricing/PricingMatrixTable';
import { PricingInteractiveCoordinator } from '@/components/admin/pricing/PricingInteractiveCoordinator';
import {
    PricingRulesAndCompetitorIntel,
    type RateRuleDisplayItem,
} from '@/components/admin/pricing/PricingRulesAndCompetitorIntel';
import { type PricingExportRow } from '@/components/admin/pricing/PricingHeaderActions';
import { type RateRuleSanctuaryOption } from '@/components/admin/pricing/NewRateRuleDrawer';
import { updateCategoryYieldAction } from '@/lib/admin/actions/pricingActions';

interface PricingPageProps {
    searchParams: Promise<{
        sanctuary?: string;
        season?: string;
        horizon?: string;
    }>;
}

function normalizeSeason(value?: string): SeasonFilterMode {
    if (value === 'PEAK_SUMMER' || value === 'SHOULDER' || value === 'FESTIVE') {
        return value;
    }
    return 'ALL';
}

function normalizeHorizon(value?: string): HorizonWindowMode {
    if (value === '30D' || value === 'Q4' || value === 'YEAR') {
        return value;
    }
    return '14D';
}

function getHorizonDayCount(horizon: HorizonWindowMode): number {
    switch (horizon) {
        case '30D':
            return 30;
        case 'Q4':
            return 90;
        case 'YEAR':
            return 365;
        case '14D':
        default:
            return 14;
    }
}

function buildHeatmapDays(dayCount: number): HeatmapDayColumn[] {
    const days: HeatmapDayColumn[] = [];
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    for (let i = 0; i < dayCount; i++) {
        const d = new Date(today);
        d.setUTCDate(today.getUTCDate() + i);

        const weekday = d
            .toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })
            .toUpperCase();
        const dayNum = String(d.getUTCDate()).padStart(2, '0');
        const monthShort = d
            .toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })
            .toUpperCase();
        const isWeekend = d.getUTCDay() === 5 || d.getUTCDay() === 6;

        days.push({
            isoDate: d.toISOString().slice(0, 10),
            label: `${weekday} ${dayNum}`,
            subLabel: monthShort,
            isWeekend,
        });
    }

    return days;
}

function inferSeasonFromRuleName(
    ruleName?: string
): Exclude<SeasonFilterMode, 'ALL'> {
    if (!ruleName) return 'SHOULDER';
    const upper = ruleName.toUpperCase();
    if (upper.includes('FESTIVE') || upper.includes('REGATTA') || upper.includes('GALA')) {
        return 'FESTIVE';
    }
    if (upper.includes('PEAK') || upper.includes('SUMMER')) {
        return 'PEAK_SUMMER';
    }
    return 'SHOULDER';
}

export default async function PricingPage({ searchParams }: PricingPageProps) {
    const resolvedParams = await searchParams;
    const activeSanctuarySlug = resolvedParams.sanctuary || '';
    const activeSeason = normalizeSeason(resolvedParams.season);
    const activeHorizon = normalizeHorizon(resolvedParams.horizon);

    const heatmapDays = buildHeatmapDays(getHorizonDayCount(activeHorizon));

    const [sanctuaries, categories, dbRateRules] = await Promise.all([
        prisma.sanctuary.findMany({
            select: {
                id: true,
                slug: true,
                name: true,
                code: true,
                accommodations: {
                    select: {
                        id: true,
                        name: true,
                        basePriceNightly: true,
                        currency: true,
                    },
                    orderBy: { name: 'asc' },
                },
            },
            orderBy: { name: 'asc' },
        }),
        prisma.accommodationCategory.findMany({
            where: activeSanctuarySlug
                ? {
                      sanctuary: {
                          slug: activeSanctuarySlug,
                      },
                  }
                : undefined,
            include: {
                sanctuary: {
                    select: {
                        id: true,
                        slug: true,
                        name: true,
                        code: true,
                    },
                },
                rateRules: {
                    where: {
                        isActive: true,
                    },
                    orderBy: {
                        updatedAt: 'desc',
                    },
                    take: 1,
                },
                roomUnits: {
                    select: {
                        id: true,
                        unitCode: true,
                        isOccupied: true,
                        bookings: {
                            where: {
                                bookingType: 'ACCOMMODATION',
                                status: {
                                    in: ['CONFIRMED', 'CHECKED_IN'],
                                },
                            },
                            select: {
                                id: true,
                                checkInDate: true,
                                checkOutDate: true,
                            },
                        },
                    },
                    orderBy: { unitCode: 'asc' },
                },
            },
            orderBy: { basePriceNightly: 'desc' },
        }),
        prisma.rateRule.findMany({
            where: activeSanctuarySlug
                ? { sanctuary: { slug: activeSanctuarySlug } }
                : undefined,
            include: {
                accommodationCategory: { select: { name: true } },
                sanctuary: { select: { code: true } },
            },
            orderBy: { updatedAt: 'desc' },
            take: 6,
        }),
    ]);

    const sanctuaryOptions: SanctuaryFilterOption[] = sanctuaries.map((s) => ({
        id: s.id,
        slug: s.slug,
        name: s.name,
        code: s.code,
    }));

    const drawerSanctuaries: RateRuleSanctuaryOption[] = sanctuaries.map((s) => ({
        id: s.id,
        name: s.name,
        code: s.code,
        categories: s.accommodations.map((c) => ({
            id: c.id,
            name: c.name,
            basePriceNightly: Number(c.basePriceNightly),
            currency: c.currency || 'EUR',
        })),
    }));

    const allRows: PricingMatrixRow[] = categories.map((cat) => {
        const totalUnits = cat.roomUnits.length;
        const occupiedUnits = cat.roomUnits.filter(
            (unit) => unit.isOccupied || unit.bookings.length > 0
        ).length;
        const occupancyPercent =
            totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 100) : 0;

        const activeRule = cat.rateRules[0];
        const baseRate = Number(cat.basePriceNightly) || 1800;
        const multiplier = activeRule ? Number(activeRule.multiplier) : 1.0;
        const effectiveRate = activeRule?.fixedOverridePrice
            ? Math.round(Number(activeRule.fixedOverridePrice))
            : Math.round(baseRate * multiplier);

        const seasonMode = inferSeasonFromRuleName(activeRule?.name);
        const minNights =
            activeRule?.minimumStayNights ?? cat.minStayNights ?? 1;

        const unitCodes = cat.roomUnits.map((u) => u.unitCode).join(', ');
        const assignedKeysLabel = unitCodes
            ? `Keys ${unitCodes} • ${Math.round(cat.squareMeters)}m²`
            : `${cat.sanctuary.name} (${cat.sanctuary.code})`;

        const surgeActive =
            multiplier > 1.0 || Boolean(activeRule?.fixedOverridePrice);

        const dailyCells = heatmapDays.map((day) => {
            const dayIso = day.isoDate;

            const occupiedOnDay = cat.roomUnits.filter((unit) =>
                unit.bookings.some((b) => {
                    if (!b.checkInDate || !b.checkOutDate) return false;
                    const checkInIso = new Date(b.checkInDate)
                        .toISOString()
                        .slice(0, 10);
                    const checkOutIso = new Date(b.checkOutDate)
                        .toISOString()
                        .slice(0, 10);
                    return checkInIso <= dayIso && dayIso < checkOutIso;
                })
            ).length;

            const isSoldOut = totalUnits > 0 && occupiedOnDay >= totalUnits;
            return {
                isoDate: day.isoDate,
                rate: effectiveRate,
                multiplier,
                occupiedUnits: occupiedOnDay,
                totalUnits,
                isSoldOut,
                isSurge: surgeActive,
            };
        });

        return {
            id: cat.id,
            sanctuaryId: cat.sanctuary.id,
            sanctuaryName: cat.sanctuary.name,
            sanctuaryCode: cat.sanctuary.code,
            categoryName: cat.name,
            slug: cat.slug,
            currency: cat.currency || 'EUR',
            baseNightlyRate: baseRate,
            effectiveNightlyRate: effectiveRate,
            multiplier,
            seasonMode,
            occupancyPercent,
            occupiedUnitsCount: occupiedUnits,
            totalUnitsCount: totalUnits,
            minNights,
            surgeActive,
            assignedKeysLabel,
            lastUpdatedDisplay: (activeRule?.updatedAt ?? cat.updatedAt)
                .toISOString()
                .slice(0, 10),
            dailyCells,
        };
    });

    const filteredRows =
        activeSeason === 'ALL'
            ? allRows
            : allRows.filter((row) => row.seasonMode === activeSeason);

    const totalUnitsCount = filteredRows.reduce(
        (sum, r) => sum + r.totalUnitsCount,
        0
    );
    const occupiedUnitsCount = filteredRows.reduce(
        (sum, r) => sum + r.occupiedUnitsCount,
        0
    );
    const overallOccupancy =
        totalUnitsCount > 0
            ? Math.round((occupiedUnitsCount / totalUnitsCount) * 100)
            : 0;
    const portfolioAdrEur =
        filteredRows.length > 0
            ? Math.round(
                  filteredRows.reduce(
                      (sum, r) => sum + r.effectiveNightlyRate,
                      0
                  ) / filteredRows.length
              )
            : 0;
    const projectedRevParEur = Math.round(
        portfolioAdrEur * (overallOccupancy / 100)
    );
    const activeSurgeCount = filteredRows.filter((r) => r.surgeActive).length;

    const kpiMetrics: PricingKpiMetrics = {
        portfolioAdrEur,
        projectedRevParEur,
        activeSurgeCount,
        totalCategoriesCount: filteredRows.length,
        occupancyPercent: overallOccupancy,
        occupiedUnitsCount,
        totalUnitsCount,
    };

    const exportRows: PricingExportRow[] = filteredRows.map((row) => ({
        sanctuaryName: row.sanctuaryName,
        categoryName: row.categoryName,
        slug: row.slug,
        baseNightlyRate: row.baseNightlyRate,
        effectiveNightlyRate: row.effectiveNightlyRate,
        multiplier: row.multiplier,
        currency: row.currency,
        occupancyPercent: row.occupancyPercent,
        minNights: row.minNights,
        surgeActive: row.surgeActive,
    }));

    const rateRuleItems: RateRuleDisplayItem[] = dbRateRules.map((rule) => ({
        id: rule.id,
        name: rule.name,
        categoryName: rule.accommodationCategory.name,
        sanctuaryCode: rule.sanctuary.code,
        multiplier: Number(rule.multiplier),
        fixedOverridePrice: rule.fixedOverridePrice
            ? Number(rule.fixedOverridePrice)
            : null,
        minimumStayNights: rule.minimumStayNights,
        closedForArrival: rule.closedForArrival,
        sovereignKeyDiscount: Number(rule.sovereignKeyDiscount),
        isActive: rule.isActive,
        startDateDisplay: rule.startDate.toISOString().slice(0, 10),
        endDateDisplay: rule.endDate.toISOString().slice(0, 10),
    }));

    const activeSanctuary =
        sanctuaryOptions.find((s) => s.slug === activeSanctuarySlug) ||
        sanctuaryOptions[0];

    return (
        <main className="min-h-screen bg-[#fcf9f4] text-[#1f1e1d] px-4 sm:px-8 py-6 sm:py-8">
            <div className="max-w-345 mx-auto space-y-6">
                {/* Phase 1: Masthead & 4-Card KPI Strip */}
                <PricingMastheadAndKpis
                    sanctuaryName={activeSanctuary?.name || 'All Sanctuaries'}
                    sanctuaryCode={activeSanctuary?.code || 'GLOBAL'}
                    lastSyncedDisplay="LIVE"
                    metrics={kpiMetrics}
                    exportRows={exportRows}
                    sanctuaries={drawerSanctuaries}
                    defaultSanctuaryId={activeSanctuary?.id}
                />

                {/* Phase 1: Tier & Horizon Filter Bar */}
                <PricingFilterBar
                    sanctuaries={sanctuaryOptions}
                    activeSanctuarySlug={activeSanctuarySlug}
                    activeSeason={activeSeason}
                    activeHorizon={activeHorizon}
                    totalMatchingCount={filteredRows.length}
                />

                {/* Phase 2: Interactive Heatmap & Yield Calibration Drawer */}
                <PricingInteractiveCoordinator
                    rows={filteredRows}
                    days={heatmapDays}
                    horizon={activeHorizon}
                    onSaveOverride={updateCategoryYieldAction}
                />

                {/* Phase 3: Algorithmic Rules & Multipliers */}
                <PricingRulesAndCompetitorIntel
                    rules={rateRuleItems}
                    activeSurgeCount={activeSurgeCount}
                />
            </div>
        </main>
    );
}
