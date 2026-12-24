import { prisma } from '@/lib/config/prisma';
import { FilterBar, SanctuaryCategory } from '@/components/hotel/accommodations/AccommodationFilterBar';
import { AccommodationsHeader } from '@/components/hotel/accommodations/AccommodationsHeader';
import AccommodationListings from '@/components/hotel/accommodations/AccommodationListings';
import { Footer } from '@/components/layout/Footer';

export interface SearchParamsValues {
    category?: SanctuaryCategory;
    sanctuary?: string;
    checkIn?: string;
    checkOut?: string;
    suites?: string;
    guests?: string;
    sortBy?: string;
}

interface AccommodationsProps {
    searchParams: Promise<SearchParamsValues>;
}

export default async function Accommodations({ searchParams }: AccommodationsProps) {
    const params = await searchParams;
    const sanctuarySlug = params.sanctuary?.trim();

    const activeSanctuary = sanctuarySlug
        ? await prisma.sanctuary.findUnique({
              where: { slug: sanctuarySlug },
              select: {
                  name: true,
                  city: true,
                  country: true,
                  tagline: true,
                  description: true,
                  coordinates: true,
                  contactPhone: true,
              },
          })
        : null;

    const conciergePhone = activeSanctuary?.contactPhone || '+39089875000';
    const conciergeTelHref = `tel:${conciergePhone.replace(/[^+\d]/g, '')}`;

    return (
        <section className="relative w-full h-fit bg-[#fcf9f4] pt-5 lg:pt-10 text-[#1f1e1d]">
            {/* Header: Editorial Monograph & Sanctuary Geo Coordinates */}
            <AccommodationsHeader sanctuary={activeSanctuary} />

            {/* Stone-Toned Filter & Sort Control Strip Box */}
            <FilterBar initFilters={params} />

            <section className="w-full bg-[#fcf9f4] py-20 sm:py-10 lg:py-10 px-4 sm:px-8 lg:px-12 border-b border-[#e8e4dc]">
                <div className="max-w-340 mx-auto space-y-12 sm:space-y-16">
                    {/* <AccommodationListings searchParams={params} /> */}

                    {/* 3. Dark Bespoke Multi-Week Stays Callout Banner */}
                    <div className="bg-[#1f1e1d] text-[#fcf9f4] border border-[#383530] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 shadow-xl">
                        <div>
                            <span className="text-[10px] font-sans font-semibold uppercase tracking-[0.25em] text-[#bfa76f] block mb-1">
                                EXCLUSIVE RESIDENTIAL ENCLAVES
                            </span>
                            <h3 className="font-serif text-2xl sm:text-3xl font-normal text-white tracking-tight">
                                Bespoke Multi-Week Stays &amp; Entire Wing Buyouts
                            </h3>
                            <p className="mt-1.5 text-xs sm:text-[13px] text-[#a4a098] font-sans font-light max-w-xl leading-relaxed">
                                Direct inquiries for multi-suite buyout itineraries, private helicopter charter arrivals, and dedicated Riva yacht tender mooring.
                            </p>
                        </div>

                        <a
                            href={conciergeTelHref}
                            className="px-6 py-3.5 bg-[#bfa76f] hover:bg-[#aa935e] text-white font-sans text-[11px] font-semibold uppercase tracking-[0.2em] whitespace-nowrap transition-all shadow-md self-stretch sm:self-auto text-center active:scale-[0.99]"
                        >
                            CALL CONCIERGE DESK
                        </a>
                    </div>
                </div>
            </section>

            <Footer />
        </section>
    );
}

