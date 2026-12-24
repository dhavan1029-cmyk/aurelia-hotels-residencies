export type ConfirmationBookingType = 'EXPERIENCE' | 'DINING_RESERVATION';
export type ConfirmationSettlementMode = 'LINKED_FOLIO' | 'STANDALONE';

export interface ExperienceConfirmationHeroData {
    bookingType: ConfirmationBookingType;
    settlementMode: ConfirmationSettlementMode;
    referenceCode: string; // e.g. "EXP-2026-8829" or "DIN-2026-4021"
    statusBadge: string;
    verificationLabel: string;
    eyebrow: string;
    headline: string;
    summaryText: string;
    heroImageUrl: string;
    vesselRegistered: {
        title: string;
        subtitle: string;
    };
    departureTide: {
        time: string;
        dateDisplay: string;
    };
    embarkation: {
        location: string;
        detail: string;
    };
    sovereignFolio: {
        suiteLabel: string;
        settlementNote: string;
    };
}

export interface NauticalBoardingPassData {
    lineItemId?: string;
    bookingType: ConfirmationBookingType;
    settlementMode: ConfirmationSettlementMode;
    formCode: string; // e.g. "FORM NAV-26B" or "FORM GAS-402"
    patronName: string;
    patronResidence: string;
    charterTierLabel: string;
    courseTitle: string;
    courseDescription: string;
    vesselManifest: {
        title: string;
        specs: string;
    };
    partyCapacity: {
        countDisplay: string;
        detail: string;
    };
    cellarProvisions: {
        title: string;
        detail: string;
    };
    subseaEquipment: {
        title: string;
        detail: string;
    };
    settlementModality: string;
    balanceDueDisplay: string;
    balanceStatus: string;
    qrProtocolPayload: string;
    sha256Hash: string;
    charterImageUrl: string;
    charterImageCaption: string;
    fleetUnitLabel: string;
}

export interface HarborLogisticsData {
    bookingType: ConfirmationBookingType;
    captain: {
        name: string;
        title: string;
        assistedBy: string;
        avatarUrl: string;
        radioChannel: string;
        standbyReadiness: string;
        harborPhone: string;
    };
    embarkationProtocol: {
        berthLabel: string;
        coordinates: string;
        mapImageUrl: string;
        mooringTag: string;
        steps: Array<{
            id: string;
            timeOrTag: string;
            description: string;
        }>;
    };
    swellTelemetry?: {
        statusBadge: string;
        waveSwell: string;
        waveNote: string;
        windVector: string;
        windNote: string;
        seaTemp: string;
        seaNote: string;
        peakSlackTime: string;
        departureMarkerLabel: string;
    };
    passageContinuity: {
        title: string;
        description: string;
        menuHref: string;
    };
}

export interface ExperienceConfirmationPageData {
    hero: ExperienceConfirmationHeroData;
    boardingPass: NauticalBoardingPassData;
    logistics: HarborLogisticsData;
}
