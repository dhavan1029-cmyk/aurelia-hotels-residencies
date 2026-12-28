import React from 'react';
import { Footer } from '@/components/layout/Footer';
import { CancelBookingButton } from '@/components/hotel/CancelBookingButton';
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
    boardingPasses?: NauticalBoardingPassData[];
    logistics: HarborLogisticsData;
    departureIso: string;
    canCancel?: boolean;
}

export function ExperienceConfirmationPage({
    hero,
    boardingPass,
    boardingPasses,
    logistics,
    departureIso,
    canCancel = false,
}: ExperienceConfirmationPageComponentProps) {
    const isDining = hero.bookingType === 'DINING_RESERVATION';
    const isMaritime = !isDining && Boolean(logistics.swellTelemetry);
    const passesToRender =
        boardingPasses && boardingPasses.length > 0 ? boardingPasses : [boardingPass];

    const isInscribedToStay = hero.settlementMode === 'LINKED_FOLIO';

    return (
        <div className="min-h-screen bg-[#f6f3ee] text-[#1f1e1d] flex flex-col selection:bg-[#8e763b] selection:text-white">
            {/* 1. Dark Editorial Masthead & Key Telemetry Strip */}
            <ExperienceConfirmationHero data={hero} />

            {/* 2. Main 2-Column Pass & Logistics Workspace */}
            <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Left Column: All Inscribed Boarding Passes & Digital Attestations */}
                    <div className="lg:col-span-7 space-y-8">
                        {passesToRender.map(function (pass, idx) {
                            const lineItemId = (pass as NauticalBoardingPassData & { lineItemId?: string }).lineItemId;

                            return (
                                <NauticalBoardingPassDocket
                                    key={`${pass.qrProtocolPayload}-${idx}`}
                                    data={pass}
                                    actionSlot={
                                        <div className="space-y-3">
                                            <PassActionsAndWallet
                                                bookingReference={hero.referenceCode}
                                                patronName={pass.patronName}
                                                courseTitle={pass.courseTitle}
                                                departureIso={departureIso}
                                                departureTimeDisplay={hero.departureTide.time}
                                                departureDateDisplay={hero.departureTide.dateDisplay}
                                                embarkationLocation={hero.embarkation.location}
                                                qrPayload={pass.qrProtocolPayload}
                                                vesselName={pass.vesselManifest.title}
                                                bookingType={pass.bookingType}
                                                isMaritime={isMaritime}
                                            />

                                            {canCancel && (
                                                <div className="flex justify-end pt-1">
                                                    <CancelBookingButton
                                                        bookingReference={hero.referenceCode}
                                                        title={pass.courseTitle}
                                                        subtitle={`${hero.departureTide.dateDisplay} • ${hero.departureTide.time}`}
                                                        bookingType={
                                                            pass.bookingType === 'DINING_RESERVATION'
                                                                ? 'DINING_RESERVATION'
                                                                : 'EXPERIENCE'
                                                        }
                                                        lineItemId={isInscribedToStay ? lineItemId : undefined}
                                                        label={
                                                            isInscribedToStay && lineItemId
                                                                ? 'Remove from Stay Folio'
                                                                : 'Cancel Reservation'
                                                        }
                                                    />
                                                </div>
                                            )}
                                        </div>
                                    }
                                />
                            );
                        })}
                    </div>

                    {/* Right Column: Harbor / Salon / Sanctuary Logistics */}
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
                            {isDining
                                ? 'Table Hold & Courtesy Policy'
                                : isMaritime
                                ? 'Maritime Sovereignty Clause'
                                : 'Sanctuary Courtesy & Rescheduling'}
                        </h3>
                        <p className="text-xs font-sans text-[#615e58] leading-relaxed">
                            {isDining
                                ? 'Your designated table is held for 20 minutes past seating service. Complimentary rescheduling or cancellation is honored up to 24 hours prior.'
                                : isMaritime
                                ? 'Should unexpected swell or Mediterranean weather impede optimal transit comfort, full rescheduling to next calm tide or complete ledger credit is guaranteed without fee.'
                                : 'Should weather or personal schedule require adjustment, complimentary rescheduling or full folio credit is honored up to 24 hours prior.'}
                        </p>
                    </div>

                    <div className="space-y-2">
                        <h3 className="font-serif text-lg text-[#1f1e1d] font-normal">
                            24-Hour Butler Dispatch
                        </h3>
                        <p className="text-xs font-sans text-[#615e58] leading-relaxed">
                            {isDining
                                ? 'Allergies, rare vintage decanting requests, or celebratory table arrangements can be updated until 4 hours prior to seating via internal dial 4.'
                                : isMaritime
                                ? 'Specialized dietary requests, personalized camera gear prep, or offshore floral surprises can be amended until 02:00 prior to morning cast-off via internal dial 4.'
                                : 'Dietary preferences, private transfers, or bespoke staging requests can be updated until 4 hours prior to your scheduled session via internal dial 4.'}
                        </p>
                    </div>

                    <div className="space-y-2">
                        <h3 className="font-serif text-lg text-[#1f1e1d] font-normal">
                            {isDining
                                ? 'Sommelier Provenance Guarantee'
                                : isMaritime
                                ? 'SOLAS Certified Medical'
                                : 'Private Specialist & Safety'}
                        </h3>
                        <p className="text-xs font-sans text-[#615e58] leading-relaxed">
                            {isDining
                                ? 'All cellar allocations are drawn directly from our subterranean limestone vault at 13°C, accompanied by full provenance attestation.'
                                : isMaritime
                                ? 'Riva Aquarama hull is fully equipped with advanced telemetry life-support, AED kit, hypobaric oxygen staging, and certified Italian maritime emergency response.'
                                : 'All sanctuary experiences are led by certified private specialists with full concierge coordination and 24-hour on-property medical readiness.'}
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

