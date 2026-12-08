import React from 'react';
import Link from 'next/link';

export interface HeritageInquiriesSectionProps {
    sanctuaryName: string;
    sanctuarySlug: string;
    contactEmail: string;
    contactPhone: string;
}

export function HeritageInquiriesSection({
    sanctuaryName,
    sanctuarySlug,
    contactEmail,
    contactPhone,
}: HeritageInquiriesSectionProps) {
    const mailtoHref = `mailto:${contactEmail}?subject=${encodeURIComponent(
        `Private Architectural Consultation — ${sanctuaryName}`
    )}`;

    return (
        <section
            aria-labelledby="heritage-inquiries-heading"
            className="w-full bg-[#191817] text-[#fcf9f4] border-b border-[#2d2b27]"
        >
            <div className="max-w-4xl mx-auto px-6 sm:px-8 py-16 lg:py-24 text-center space-y-6">
                <span className="block text-[10px] font-mono tracking-[0.25em] uppercase text-[#bfa76f] font-semibold">
                    PRIVATE RESIDENCY &amp; ARCHITECTURAL TOURS
                </span>

                <h2
                    id="heritage-inquiries-heading"
                    className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal tracking-tight text-[#fcf9f4]"
                >
                    Sovereign Solitude Inquiries
                </h2>

                <p className="font-sans text-sm sm:text-base text-[#dcdad5] max-w-xl mx-auto leading-relaxed">
                    Arrange a private architectural consultation, seasonal sanctuary residency, or
                    bespoke helicopter transfer with our Patron Desk.
                </p>

                <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
                    <a
                        href={mailtoHref}
                        className="w-full sm:w-auto inline-flex items-center justify-center px-7 py-3.5 bg-[#fcf9f4] text-[#191817] text-[11px] font-mono tracking-[0.2em] uppercase font-semibold hover:bg-[#bfa76f] hover:text-[#191817] transition-colors"
                    >
                        Inquire with Patron Desk
                    </a>

                    <Link
                        href={`/accommodations?sanctuary=${encodeURIComponent(sanctuarySlug)}`}
                        className="w-full sm:w-auto inline-flex items-center justify-center px-7 py-3.5 bg-transparent border border-[#52504b] text-[#fcf9f4] text-[11px] font-mono tracking-[0.2em] uppercase hover:border-[#bfa76f] hover:text-[#bfa76f] transition-colors"
                    >
                        Explore Residences
                    </Link>
                </div>

                <p className="pt-2 text-[10px] font-mono tracking-[0.18em] uppercase text-[#9c9489]">
                    DIRECT PATRON LINE: {contactPhone}
                </p>
            </div>
        </section>
    );
}

export default HeritageInquiriesSection;