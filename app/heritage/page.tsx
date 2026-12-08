import React from 'react';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/config/prisma';
import { HeritagePage } from '@/components/pages/hotel/HeritagePage';


interface HeritageRouteProps {
    searchParams: Promise<{
        sanctuary?: string;
    }>;
}

interface SanctuaryMediaJson {
    heroImage?: string;
    heroAlt?: string;
}

interface SanctuaryEditorialJson {
    eyebrow?: string;
    accolades?: string[];
    architect?: string;
    manifesto?: string;
}

interface SanctuaryArrivalGuideJson {
    chauffeurNotice?: string;
    privateJetAirport?: string;
    helipadCoordinates?: string;
}

function formatCoordinates(latitude: number, longitude: number): string {
    const latDir = latitude >= 0 ? 'N' : 'S';
    const lonDir = longitude >= 0 ? 'E' : 'W';
    return `${Math.abs(latitude).toFixed(4)}° ${latDir}, ${Math.abs(longitude).toFixed(4)}° ${lonDir}`;
}

export default async function HeritageRoute({ searchParams }: HeritageRouteProps) {
    const resolvedParams = await searchParams;
    const requestedSlug = (resolvedParams?.sanctuary || 'sanctuary-positano').toLowerCase();

    const sanctuaries = await prisma.sanctuary.findMany({
        orderBy: { code: 'asc' },
    });

    if (!sanctuaries || sanctuaries.length === 0) {
        notFound();
    }

    const activeSanctuary =
        sanctuaries.find(function (item) {
            return item.slug.toLowerCase() === requestedSlug;
        }) || sanctuaries[0];

    const media = (activeSanctuary.mediaData || {}) as SanctuaryMediaJson;
    const editorial = (activeSanctuary.editorial || {}) as SanctuaryEditorialJson;
    const arrival = (activeSanctuary.arrivalGuide || {}) as SanctuaryArrivalGuideJson;

    const coordinatesDisplay = formatCoordinates(
        activeSanctuary.latitude,
        activeSanctuary.longitude
    );

    const heroData = {
        name: activeSanctuary.name,
        eyebrow: editorial.eyebrow || 'MONOLITHIC ARCHITECTURE',
        accolades: Array.isArray(editorial.accolades) ? editorial.accolades : [],
        architect: editorial.architect || 'Aurelia Architectural Atelier',
        manifesto: editorial.manifesto || activeSanctuary.tagline,
        description: activeSanctuary.description ?? null,
        heroImage: media.heroImage || '/sanctuaries/sanctuary-positano.png',
        heroAlt: media.heroAlt || activeSanctuary.name,
        coordinatesDisplay,
    };

    const timelineItems = sanctuaries.map(function (sanctuary) {
        const itemMedia = (sanctuary.mediaData || {}) as SanctuaryMediaJson;
        const year = new Date(sanctuary.createdAt).getFullYear().toString();

        return {
            id: sanctuary.id,
            slug: sanctuary.slug,
            year,
            code: sanctuary.code,
            regionTag: sanctuary.region.toUpperCase(),
            name: sanctuary.name,
            description: sanctuary.description ?? sanctuary.tagline ?? null,
            imageUrl: itemMedia.heroImage || '/sanctuaries/sanctuary-positano.png',
            imageAlt: itemMedia.heroAlt || sanctuary.name,
        };
    });

    const cartography = {
        sanctuaryName: activeSanctuary.name,
        city: activeSanctuary.city,
        coordinatesDisplay,
        mapUrl: activeSanctuary.mapUrl,
        privateJetAirport: arrival.privateJetAirport || 'Private FBO Aviation Transfer',
        helipadCoordinates: arrival.helipadCoordinates || coordinatesDisplay,
        chauffeurNotice:
            arrival.chauffeurNotice || 'Private chauffeured transfer arranged by Patron Desk.',
        contactEmail: activeSanctuary.contactEmail,
    };

    return (
        <HeritagePage
            activeSanctuarySlug={activeSanctuary.slug}
            heroData={heroData}
            timelineItems={timelineItems}
            cartography={cartography}
            inquiries={{
                sanctuaryName: activeSanctuary.name,
                sanctuarySlug: activeSanctuary.slug,
                contactEmail: activeSanctuary.contactEmail,
                contactPhone: activeSanctuary.contactPhone,
            }}
        />
    );
}

