import { Prisma } from '@/app/generated/prisma/client';
import { AccommodationGallerySection } from '@/components/hotel/accommodations/AccommodationGallerySection';
import { AccommodationNarrativeAndFloorplanSection } from '@/components/hotel/accommodations/AccommodationNarrative';
import { AccommodationBookingRail } from '@/components/hotel/accommodations/AccommodationBookingRail';
import { PrivilegesAndPoliciesSection } from '@/components/hotel/accommodations/PrivilegesAndPolicies';
import { AccommodationArchitecturalSiblingsSection } from '@/components/hotel/accommodations/ArchitecturalSiblingsSection';
import { Footer } from '@/components/layout/Footer';
import type { BookedDateRange } from '@/lib/utils/availability';
import {
    BasicAccommodationBookingParams,
    mapAccommodationDetails,
    mapAccommodationSiblings,
} from '@/lib/hotel/mappers/AccommodationDetailsMapper';

export type AccommodationWithSanctuaryPayload = Prisma.AccommodationCategoryGetPayload<{
    include: {
        roomUnits: true;
        sanctuary: {
            select: {
                id: true;
                name: true;
                slug: true;
                code: true;
                arrivalGuide: true;
                accommodations: {
                    include: {
                        roomUnits: true;
                    };
                };
            };
        };
    };
}>;

interface PageProps {
    accommodation: AccommodationWithSanctuaryPayload;
    bookingParams?: BasicAccommodationBookingParams;
    bookedRanges?: BookedDateRange[];
}

export function AccommodationDetailsPage({
    accommodation,
    bookingParams,
    bookedRanges = [],
}: PageProps) {
    const accommodationDetails = mapAccommodationDetails(accommodation, {
        bookingContext: bookingParams,
    });

    const { gallery, narrativeAndFloorplan, privilegesAndPolicies, rateBreakdown } =
        accommodationDetails;

    const siblings = mapAccommodationSiblings(
        accommodation.sanctuary.accommodations || [],
        accommodation.id,
        accommodation.sanctuary.name
    );

    return (
        <main className="bg-[#fcf9f4] min-h-screen text-[#1f1e1d]">
            {/* Phase 1: Header, Asymmetric Gallery & Spatial Specs */}
            <AccommodationGallerySection data={gallery} />

            {/* Container for Phase 2 & Phase 3 (Sticky Booking Rail) */}
            <div className="max-w-340 mx-auto py-10 px-4 md:px-8">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
                    {/* Left 8 Columns: Narrative, Specs, Floorplan & Privileges */}
                    <div className="lg:col-span-8 space-y-10 sm:space-y-12">
                        <AccommodationNarrativeAndFloorplanSection data={narrativeAndFloorplan} />

                        <PrivilegesAndPoliciesSection
                            data={privilegesAndPolicies}
                            accommodationDb={accommodation}
                            sanctuaryDb={accommodation.sanctuary}
                        />
                    </div>

                    {/* Right 4 Columns: Sticky Folio Booking Rail */}
                    <div className="lg:col-span-4 sticky top-24 z-20">
                        <AccommodationBookingRail
                            sanctuarySlug={accommodation.sanctuary.slug}
                            suiteSlug={accommodation.slug}
                            data={rateBreakdown}
                            bookedRanges={bookedRanges}
                        />
                    </div>
                </div>
            </div>

            {/* Sibling Sanctuaries Carousel / Grid */}
            {siblings.length > 0 && (
                <AccommodationArchitecturalSiblingsSection 
                    data={siblings}
                    currentSanctuaryName={accommodation.sanctuary.name}
                    bookingParams={bookingParams} 
                />
            )}

            {/* Persistent Platform Footer */}
            <Footer />
        </main>
    );
}
