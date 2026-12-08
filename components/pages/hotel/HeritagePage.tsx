import React from 'react';
import { Footer } from '@/components/layout/Footer';
import { SanctuarySelectorStrip } from '@/components/hotel/SanctuarySelectorStrip';
import {
    HeritageHeroAndManifesto,
    HeritageHeroData,
} from '@/components/hotel/heritage/HeritageHeroAndManifesto';
import { HeritageCraftsmanshipPillars } from '@/components/hotel/heritage/HeritageCraftsmanshipPillars';
import {
    HeritageTimelineAndCartography,
    SanctuaryTimelineItem,
    ArrivalCartographyData,
} from '@/components/hotel/heritage/HeritageTimelineAndCartography';
import { HeritageInquiriesSection } from '@/components/hotel/heritage/HeritageInquiriesSection';

export interface HeritagePageProps {
    activeSanctuarySlug: string;
    heroData: HeritageHeroData;
    timelineItems: SanctuaryTimelineItem[];
    cartography: ArrivalCartographyData;
    inquiries: {
        sanctuaryName: string;
        sanctuarySlug: string;
        contactEmail: string;
        contactPhone: string;
    };
}

export function HeritagePage({
    activeSanctuarySlug,
    heroData,
    timelineItems,
    cartography,
    inquiries,
}: HeritagePageProps) {
    return (
        <div className="min-h-screen flex flex-col bg-[#fcf9f4] text-[#1f1e1d]">
            <SanctuarySelectorStrip
                activeSanctuarySlug={activeSanctuarySlug}
                targetRoute="/heritage"
            />

            <main className="flex-1">
                <HeritageHeroAndManifesto data={heroData} />

                <HeritageCraftsmanshipPillars />

                <HeritageTimelineAndCartography
                    activeSanctuarySlug={activeSanctuarySlug}
                    timelineItems={timelineItems}
                    cartography={cartography}
                />

                <HeritageInquiriesSection
                    sanctuaryName={inquiries.sanctuaryName}
                    sanctuarySlug={inquiries.sanctuarySlug}
                    contactEmail={inquiries.contactEmail}
                    contactPhone={inquiries.contactPhone}
                />
            </main>

            <Footer />
        </div>
    );
}

export default HeritagePage;