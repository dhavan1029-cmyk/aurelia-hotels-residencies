import React from 'react';
import { Footer } from '@/components/layout/Footer';
import { ExperienceConfirmationHero } from '@/components/hotel/experiences/confirmation/ExperienceConfirmationHero';
import { NauticalBoardingPassDocket } from '@/components/hotel/experiences/confirmation/NauticalBoardingPassDocket';
import { PassActionsAndWallet } from '@/components/hotel/experiences/confirmation/PassActionsAndWallet';
import { HarborLogisticsAndSkipperRail } from '@/components/hotel/experiences/confirmation/HarborLogisticsAndSkipperRail';
import {
    ExperienceConfirmationHeroData,
    HarborLogisticsData,
    NauticalBoardingPassData,
} from '@/components/hotel/experiences/confirmation/experienceConfirmation';

export interface ExperienceConfirmationPageComponentProps {
    hero: ExperienceConfirmationHeroData;
    boardingPass: NauticalBoardingPassData;
    logistics: HarborLogisticsData;
    departureIso: string;
}

export function ExperienceConfirmationPage({
    hero,
    boardingPass,
    logistics,
    departureIso,
}: ExperienceConfirmationPageComponentProps) {
    const isDining = hero.bookingType === 'DINING_RESERVATION';

    return (
        <div className="min-h-screen bg-[#f6f3ee] text-[#1f1e1d] flex flex-col selection:bg-[#8e763b] selection:text-white">
            {/* 1. Dark Editorial Masthead & Key Telemetry Strip */}
            <ExperienceConfirmationHero data={hero} />

            {/* 2. Main 2-Column Pass & Logistics Workspace */}
            <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Left Column: Physical Boarding Pass & Digital Attestation */}
                    <div className="lg:col-span-7">
                        <NauticalBoardingPassDocket
                            data={boardingPass}
                            actionSlot={
                                <PassActionsAndWallet
                                    bookingReference={hero.referenceCode}
                                    patronName={boardingPass.patronName}
                                    courseTitle={boardingPass.courseTitle}
                                    departureIso={departureIso}
                                    departureTimeDisplay={hero.departureTide.time}
                                    departureDateDisplay={hero.departureTide.dateDisplay}
                                    embarkationLocation={hero.embarkation.location}
                                    qrPayload={boardingPass.qrProtocolPayload}
                                    vesselName={boardingPass.vesselManifest.title}
                                />
                            }
                        />
                    </div>

                    {/* Right Column: Harbor / Salon Logistics */}
                    <div className="lg:col-span-5">
                        <HarborLogisticsAndSkipperRail data={logistics} />
                    </div>
                </div>

                {/* 3. Institutional Custodianship & Clauses */}
                <section
                    aria-label="Sanctuary Custodianship and Standards"
                    className="mt-14 pt-10 border-t border-[#ded9ce] grid grid-cols-1 md:grid-cols-3 gap-8"
                >
                    <div className="space-y-2">
                        <h3 className="font-serif text-lg text-[#1f1e1d] font-normal">
                            {isDining ? 'Table Hold & Courtesy Policy' : 'Maritime Sovereignty Clause'}
                        </h3>
                        <p className="text-xs font-sans text-[#615e58] leading-relaxed">
                            {isDining
                                ? 'Your designated cliffside table is held for 20 minutes past seating service. Complimentary rescheduling or cancellation is honored up to 24 hours prior.'
                                : 'Should unexpected swell or Mediterranean weather impede optimal transit comfort, full rescheduling to next calm tide or complete ledger credit is guaranteed without fee.'}
                        </p>
                    </div>

                    <div className="space-y-2">
                        <h3 className="font-serif text-lg text-[#1f1e1d] font-normal">
                            24-Hour Butler Dispatch
                        </h3>
                        <p className="text-xs font-sans text-[#615e58] leading-relaxed">
                            {isDining
                                ? 'Allergies, rare vintage decanting requests, or celebratory table arrangements can be updated until 4 hours prior to seating via internal dial 4.'
                                : 'Specialized dietary requests, personalized camera gear prep, or offshore floral surprises can be amended until 02:00 prior to morning cast-off via internal dial 4.'}
                        </p>
                    </div>

                    <div className="space-y-2">
                        <h3 className="font-serif text-lg text-[#1f1e1d] font-normal">
                            {isDining ? 'Sommelier Provenance Guarantee' : 'SOLAS Certified Medical'}
                        </h3>
                        <p className="text-xs font-sans text-[#615e58] leading-relaxed">
                            {isDining
                                ? 'All cellar allocations are drawn directly from our subterranean limestone vault at 13°C, accompanied by full provenance attestation.'
                                : 'Riva Aquarama hull is fully equipped with advanced telemetry life-support, AED kit, hypobaric oxygen staging, and certified Italian maritime emergency response.'}
                        </p>
                    </div>
                </section>
            </main>

            {/* 4. Global Sanctuary Footer */}
            <Footer />
        </div>
    );
}

export default ExperienceConfirmationPage;
