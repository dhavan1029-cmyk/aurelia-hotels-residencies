'use client';

import React, { useState, useTransition } from 'react';

export interface PassActionsAndWalletProps {
    bookingReference: string;
    patronName: string;
    courseTitle: string;
    departureIso: string; // ISO date string e.g. "2026-10-28T08:30:00"
    departureTimeDisplay: string; // "08:30 AM"
    departureDateDisplay: string; // "Wednesday, 28 Oct 2026"
    embarkationLocation: string; // "Berth 01 Pontoon, Positano Harbor"
    qrPayload: string;
    vesselName: string; // "1971 Riva Aquarama Special" or venue/experience title
    bookingType?: 'EXPERIENCE' | 'DINING_RESERVATION';
    isMaritime?: boolean;
}

function inferMaritime(courseTitle: string, vesselName: string): boolean {
    const text = `${courseTitle} ${vesselName}`.toLowerCase();
    return (
        text.includes('riva') ||
        text.includes('yacht') ||
        text.includes('boat') ||
        text.includes('maritime') ||
        text.includes('sail') ||
        text.includes('capri')
    );
}

export function PassActionsAndWallet({
    bookingReference,
    patronName,
    courseTitle,
    departureIso,
    departureTimeDisplay,
    departureDateDisplay,
    embarkationLocation,
    qrPayload,
    vesselName,
    bookingType = 'EXPERIENCE',
    isMaritime,
}: PassActionsAndWalletProps) {
    const [isGeneratingWallet, startWalletTransition] = useTransition();
    const [isExportingPdf, setIsExportingPdf] = useState(false);
    const [actionNotice, setActionNotice] = useState<string | null>(null);

    const isDining = bookingType === 'DINING_RESERVATION';
    const maritimeMode = !isDining && (isMaritime ?? inferMaritime(courseTitle, vesselName));

    // 1. Apple Wallet (.pkpass) Pass Token Generation Handler
    function handleAddToAppleWallet() {
        startWalletTransition(function () {
            try {
                const organizationName = isDining
                    ? 'Aurelia Gastronomic Sanctuary'
                    : maritimeMode
                    ? 'Aurelia Maritime Fleet'
                    : 'Aurelia Hotels & Residences';

                const logoText = isDining
                    ? 'AURELIA DINING'
                    : maritimeMode
                    ? 'AURELIA FLEET'
                    : 'AURELIA SANCTUARY';

                const passTypeIdentifier = isDining
                    ? 'pass.com.aureliahotels.dining'
                    : maritimeMode
                    ? 'pass.com.aureliahotels.maritime'
                    : 'pass.com.aureliahotels.experience';

                const passDescription = isDining
                    ? `${courseTitle} — Gastronomic Table Pass`
                    : maritimeMode
                    ? `${courseTitle} — Nautical Boarding Pass`
                    : `${courseTitle} — Sanctuary Experience Pass`;

                const walletPayload = {
                    formatVersion: 1,
                    passTypeIdentifier,
                    serialNumber: bookingReference,
                    teamIdentifier: 'AURELIA99K',
                    organizationName,
                    description: passDescription,
                    logoText,
                    foregroundColor: 'rgb(252, 249, 244)',
                    backgroundColor: 'rgb(25, 24, 23)',
                    labelColor: 'rgb(191, 167, 111)',
                    barcode: {
                        message: qrPayload,
                        format: 'PKBarcodeFormatQR',
                        messageEncoding: 'iso-8859-1',
                    },
                    primaryFields: [
                        {
                            key: 'course',
                            label: isDining ? 'DINING VENUE' : maritimeMode ? 'EXPEDITION' : 'EXPERIENCE',
                            value: courseTitle,
                        },
                    ],
                    secondaryFields: [
                        {
                            key: 'patron',
                            label: 'DESIGNATED PATRON',
                            value: patronName,
                        },
                        {
                            key: 'vessel',
                            label: isDining ? 'SALON' : maritimeMode ? 'VESSEL' : 'SANCTUARY',
                            value: vesselName,
                        },
                    ],
                    auxiliaryFields: [
                        {
                            key: 'departure',
                            label: isDining ? 'SEATING' : maritimeMode ? 'DEPARTURE TIDE' : 'SCHEDULED',
                            value: `${departureTimeDisplay} • ${departureDateDisplay}`,
                        },
                        {
                            key: 'embarkation',
                            label: isDining ? 'LOCATION' : maritimeMode ? 'EMBARKATION' : 'MEETING POINT',
                            value: embarkationLocation,
                        },
                    ],
                };

                const filenamePrefix = isDining
                    ? 'Aurelia-Dining-Pass'
                    : maritimeMode
                    ? 'Aurelia-Maritime-Pass'
                    : 'Aurelia-Sanctuary-Pass';

                const blob = new Blob([JSON.stringify(walletPayload, null, 2)], {
                    type: 'application/vnd.apple.pkpass+json',
                });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${filenamePrefix}-${bookingReference}.pkpass.json`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);

                setActionNotice('Apple Wallet Pass Token downloaded.');
                setTimeout(function () {
                    setActionNotice(null);
                }, 4000);
            } catch (err) {
                console.error('Wallet generation error:', err);
                setActionNotice('Failed to generate Apple Wallet Pass.');
            }
        });
    }

    // 2. Client-side PDF Dossier Export Handler
    function handlePrintPdf() {
        setIsExportingPdf(true);
        setActionNotice('Preparing high-fidelity sanctuary dossier for export...');

        setTimeout(function () {
            window.print();
            setIsExportingPdf(false);
            setActionNotice(null);
        }, 300);
    }

    // 3. RFC-5545 iCalendar (.ics) Sync File Generator
    function handleDownloadIcs() {
        try {
            const startDate = new Date(departureIso);
            const durationHours = isDining ? 2.5 : maritimeMode ? 4 : 2;
            const endDate = new Date(startDate.getTime() + durationHours * 60 * 60 * 1000);

            function formatIcsDate(date: Date): string {
                return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
            }

            const prodId = isDining
                ? '-//Aurelia Hotels & Residences//Gastronomic Sanctuary//EN'
                : maritimeMode
                ? '-//Aurelia Hotels & Residences//Maritime Fleet//EN'
                : '-//Aurelia Hotels & Residences//Sanctuary Experiences//EN';

            const summaryLabel = isDining
                ? `${courseTitle} (Aurelia Dining)`
                : maritimeMode
                ? `${courseTitle} (Aurelia Maritime Fleet)`
                : `${courseTitle} (Aurelia Sanctuary)`;

            const reminderText = isDining
                ? '2h Reminder: Aurelia Dining Reservation'
                : maritimeMode
                ? '2h Reminder: Aurelia Private Charter Embarkation'
                : '2h Reminder: Aurelia Sanctuary Experience';

            const icsFilename = isDining
                ? `Aurelia-Dining-${bookingReference}.ics`
                : maritimeMode
                ? `Aurelia-Charter-${bookingReference}.ics`
                : `Aurelia-Experience-${bookingReference}.ics`;

            const icsContent = [
                'BEGIN:VCALENDAR',
                'VERSION:2.0',
                `PRODID:${prodId}`,
                'CALSCALE:GREGORIAN',
                'METHOD:PUBLISH',
                'BEGIN:VEVENT',
                `UID:reservation-${bookingReference}@aureliahotels.com`,
                `DTSTAMP:${formatIcsDate(new Date())}`,
                `DTSTART:${formatIcsDate(startDate)}`,
                `DTEND:${formatIcsDate(endDate)}`,
                `SUMMARY:${summaryLabel}`,
                `DESCRIPTION:Aurelia Sanctuary Reservation\\nPatron: ${patronName}\\nVenue/Unit: ${vesselName}\\nRef: ${bookingReference}\\nLocation: ${embarkationLocation}`,
                `LOCATION:${embarkationLocation}`,
                'STATUS:CONFIRMED',
                'SEQUENCE:0',
                'BEGIN:VALARM',
                'TRIGGER:-PT2H',
                `DESCRIPTION:${reminderText}`,
                'ACTION:DISPLAY',
                'END:VALARM',
                'END:VEVENT',
                'END:VCALENDAR',
            ].join('\r\n');

            const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = icsFilename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            setActionNotice('Reservation synced to .ICS Calendar.');
            setTimeout(function () {
                setActionNotice(null);
            }, 4000);
        } catch (err) {
            console.error('ICS generation error:', err);
            setActionNotice('Failed to generate calendar synchronization.');
        }
    }

    return (
        <div className="flex flex-col items-stretch sm:items-end gap-2.5">
            {/* Action Buttons Cluster */}
            <div className="flex flex-wrap justify-end gap-2">
                {/* 1. Add to Apple Wallet */}
                <button
                    type="button"
                    onClick={handleAddToAppleWallet}
                    disabled={isGeneratingWallet}
                    aria-label={
                        isDining
                            ? 'Add Table Reservation Pass to Apple Wallet'
                            : maritimeMode
                            ? 'Add Nautical Boarding Pass to Apple Wallet'
                            : 'Add Sanctuary Experience Pass to Apple Wallet'
                    }
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#191817] hover:bg-[#2d2b29] text-white text-[11px] font-sans font-medium tracking-wide border border-[#191817] shadow-sm transition-all duration-150 cursor-pointer disabled:opacity-50 shrink-0"
                >
                    <svg className="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 170 170">
                        <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.16-1.9-14.42-6.08-3.69-3.08-7.69-7.93-12-14.55-5.99-9.27-10.73-19.86-14.23-31.78-3.5-11.92-5.25-23.08-5.25-33.5 0-14.18 3.52-25.79 10.56-34.82 7.04-9.03 15.89-13.62 26.54-13.78 4.9.12 10.15 1.34 15.75 3.65 5.6 2.31 9.38 3.54 11.33 3.69 1.74-.15 5.72-1.44 11.95-3.86 6.22-2.42 11.45-3.55 15.67-3.39 12.08 1.05 21.6 5.56 28.56 13.54-10.78 6.53-16.05 15.43-15.81 26.71.24 9.14 3.79 16.73 10.66 22.77 6.87 6.04 14.88 9.5 24.03 10.37-2.12 6.53-4.58 13.06-7.39 19.59zM119.22 33.15c0-7.34 2.65-14.25 7.95-20.73 5.3-6.48 11.93-10.45 19.89-11.92.22 1.3.33 2.53.33 3.69 0 7.34-2.73 14.37-8.19 21.09-5.46 6.72-12.18 10.66-20.16 11.82-.11-1.3-.18-2.61-.18-3.95z" />
                    </svg>
                    <span>{isGeneratingWallet ? 'Generating Pass...' : 'Add to Apple Wallet'}</span>
                </button>

                {/* 2. PDF Dossier Export */}
                <button
                    type="button"
                    onClick={handlePrintPdf}
                    disabled={isExportingPdf}
                    aria-label="Download Official PDF Dossier"
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-[#f6f2ea] hover:bg-[#ede7dc] text-[#1f1e1d] text-[11px] font-sans font-medium tracking-wide border border-[#ded9ce] transition-colors duration-150 cursor-pointer disabled:opacity-50 shrink-0"
                >
                    <svg className="w-3.5 h-3.5 text-[#8e763b] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    <span>{isExportingPdf ? 'Preparing...' : 'PDF Dossier'}</span>
                </button>

                {/* 3. Sync .ICS Calendar */}
                <button
                    type="button"
                    onClick={handleDownloadIcs}
                    aria-label="Sync Reservation to Calendar via .ICS"
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-[#f6f2ea] hover:bg-[#ede7dc] text-[#1f1e1d] text-[11px] font-sans font-medium tracking-wide border border-[#ded9ce] transition-colors duration-150 cursor-pointer shrink-0"
                >
                    <svg className="w-3.5 h-3.5 text-[#8e763b] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span>Sync .ICS</span>
                </button>
            </div>

            {/* Micro Institutional Feedback Notice */}
            {actionNotice && (
                <div
                    role="status"
                    className="inline-flex items-center gap-1.5 text-[9.5px] font-mono text-[#8e763b] bg-[#fcf9f4] px-2.5 py-1 border border-[#ded9ce] animate-in fade-in slide-in-from-top-1"
                >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#8e763b]" />
                    <span>{actionNotice}</span>
                </div>
            )}
        </div>
    );
}

export default PassActionsAndWallet;