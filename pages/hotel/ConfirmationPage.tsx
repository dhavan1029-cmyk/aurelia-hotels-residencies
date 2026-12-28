import Link from 'next/link';
import { Footer } from '@/components/layout/Footer';
import { CancelBookingButton } from '@/components/hotel/CancelBookingButton';

// Phase 1: Header, Sanctuary Panorama & Digital Wallet Actions
import {
    ConfirmationHeaderAndHero,
    ConfirmationHeroData,
    confirmationHeroDefaultData,
} from '@/components/hotel/confirmation/ConfirmationHeaderAndHero';

// Phase 2: Official Sovereign Residence Voucher Card
import {
    SovereignVoucherCard,
    SovereignVoucherCardData,
} from '@/components/hotel/confirmation/SovereignVoucherCard';

// Phase 3: Tailor Your Arrival Experience (Sensory & Transfer Calibration)
import {
    ArrivalSensoryCalibrationSection,
    DynamicArrivalCalibrationData,
} from '@/components/hotel/confirmation/ArrivalSensoryCalibrationSection';

// Phase 4: Geographic Coordinates, Transit Guide & Dedicated Concierge Desk
import {
    ArrivalCoordinatesAndConciergeSection,
    ArrivalCoordinatesData,
} from '@/components/hotel/confirmation/ArrivalCoordinatesAndConciergeSection';

export interface ConfirmationPageProps {
    bookingReference?: string;
    heroData?: ConfirmationHeroData;
    voucherData: SovereignVoucherCardData;
    calibrationData?: DynamicArrivalCalibrationData;
    coordinatesData: ArrivalCoordinatesData;
    canCancel?: boolean;
    className?: string;
}

export function ConfirmationPage({
    bookingReference,
    heroData = confirmationHeroDefaultData,
    voucherData,
    calibrationData,
    coordinatesData,
    canCancel = false,
    className = '',
}: ConfirmationPageProps) {
    const resolvedBookingRef = bookingReference || heroData.bookingReference || '';

    return (
        <div
            className={`min-h-screen bg-[#fcf9f4] text-[#1f1e1d] flex flex-col font-sans selection:bg-[#8e763b]/20 selection:text-[#1f1e1d] ${className}`}
        >
            {/* Master Content Workspace */}
            <main className="max-w-360 mx-auto px-4 sm:px-8 lg:px-12 py-10 sm:py-14 space-y-16 sm:space-y-20 w-full flex-1">
                {/* Phase 1: Header, Verified Eyebrow, Panoramic Sanctuary & Action Strip */}
                <ConfirmationHeaderAndHero data={heroData} />

                {/* Phase 2: The Sovereign Residence Voucher Card */}
                <SovereignVoucherCard data={voucherData} />

                {/* Phase 3: Tailor Your Arrival Experience (Sensory Calibrations & Riva Transfer) */}
                <ArrivalSensoryCalibrationSection data={calibrationData} />

                {/* Phase 4: Geographic Coordinates, Transit Guide & Dedicated Concierge Desk */}
                <ArrivalCoordinatesAndConciergeSection data={coordinatesData} />

                {/* Return Navigation & Support Footer Callout */}
                <div className="pt-8 border-t border-[#eeeae2] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-sans text-[#78756d]">
                    <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-[#8e763b]" />
                        <span>
                            {heroData.panorama.estateName} • All reservations secured under Sovereign Key Protocol.
                        </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-6">
                        {canCancel && resolvedBookingRef && (
                            <CancelBookingButton
                                bookingReference={resolvedBookingRef}
                                title={heroData.panorama.estateName}
                                subtitle={`${voucherData.stay.suiteTitle} • ${voucherData.stay.checkInDate} – ${voucherData.stay.checkOutDate}`}
                                bookingType="ACCOMMODATION"
                            />
                        )}
                        <Link
                            href="/profile"
                            className="text-[#1f1e1d] hover:text-[#8e763b] font-medium uppercase tracking-wider transition-colors"
                        >
                            Guest Profile &amp; Sensory Portal →
                        </Link>
                        <Link
                            href="/"
                            className="text-[#1f1e1d] hover:text-[#8e763b] font-medium uppercase tracking-wider transition-colors"
                        >
                            Sanctuary Homepage
                        </Link>
                    </div>
                </div>
            </main>

            {/* Global Sanctuary Footer */}
            <Footer />
        </div>
    );
}

export default ConfirmationPage;
