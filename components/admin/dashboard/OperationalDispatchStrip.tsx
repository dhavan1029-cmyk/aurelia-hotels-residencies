import React from 'react';

export interface OperationalDispatchStripProps {
    marinaDispatchNote: string;
    sommelierCellarNote: string;
}

export function OperationalDispatchStrip({
    marinaDispatchNote,
    sommelierCellarNote,
}: OperationalDispatchStripProps) {
    return (
        <section
            aria-label="Operational Dispatch Status"
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
        >
            {/* Marina Pier Dispatch */}
            <article className="bg-[#f6f3ee] border border-[#e8e4dc] p-5 flex items-start gap-4">
                <div
                    aria-hidden="true"
                    className="w-10 h-10 bg-[#ede4cf] border border-[#e0d3b4] text-[#8e763b] flex items-center justify-center font-serif text-base shrink-0"
                >
                    &#9875;
                </div>
                <div className="space-y-1">
                    <h2 className="font-serif text-base font-medium text-[#1f1e1d]">
                        Marina Pier Dispatch
                    </h2>
                    <p className="text-xs font-sans text-[#55524b] leading-relaxed">
                        {marinaDispatchNote}
                    </p>
                </div>
            </article>

            {/* Sommelier Cellar Status */}
            <article className="bg-[#f6f3ee] border border-[#e8e4dc] p-5 flex items-start gap-4">
                <div
                    aria-hidden="true"
                    className="w-10 h-10 bg-[#ede4cf] border border-[#e0d3b4] text-[#8e763b] flex items-center justify-center font-serif text-base shrink-0"
                >
                    &#10022;
                </div>
                <div className="space-y-1">
                    <h2 className="font-serif text-base font-medium text-[#1f1e1d]">
                        Sommelier Cellar Status
                    </h2>
                    <p className="text-xs font-sans text-[#55524b] leading-relaxed">
                        {sommelierCellarNote}
                    </p>
                </div>
            </article>
        </section>
    );
}

export default OperationalDispatchStrip;