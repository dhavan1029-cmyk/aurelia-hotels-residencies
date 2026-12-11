import React from 'react';

export interface HousekeepingPhilosophyStripProps {
    sanctuaryName: string;
}

export function HousekeepingPhilosophyStrip({
    sanctuaryName,
}: HousekeepingPhilosophyStripProps) {
    return (
        <section
            aria-label="Aurelia White-Glove Turnaround Standards"
            className="bg-[#fcf9f4] border border-[#e8e4dc] p-6 grid grid-cols-1 md:grid-cols-3 gap-6"
        >
            <div className="space-y-1.5">
                <span className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#8e763b]">
                    01 • White-Glove Seal
                </span>
                <h3 className="font-serif text-base text-[#1f1e1d]">
                    5-Point Readiness Verification
                </h3>
                <p className="text-xs text-[#55524b] leading-relaxed">
                    Every suite at {sanctuaryName} requires senior majordomo sign-off on
                    linen tension, olfactory atomization, and travertine finishes prior
                    to guest arrival.
                </p>
            </div>

            <div className="space-y-1.5">
                <span className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#8e763b]">
                    02 • Climate &amp; Acoustic Staging
                </span>
                <h3 className="font-serif text-base text-[#1f1e1d]">
                    Pre-Arrival Sensory Calibration
                </h3>
                <p className="text-xs text-[#55524b] leading-relaxed">
                    Thermal presets and circadian lighting scenes are synchronized two
                    hours before check-in based on each patron&apos;s Sovereign dossier.
                </p>
            </div>

            <div className="space-y-1.5">
                <span className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#8e763b]">
                    03 • Discreet Engineering
                </span>
                <h3 className="font-serif text-base text-[#1f1e1d]">
                    Zero-Friction Maintenance
                </h3>
                <p className="text-xs text-[#55524b] leading-relaxed">
                    Suites flagged with special protocols are isolated from arrival
                    assignment until engineering logs are cleared and re-inspected.
                </p>
            </div>
        </section>
    );
}

export default HousekeepingPhilosophyStrip;