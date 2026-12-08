'use client';

import React from 'react';
import Link from 'next/link';
import { useSearchParams, usePathname } from 'next/navigation';
import { SANCTUARIES_CATALOG, SanctuaryEnclaveSpec } from '@/lib/data/sanctuariesCatalog';

export interface SanctuarySelectorStripProps {
    activeSanctuarySlug?: string;
    targetRoute?: string;
    className?: string;
}

export function SanctuarySelectorStrip({
    activeSanctuarySlug,
    targetRoute,
    className = '',
}: SanctuarySelectorStripProps) {
    const searchParams = useSearchParams();
    const pathname = usePathname();

    // Prioritize searchParams over prop so clicking immediately reflects URL state
    const urlSlug = searchParams?.get('sanctuary');
    const currentSlug = (
        urlSlug ||
        activeSanctuarySlug ||
        'sanctuary-positano'
    ).toLowerCase();

    // Default route to current pathname or fallback to root
    const baseRoute = targetRoute || pathname || '/';

    return (
        <nav
            aria-label="Global Sanctuary Selector"
            className={`w-full bg-[#fcf9f4] border-b border-[#e8e4dc] text-[#1f1e1d] sticky top-0 z-40 shadow-[0_2px_12px_rgba(31,30,29,0.04)] ${className}`}
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-stretch justify-start md:justify-between overflow-x-auto scrollbar-none divide-x divide-[#e8e4dc]">
                    {SANCTUARIES_CATALOG.map(function (sanctuary: SanctuaryEnclaveSpec) {
                        const isCurrent = sanctuary.slug.toLowerCase() === currentSlug;

                        // Preserve other query parameters (checkIn, checkOut, guests)
                        const nextParams = new URLSearchParams(searchParams?.toString() || '');
                        nextParams.set('sanctuary', sanctuary.slug);

                        const targetHref = `${baseRoute}?${nextParams.toString()}`;

                        return (
                            <Link
                                key={sanctuary.id}
                                href={targetHref}
                                prefetch={false}
                                className={`group relative flex-1 min-w-60 md:min-w-0 py-3.5 px-4 sm:px-5 transition-all duration-300 flex items-center justify-between gap-3 ${
                                    isCurrent
                                        ? 'bg-[#f6f3ee]'
                                        : 'bg-[#fcf9f4] hover:bg-[#f6f3ee]/60 opacity-75 hover:opacity-100'
                                }`}
                            >
                                <div className="space-y-0.5 text-left">
                                    <div className="flex items-center gap-2">
                                        <span
                                            className={`text-[9px] font-mono tracking-[0.25em] font-semibold uppercase ${
                                                isCurrent ? 'text-[#8e763b]' : 'text-[#716f6a]'
                                            }`}
                                        >
                                            {sanctuary.code}
                                        </span>
                                        <span className="text-[9px] font-mono tracking-[0.14em] text-[#716f6a] uppercase">
                                            • {sanctuary.regionTag}
                                        </span>
                                    </div>
                                    <p
                                        className={`text-[13px] font-serif tracking-[0.02em] font-medium transition-colors ${
                                            isCurrent
                                                ? 'text-[#1f1e1d]'
                                                : 'text-[#52504b] group-hover:text-[#1f1e1d]'
                                        }`}
                                    >
                                        {sanctuary.name}
                                    </p>
                                </div>

                                <div className="hidden lg:flex flex-col items-end text-right space-y-0.5 shrink-0">
                                    <span className="text-[9px] font-mono tracking-[0.15em] text-[#8e763b] font-semibold">
                                        {sanctuary.elevation}
                                    </span>
                                    <span className="text-[8.5px] font-mono tracking-widest text-[#716f6a]">
                                        {sanctuary.coordinatesDisplay}
                                    </span>
                                </div>

                                {/* Active Monolithic Gold Indicator Bar */}
                                {isCurrent && (
                                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#8e763b]" />
                                )}
                            </Link>
                        );
                    })}
                </div>
            </div>
        </nav>
    );
}

export default SanctuarySelectorStrip;