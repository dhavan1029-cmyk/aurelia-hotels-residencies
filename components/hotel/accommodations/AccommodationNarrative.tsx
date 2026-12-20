import { AccommodationNarrativeAndFloorplanData } from "../types/accommodations";


export interface AccommodationNarrativeAndFloorplanProps {
    data?: AccommodationNarrativeAndFloorplanData;
    onExploreFloorplanModal?: () => void;
    className?: string;
}

export function AccommodationNarrativeAndFloorplanSection({
    data,
    onExploreFloorplanModal,
    className = '',
}: AccommodationNarrativeAndFloorplanProps) {

    if (!data) {
        return <div className="text-center py-10 text-[#8e763b] font-sans font-semibold text-sm">
            Accommodation narrative data is not available.
        </div>;
    }

    const {
        sectionEyebrow,
        headline,
        paragraphs,
        features,
        floorplanEyebrow,
        floorplanTitle,
        grossFootprint,
        deckArea,
        legendItems,
        spatialMetrics,
    } = data;

    return (
        <div className={`space-y-10 sm:space-y-12 ${className}`}>
            {/* Stone-Toned 4-Metric Spatial Specs Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-2">
                {spatialMetrics.map(function (metric, idx) {
                    return (
                        <div
                            key={idx}
                            className="bg-white border border-[#e8e4dc] p-4 sm:p-5 flex items-start gap-3.5 transition-all duration-300 hover:shadow-xs"
                        >
                            <div className="flex flex-col gap-2.5">
                                <span className="bg-white shrink-0">
                                    {metric.icon}
                                </span>
                                <span className="font-serif text-xl sm:text-2xl font-normal text-[#1f1e1d] leading-none">
                                    {metric.label}
                                </span>
                                <span className="text-[10px] font-sans uppercase tracking-[0.18em] text-[#78756e] font-medium mt-1.5 leading-snug">
                                    {metric.sublabel}
                                </span>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* 1. Atmospheric Resonance & Architectural Monograph Card */}
            <article className="bg-white border border-[#e8e4dc] p-6 sm:p-8 lg:p-10 shadow-[0_4px_24px_rgba(0,0,0,0.02)]">
                <div>
                    <span className="block text-[10px] sm:text-[11px] font-sans font-semibold uppercase tracking-[0.25em] text-[#8e763b] mb-2.5">
                        {sectionEyebrow}
                    </span>
                    <h2 className="font-serif text-2xl sm:text-3xl lg:text-[34px] font-normal text-[#1f1e1d] tracking-tight leading-[1.2]">
                        {headline}
                    </h2>
                </div>

                {/* Narrative Paragraphs */}
                <div className="mt-5 space-y-4 text-xs sm:text-[13px] md:text-sm text-[#5f5c56] font-sans font-light leading-relaxed max-w-3xl">
                    {paragraphs.map(function (p, idx) {
                        return <p key={idx}>{p}</p>;
                    })}
                </div>

                {/* 3 Stone Architectural Specifications Bar */}
                <div className="mt-8 pt-6 border-t border-[#eeeae2] grid grid-cols-1 sm:grid-cols-3 gap-4 lg:gap-6">
                    {features.map(function (feat, idx) {
                        return (
                            <div
                                key={idx}
                                className="flex items-start gap-3 p-3.5 bg-[#f6f2ea]/70 border border-[#e8e4dc] transition-all hover:bg-[#f6f2ea]"
                            >
                                <div className="p-2 bg-white border border-[#ded9ce] shadow-2xs shrink-0">
                                    {feat.icon}
                                </div>
                                <div className="flex flex-col gap-0.5">
                                    <span className="font-sans text-xs font-semibold text-[#1f1e1d] tracking-tight">
                                        {feat.title}
                                    </span>
                                    <span className="text-[10px] text-[#7a7770] font-sans mt-0.5 leading-snug">
                                        {feat.detail}
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </article>

            {/* 2. Architectural Composition & 1:50 Spatial Floorplan Blueprint */}
            <article className="bg-white border border-[#e8e4dc] p-6 sm:p-8 lg:p-10 shadow-[0_4px_24px_rgba(0,0,0,0.02)]">
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-[#eeeae2] pb-5 mb-6">
                    <div>
                        <span className="block text-[10px] sm:text-[11px] font-sans font-semibold uppercase tracking-[0.25em] text-[#8e763b] mb-1">
                            {floorplanEyebrow}
                        </span>
                        <h3 className="font-serif text-2xl sm:text-[28px] font-normal text-[#1f1e1d] tracking-tight">
                            {floorplanTitle}
                        </h3>
                    </div>

                    <div className="flex items-center gap-2.5 text-[10px] sm:text-[11px] font-sans font-semibold uppercase tracking-[0.18em] text-[#8e8a82]">
                        <span>{grossFootprint}</span>
                        <span>/</span>
                        <span className="text-[#8e763b]">{deckArea}</span>
                    </div>
                </div>

                {/* 1:50 Spatial CAD Floorplan Diagram Frame */}
                <div
                    className="relative w-full bg-[#f6f2ea] border border-[#ded9ce] p-5 sm:p-7 overflow-hidden cursor-crosshair group"
                    onClick={onExploreFloorplanModal}
                >
                    {/* Architectural Grid Texture Background */}
                    <div
                        className="absolute inset-0 opacity-[0.35] pointer-events-none"
                        style={{
                            backgroundImage:
                                'radial-gradient(#8e763b 0.75px, transparent 0.75px)',
                            backgroundSize: '16px 16px',
                        }}
                    />

                    {/* Blueprint Architectural Assembly */}
                    <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch min-h-72.5">
                        {/* Interior Suite Wing (8 cols) */}
                        <div className="md:col-span-8 bg-white/90 border border-[#ded9ce] p-5 sm:p-6 shadow-xs flex flex-col justify-between">
                            <div className="flex items-center justify-between pb-3 border-b border-[#f0ece3] text-[9px] font-sans uppercase tracking-[0.2em] text-[#8e8a82]">
                                <span>INTERIOR CHAMBER • 88 M²</span>
                                <span>LEVEL IV SOUTH WING</span>
                            </div>

                            {/* Interior Zones Layout */}
                            <div className="grid grid-cols-2 gap-4 my-4">
                                <div className="p-4 border border-dashed transition-all duration-200 flex flex-col justify-center items-center text-center bg-[#faf8f5] border-[#ded9ce]">
                                    <div className="w-10 h-7 border border-[#ded9ce] bg-white mb-2 flex items-center justify-center">
                                        <span className="w-8 h-2 bg-[#eeeae2] rounded-xs" />
                                    </div>
                                    <span className="font-serif text-xs font-semibold text-[#1f1e1d]">
                                        Custom Silk King
                                    </span>
                                    <span className="text-[9px] font-sans text-[#7a7770] uppercase tracking-wider mt-0.5">
                                        Primary Chamber
                                    </span>
                                </div>

                                <div className="p-4 border border-dashed transition-all duration-200 flex flex-col justify-center items-center text-center bg-[#faf8f5] border-[#ded9ce]">
                                    <div className="w-9 h-7 border border-[#ded9ce] rounded-md bg-white mb-2 flex items-center justify-center">
                                        <span className="text-[9px] text-[#8e763b]">□</span>
                                    </div>
                                    <span className="font-serif text-xs font-semibold text-[#1f1e1d]">
                                        Oak Living Salon
                                    </span>
                                    <span className="text-[9px] font-sans text-[#7a7770] uppercase tracking-wider mt-0.5">
                                        Panoramic Lounge
                                    </span>
                                </div>
                            </div>

                            {/* Bath & Vanity Row */}
                            <div className="grid grid-cols-2 gap-4 pt-3 border-t border-[#f0ece3] text-[10px] font-sans">
                                <div className="p-2.5 bg-[#fcfaf7] border border-[#ded9ce] flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-[#ded9ce]" />
                                    <span className="text-[#3b3935] font-medium">
                                        Freestanding Bath
                                    </span>
                                </div>
                                <div className="p-2.5 bg-[#fcfaf7] border border-[#ded9ce] flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-[#ded9ce]" />
                                    <span className="text-[#3b3935] font-medium">
                                        Rain Shower &amp; Double Vanity
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Exterior Clifftop Deck Wing (4 cols) */}
                        <div className="md:col-span-4 bg-[#f2ede4]/90 border border-[#ded9ce] p-5 sm:p-6 shadow-xs flex flex-col justify-between">
                            <div className="flex items-center justify-between pb-3 border-b border-[#ded9ce] text-[9px] font-sans uppercase tracking-[0.2em] text-[#8e763b]">
                                <span>CLIFF DECK • 44 M²</span>
                                <span>180° HORIZON</span>
                            </div>

                            {/* Heated Basalt Geothermal Plunge Pool Box */}
                            <div className="p-4 border transition-all duration-200 flex flex-col justify-center items-center text-center my-3 bg-[#bfa76f]/10 border-[#ded9ce]">
                                <span className="font-serif text-xs font-semibold text-[#1f1e1d]">
                                    Basalt Plunge Pool
                                </span>
                                <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-white/80 border border-[#ded9ce] text-[8px] font-sans font-bold text-[#8e763b] uppercase tracking-wider">
                                    32°C GEOTHERMAL
                                </span>
                            </div>

                            {/* Teak Solarium Deck Area */}
                            <div className="p-2.5 bg-white/70 border border-[#ded9ce] text-center text-[10px] font-sans text-[#5c5952]">
                                <span className="font-medium">Teak Solarium Deck</span>
                                <span className="block text-[8px] uppercase tracking-wider text-[#8e8a82] mt-0.5">
                                    2 Sunken Daybeds
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Bottom Blueprint Legend Bar */}
                <div className="mt-5 pt-4 border-t border-[#eeeae2] flex flex-wrap items-center justify-between gap-4 text-xs font-sans text-[#6e6b64]">
                    <div className="flex flex-wrap items-center gap-5 sm:gap-6">
                        {legendItems.map(function (item, idx) {
                            return (
                                <div key={idx} className="flex items-center gap-2">
                                    <span
                                        className={`w-2.5 h-2.5 ${item.colorClass} border border-black/10`}
                                    />
                                    <span className="text-[11px] font-medium text-[#3b3935]">
                                        {item.label}
                                    </span>
                                </div>
                            );
                        })}
                    </div>

                    <button
                        type="button"
                        onClick={onExploreFloorplanModal}
                        className="inline-flex items-center gap-1.5 text-[10px] font-sans font-semibold uppercase tracking-[0.2em] text-[#8e763b] hover:text-[#1f1e1d] transition-colors cursor-pointer"
                    >
                        <span>EXPAND BLUEPRINT CAD</span>
                        <span>→</span>
                    </button>
                </div>
            </article>
        </div>
    );
}

export default AccommodationNarrativeAndFloorplanSection;
