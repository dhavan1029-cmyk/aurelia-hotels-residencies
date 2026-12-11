import React from 'react';

export interface CuratedCellarAccessCardProps {
    sanctuaryName: string;
    imperialPatronsCount: number;
    sovereignPatronsCount: number;
}

export function CuratedCellarAccessCard({
    sanctuaryName,
    imperialPatronsCount,
    sovereignPatronsCount,
}: CuratedCellarAccessCardProps) {
    return (
        <section
            aria-label="Curated Cellar Access and Private Allocations"
            className="bg-[#1f1e1d] text-[#fcf9f4] p-6 border border-[#1f1e1d] flex flex-col sm:flex-row sm:items-center justify-between gap-6"
        >
            <div className="space-y-1.5">
                <span className="block text-[10px] font-mono uppercase tracking-[0.18em] text-[#bfa76f]">
                    La Cripta Enoteca • Private Vault
                </span>
                <h3 className="font-serif text-xl text-[#fcf9f4]">
                    Curated Cellar Access &amp; Rare Cru Allocations
                </h3>
                <p className="text-xs text-[#ded9ce] max-w-xl leading-relaxed">
                    {imperialPatronsCount} Imperial Honorary and{' '}
                    {sovereignPatronsCount} Sovereign Key patrons currently hold
                    subterranean cellar allocations at {sanctuaryName}.
                </p>
            </div>

            <div className="flex items-center gap-4 shrink-0 border-t sm:border-t-0 sm:border-l border-white/15 pt-4 sm:pt-0 sm:pl-6">
                <div className="text-right">
                    <span className="block text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#bfa76f]">
                        Vault Protocol
                    </span>
                    <span className="font-mono text-xs text-[#fcf9f4]">
                        13.5°C • 72% RH
                    </span>
                </div>
            </div>
        </section>
    );
}

export default CuratedCellarAccessCard;
