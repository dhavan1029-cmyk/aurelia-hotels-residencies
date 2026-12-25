import Image from 'next/image';
import Link from 'next/link';
import type { AccommodationBookingContext, BasicAccommodationBookingParams } from '@/lib/hotel/mappers/AccommodationDetailsMapper';
import type { SiblingAccommodationItem } from '../types/accommodations';

export interface AccommodationArchitecturalSiblingsProps {
    data: SiblingAccommodationItem[];
    currentSanctuaryName?: string;
    bookingParams?: BasicAccommodationBookingParams;
    className?: string;
}

function buildBookingQueryString(bookingParams?: BasicAccommodationBookingParams): string {
    if (!bookingParams) return '';
    const search = new URLSearchParams();
    if (bookingParams.checkInDate) search.set('checkInDate', bookingParams.checkInDate);
    if (bookingParams.checkOutDate) search.set('checkOutDate', bookingParams.checkOutDate);
    if (bookingParams.nightsCount) search.set('nightsCount', String(bookingParams.nightsCount));
    if (bookingParams.guestsCount) search.set('guestsCount', String(bookingParams.guestsCount));
    const query = search.toString();
    return query ? `?${query}` : '';
}

export function AccommodationArchitecturalSiblingsSection({
    data,
    currentSanctuaryName = 'Aurelia Sanctuary',
    bookingParams,
    className = '',
}: AccommodationArchitecturalSiblingsProps) {
    if (!data || data.length === 0) return null;

    const querySuffix = buildBookingQueryString(bookingParams);

    return (
        <section
            className={`bg-[#f6f3ee] py-16 sm:py-20 px-4 sm:px-8 lg:px-12 border-t border-[#e8e4dc] ${className}`}
        >
            <div className="max-w-340 mx-auto">
                {/* Section Header Strip */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 mb-10 border-b border-[#ded9ce]">
                    <div>
                        <span className="block text-[10px] font-mono font-semibold uppercase tracking-[0.26em] text-[#8e763b] mb-2.5">
                            ARCHITECTURAL SIBLINGS • {currentSanctuaryName.toUpperCase()}
                        </span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#1f1e1d] tracking-tight leading-tight">
                            Alternative Sanctuaries of Equal Distinction
                        </h2>
                        <p className="mt-2.5 text-xs sm:text-[13px] text-[#55524d] font-sans font-light max-w-2xl leading-relaxed">
                            Should your preferred residence be reserved during your chosen stay horizon, our estate offers these complementary architectural categories.
                        </p>
                    </div>

                    <Link
                        href={`/accommodations${querySuffix}`}
                        className="group inline-flex items-center gap-2.5 px-5 py-3 bg-white hover:bg-[#1f1e1d] text-[#1f1e1d] hover:text-white border border-[#ded9ce] hover:border-[#1f1e1d] text-[10px] font-sans font-semibold uppercase tracking-[0.22em] transition-all duration-300 shrink-0 shadow-2xs"
                    >
                        <span>VIEW ALL ESTATE RESIDENCES</span>
                        <span className="text-sm font-normal transform transition-transform duration-300 group-hover:translate-x-1">
                            →
                        </span>
                    </Link>
                </div>

                {/* 2-Column Responsive Sibling Category Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
                    {data.map(function (item) {
                        return (
                            <article
                                key={item.id}
                                className="group bg-[#fcf9f4] border border-[#ded9ce] overflow-hidden shadow-[0_4px_24px_rgba(31,30,29,0.03)] hover:shadow-[0_16px_40px_rgba(31,30,29,0.07)] hover:border-[#8e763b]/60 transition-all duration-500 flex flex-col justify-between"
                            >
                                <div>
                                    {/* Media Aspect Container */}
                                    <div className="relative aspect-16/10 w-full overflow-hidden bg-[#eeeae2]">
                                        <Image
                                            src={`/accommodations${item.heroImageUrl}`}
                                            alt={item.name}
                                            fill
                                            sizes="(max-width: 768px) 100vw, 50vw"
                                            className="object-cover object-center transform transition-transform duration-700 ease-out group-hover:scale-105"
                                        />
                                        <div className="absolute inset-0 bg-linear-to-t from-[#1f1e1d]/70 via-[#1f1e1d]/10 to-transparent pointer-events-none" />

                                        {/* Top Badges Overlay */}
                                        <div className="absolute top-4 left-4 z-10 flex flex-wrap items-center gap-2">
                                            <span className="px-2.5 py-1 bg-[#1f1e1d]/85 backdrop-blur-md text-white font-mono text-[9px] font-semibold uppercase tracking-[0.2em]">
                                                {item.category}
                                            </span>
                                            {item.badge && (
                                                <span className="px-2.5 py-1 bg-[#8e763b]/95 backdrop-blur-md text-white font-mono text-[9px] font-semibold uppercase tracking-[0.18em]">
                                                    {item.badge}
                                                </span>
                                            )}
                                        </div>

                                        {/* Bottom Price Plaque */}
                                        <div className="absolute bottom-4 right-4 z-10 bg-[#fcf9f4]/95 backdrop-blur-md px-3.5 py-2 border border-[#ded9ce] shadow-sm text-right">
                                            <div className="flex items-baseline gap-1">
                                                <span className="font-serif text-lg sm:text-xl font-normal text-[#1f1e1d] tracking-tight leading-none">
                                                    {item.currencySymbol}
                                                    {item.basePriceNightly.toLocaleString()}
                                                </span>
                                                <span className="text-[10px] font-sans text-[#78756d] uppercase tracking-wider">
                                                    / night
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Monograph Details */}
                                    <div className="p-6 sm:p-7">
                                        <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.2em] text-[#8e763b] mb-2">
                                            <span>{item.squareMeters} M²</span>
                                            <span className="text-[#78756d]">{item.elevationTag}</span>
                                        </div>

                                        <h3 className="font-serif text-2xl sm:text-[26px] font-normal text-[#1f1e1d] tracking-tight leading-snug group-hover:text-[#8e763b] transition-colors">
                                            {item.name}
                                        </h3>

                                        <p className="mt-2.5 text-xs sm:text-[13px] text-[#55524d] font-sans font-light leading-relaxed line-clamp-2">
                                            {item.tagline}
                                        </p>

                                        {/* Distinct Features Strip */}
                                        {item.features.length > 0 && (
                                            <div className="flex flex-wrap items-center gap-1.5 mt-5 pt-4 border-t border-[#e8e4dc]">
                                                {item.features.map(function (feat, idx) {
                                                    return (
                                                        <span
                                                            key={idx}
                                                            className="px-2.5 py-1 bg-white border border-[#ded9ce] text-[9px] font-mono font-medium uppercase tracking-[0.16em] text-[#55524d]"
                                                        >
                                                            {feat}
                                                        </span>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Card Action Footer */}
                                <div className="px-6 sm:px-7 py-4 bg-white border-t border-[#e8e4dc] flex items-center justify-between gap-4">
                                    <span className="text-[11px] font-sans text-[#6e6b64] truncate">
                                        <span className="text-[#8e763b] mr-1.5">✦</span>
                                        {item.privilegeText}
                                    </span>

                                    <Link
                                        href={`/accommodations/${item.slug}${querySuffix}`}
                                        className="inline-flex items-center gap-1.5 text-[10px] font-sans font-semibold uppercase tracking-[0.22em] text-[#1f1e1d] hover:text-[#8e763b] transition-colors cursor-pointer shrink-0"
                                    >
                                        <span>EXPLORE</span>
                                        <span className="text-sm font-normal transform transition-transform duration-300 group-hover:translate-x-1">
                                            →
                                        </span>
                                    </Link>
                                </div>
                            </article>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}