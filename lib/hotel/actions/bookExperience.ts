'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/config/prisma';
import { getAuthenticatedUser } from '@/lib/hotel/actions/auth';
import { CountryIso2, validatePhoneNumberStrict } from '@/lib/data/phoneValidator';
import { BookingType, CurrencyCode } from '@/app/generated/prisma/client';

// ============================================================================
// 1. TYPE CONTRACTS & DTOs
// ============================================================================

export interface SelectedProvisionInput {
    id: string;
    title: string;
    price: number;
}

export interface BookExperiencePayload {
    // Mode Resolution: Supports both Experience and Dining Venue
    bookingType?: BookingType;
    experienceId?: string;
    experienceSlug?: string;
    diningVenueId?: string;
    sanctuarySlug: string;
    sanctuaryId?: string;

    // Settlement Modality
    settlementMode: 'INSCRIBE_ROOM_FOLIO' | 'STANDALONE_CARD';

    // Scheduling & Party
    selectedDate: string; // ISO format or YYYY-MM-DD
    departureSlotId: string; // e.g. "slot-morning" or "19:30"
    departureSlotDisplay: string; // e.g. "08:30 AM — Morning Slack Tide" or "07:30 PM Seating"
    guestsCount: number;

    // Curated Nuances & Add-Ons
    selectedProvisions: SelectedProvisionInput[];
    gastronomicDirectives?: string; // Dietary preferences, cellar nuances, allergies
    tableSeatingPreference?: string; // e.g. "Cliffside Edge Terrace", "Wine Vault Alcove", "Private Loggia"

    // Lead Patron Telemetry
    leadPatronName: string;
    sanctuaryResidenceUnit?: string; // e.g. "402"
    directPhoneCountryCode: CountryIso2; // e.g. "IT", "GB", "US"
    directPhoneNumber: string;
    directPhoneIso: CountryIso2; // e.g. "IT", "GB", "US"
    nauticalPassEmail: string;
    currency?: CurrencyCode ; // e.g. "EUR"
    termsAccepted: boolean;
}

export interface BookExperienceResult {
    success: boolean;
    bookingReference?: string;
    folioCode?: string;
    redirectUrl?: string;
    message?: string;
    errorField?: string;
}

// ============================================================================
// 2. HELPER UTILITIES
// ============================================================================

function generateNauticalReference(sanctuaryCode: string = 'POS', prefix: string = 'EXP'): string {
    const randomHex = Math.floor(1000 + Math.random() * 9000);
    const year = new Date().getFullYear();
    return `AUR-${prefix}-${sanctuaryCode.toUpperCase()}-${year}-${randomHex}`;
}

function parseName(fullName: string): { firstName: string; lastName: string } {
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 1) {
        return { firstName: parts[0] || 'Patron', lastName: 'Esteemed' };
    }
    const firstName = parts[0] || 'Patron';
    const lastName = parts.slice(1).join(' ') || 'Esteemed';
    return { firstName, lastName };
}

function calculateTierDiscountPercent(tier?: string | null): number {
    if (!tier) return 0;
    switch (tier) {
        case 'IMPERIAL_HONORARY':
            return 20;
        case 'SOVEREIGN_KEY':
            return 15;
        case 'EXPLORER':
            return 10;
        default:
            return 0;
    }
}

// ============================================================================
// 3. MASTER SERVER ACTION
// ============================================================================

export async function bookExperienceAction(
    payload: BookExperiencePayload
): Promise<BookExperienceResult> {
    try {
        // 1. Mandatory terms verification
        if (!payload.termsAccepted) {
            return {
                success: false,
                message: 'Authorization for Aurelia Maritime & Sanctuary clearances must be confirmed.',
                errorField: 'termsAccepted',
            };
        }

        // 2. Telephony validation
        const phoneValidation = validatePhoneNumberStrict(
            payload.directPhoneNumber,
            payload.directPhoneIso
        );
        if (!phoneValidation.isValid) {
            return {
                success: false,
                message:
                    phoneValidation.errorMessage ||
                    'Please provide a valid direct contact telephone number.',
                errorField: 'directPhoneNumber',
            };
        }

        // 3. Email verification
        const patronEmail = payload.nauticalPassEmail?.trim().toLowerCase();
        if (!patronEmail) {
            return {
                success: false,
                message: 'A valid email is required to dispatch the Digital Pass and attestation docket.',
                errorField: 'nauticalPassEmail',
            };
        }

        // 4. Smart Identity & Sovereign Tier Resolution
        let user = await getAuthenticatedUser();

        if (!user && patronEmail) {
            user = await prisma.user.findUnique({
                where: { email: patronEmail },
                include: {
                    profile: true,
                    primaryMajordomo: true,
                    bookings: {
                        where: {
                            status: {
                                in: ['CONFIRMED', 'CHECKED_IN', 'GUARANTEED'],
                            },
                        },
                        include: {
                            sanctuary: true,
                            accommodationCategory: true,
                            roomUnit: true,
                            assignedMajordomo: true,
                            folio: true,
                        },
                        orderBy: {
                            checkInDate: 'asc',
                        },
                    },
                },
            });
        }

        const discountPercent = calculateTierDiscountPercent(user?.sovereignTier);
        const resolvedUserId = user ? user.id : null;

        // 5. Target Entity Resolution (Dining Venue vs. Experience)
        const isDining =
            payload.bookingType === 'DINING_RESERVATION' || Boolean(payload.diningVenueId);

        let experienceRecord: any = null;
        let diningRecord: any = null;
        let itemTitle = '';
        let itemDescription = '';
        let baseUnitPrice = 0;
        let sanctuaryId = payload.sanctuaryId;
        let sanctuaryCode = 'POS';
        let itemCurrency = payload.currency || 'EUR';
        let durationMinutes = 120;

        if (isDining) {
            diningRecord = await prisma.diningVenue.findFirst({
                where: {
                    OR: [
                        { id: payload.diningVenueId },
                        { slug: payload.diningVenueId },
                        { sanctuary: { slug: payload.sanctuarySlug } },
                    ],
                },
                include: {
                    sanctuary: true,
                },
            });

            if (!diningRecord) {
                return {
                    success: false,
                    message: 'Requested dining venue could not be located in the sanctuary registry.',
                };
            }

            const maxCovers = diningRecord.maxPartySize ?? 6;
            if (payload.guestsCount < 1 || payload.guestsCount > maxCovers) {
                return {
                    success: false,
                    message: `Table reservations at ${diningRecord.name} are limited to ${maxCovers} covers. For larger private salon gatherings, please contact the Maître D’.`,
                    errorField: 'guestsCount',
                };
            }

            sanctuaryId = diningRecord.sanctuaryId;
            sanctuaryCode = diningRecord.sanctuary.code || 'POS';
            itemCurrency =
                diningRecord.currency || diningRecord.sanctuary.currency || payload.currency || 'EUR';
            itemTitle = diningRecord.name;
            itemDescription = `Table Reservation: ${diningRecord.cuisineType} (${diningRecord.dressCode}). Seating: ${payload.tableSeatingPreference || 'Sanctuary Preferred'}. Nuances: ${payload.gastronomicDirectives || 'None specified'}`;
            baseUnitPrice = Number(diningRecord.tastingMenuPrice) || 0;
            durationMinutes = 90;
        } else {
            experienceRecord = await prisma.experience.findFirst({
                where: {
                    OR: [
                        { id: payload.experienceId },
                        { slug: payload.experienceSlug },
                    ],
                },
                include: {
                    sanctuary: true,
                },
            });

            if (!experienceRecord) {
                return {
                    success: false,
                    message: 'Requested encounter or charter could not be located in the sanctuary registry.',
                };
            }

            const maxParticipants = experienceRecord.maxParticipants ?? 6;
            if (payload.guestsCount < 1 || payload.guestsCount > maxParticipants) {
                return {
                    success: false,
                    message: `Party size for ${experienceRecord.title} is capped at ${maxParticipants} guests.`,
                    errorField: 'guestsCount',
                };
            }

            sanctuaryId = experienceRecord.sanctuaryId;
            sanctuaryCode = experienceRecord.sanctuary?.code || 'POS';
            itemCurrency = experienceRecord.currency || payload.currency || 'EUR';
            itemTitle = experienceRecord.title;
            itemDescription = `${experienceRecord.tagline}. Directives: ${payload.gastronomicDirectives || 'Standard maritime service'}`;
            baseUnitPrice = Number(experienceRecord.pricePerPerson) || 0;
            durationMinutes = experienceRecord.durationMinutes || 120;
        }

        // 6. Financial Computation & Sovereign Privileges
        const baseTariff = baseUnitPrice * Math.max(1, payload.guestsCount);
        const provisionsSubtotal = payload.selectedProvisions.reduce(function (sum, item) {
            return sum + (Number(item.price) || 0);
        }, 0);
        const grossSubtotal = baseTariff + provisionsSubtotal;

        const courtesyDiscountTotal = (grossSubtotal * discountPercent) / 100;
        const netTariffTotal = Math.max(0, grossSubtotal - courtesyDiscountTotal);

        const scheduledExecutionDate = new Date(payload.selectedDate);
        const itemType = isDining ? 'DINING_RESERVATION' : 'EXPERIENCE';
        const referencePrefix = isDining ? 'DIN' : 'EXP';

        // 7. Stay Folio Inscription Mode vs. Standalone Reservation
        if (payload.settlementMode === 'INSCRIBE_ROOM_FOLIO') {
            const activeStay = await prisma.booking.findFirst({
                where: {
                    OR: [
                        { userId: resolvedUserId },
                        { guestEmail: patronEmail },
                    ],
                    status: { in: ['CONFIRMED', 'CHECKED_IN'] },
                },
                orderBy: { checkInDate: 'desc' },
                include: {
                    folio: true,
                    sanctuary: true,
                },
            });

            if (!activeStay) {
                return {
                    success: false,
                    message: 'No active suite folio could be detected. Please select Standalone Card Guarantee.',
                    errorField: 'settlementMode',
                };
            }

            await prisma.$transaction(async function (tx) {
                await tx.bookingLineItem.create({
                    data: {
                        bookingId: activeStay.id,
                        bookingType: activeStay.bookingType,
                        experienceId: experienceRecord ? experienceRecord.id : null,
                        itemType,
                        title: itemTitle,
                        description: `Scheduled: ${payload.departureSlotDisplay}. Lead: ${payload.leadPatronName}. Party: ${payload.guestsCount}. ${itemDescription}`,
                        quantity: payload.guestsCount,
                        unitPrice: baseUnitPrice,
                        totalPrice: netTariffTotal,
                        currency: itemCurrency,
                        scheduledDate: scheduledExecutionDate,
                        scheduledTime: scheduledExecutionDate,
                        durationMinutes,
                    },
                });

                for (const prov of payload.selectedProvisions) {
                    await tx.bookingLineItem.create({
                        data: {
                            bookingId: activeStay.id,
                            experienceId: experienceRecord ? experienceRecord.id : null,
                            itemType: 'PROVISION_ADDON',
                            title: prov.title,
                            description: `Curated provision for ${itemTitle}`,
                            quantity: 1,
                            unitPrice: Number(prov.price),
                            totalPrice: Number(prov.price),
                            currency: itemCurrency,
                            scheduledDate: scheduledExecutionDate,
                        },
                    });
                }

                await tx.booking.update({
                    where: { id: activeStay.id },
                    data: {
                        experiencesTotal: { increment: netTariffTotal },
                        grandTotal: { increment: netTariffTotal },
                        balanceDueAtCheckIn: { increment: netTariffTotal },
                    },
                });

                if (activeStay.folio) {
                    const existingPayments = Array.isArray(activeStay.folio.payments)
                        ? (activeStay.folio.payments as any[])
                        : [];

                    const updatedPayments = [
                        ...existingPayments,
                        {
                            type: isDining ? 'DINING_FOLIO_INSCRIPTION' : 'ROOM_FOLIO_INSCRIPTION',
                            reference: `${referencePrefix}-${Date.now()}`,
                            amount: netTariffTotal,
                            currency: itemCurrency,
                            description: `Inscribed: ${itemTitle}`,
                            timestamp: new Date().toISOString(),
                            status: 'INSCRIBED_PENDING_SETTLEMENT',
                        },
                    ];

                    await tx.paymentFolio.update({
                        where: { id: activeStay.folio.id },
                        data: {
                            payments: updatedPayments,
                            updatedAt: new Date(),
                        },
                    });
                }
            });

            revalidatePath('/profile');
            revalidatePath('/experiences');
            revalidatePath(`/experiences/confirmation?bookingRef=${activeStay.bookingReference}`);

            return {
                success: true,
                bookingReference: activeStay.bookingReference,
                folioCode: activeStay.bookingReference,
                message: `${itemTitle} successfully inscribed to Stay Folio #${activeStay.bookingReference}.`,
                redirectUrl: `/experiences/confirmation?bookingRef=${encodeURIComponent(activeStay.bookingReference)}&type=folio_inscription`,
            };
        } else {
            // 8. Standalone Guaranteed Experience or Dining Booking Transaction
            const bookingRef = generateNauticalReference(sanctuaryCode, referencePrefix);
            const { firstName, lastName } = parseName(payload.leadPatronName);

            let defaultAccommodation = await prisma.accommodationCategory.findFirst({
                where: { sanctuaryId },
            });

            if (!defaultAccommodation) {
                defaultAccommodation = await prisma.accommodationCategory.findFirst();
            }

            if (!defaultAccommodation) {
                return {
                    success: false,
                    message: 'Sanctuary accommodation registry could not be queried for standalone booking.',
                };
            }

            const standaloneBooking = await prisma.$transaction(async function (tx) {
                const checkDate = scheduledExecutionDate;

                const newBooking = await tx.booking.create({
                    data: {
                        bookingReference: bookingRef,
                        bookingType: itemType as BookingType,
                        userId: resolvedUserId,
                        sanctuaryId: sanctuaryId!,
                        accommodationId: defaultAccommodation.id,
                        checkInDate: checkDate,
                        checkOutDate: checkDate,
                        numberOfNights: 0,
                        adultsCount: payload.guestsCount,
                        childrenCount: 0,
                        status: 'CONFIRMED',
                        currency: itemCurrency,
                        roomNightlyTotal: 0.0,
                        experiencesTotal: netTariffTotal,
                        taxesAndServiceTotal: 0.0,
                        cityTaxTotal: 0.0,
                        grandTotal: netTariffTotal,
                        depositPaid: netTariffTotal,
                        balanceDueAtCheckIn: 0.0,
                        guestTitle: 'Patron',
                        guestFirstName: firstName,
                        guestLastName: lastName,
                        guestEmail: patronEmail,
                        guestPhone: phoneValidation.e164Formatted || payload.directPhoneNumber,
                        guestCountryIso: payload.directPhoneIso || 'IT',
                        dietaryAndCellarNuances:
                            payload.gastronomicDirectives || payload.tableSeatingPreference || null,
                        sovereignDiscountTotal: courtesyDiscountTotal,
                        qrCodeData: `AURELIA://${referencePrefix}/${bookingRef}/${firstName}-${lastName}`.toUpperCase(),
                    },
                });

                await tx.bookingLineItem.create({
                    data: {
                        bookingId: newBooking.id,
                        experienceId: experienceRecord ? experienceRecord.id : null,
                        itemType,
                        title: itemTitle,
                        description: `Scheduled slot: ${payload.departureSlotDisplay}. Lead: ${payload.leadPatronName}. Party: ${payload.guestsCount}. ${itemDescription}`,
                        quantity: payload.guestsCount,
                        unitPrice: baseUnitPrice,
                        totalPrice: netTariffTotal,
                        currency: itemCurrency,
                        scheduledDate: checkDate,
                        scheduledTime: checkDate,
                        durationMinutes,
                    },
                });

                for (const prov of payload.selectedProvisions) {
                    await tx.bookingLineItem.create({
                        data: {
                            bookingId: newBooking.id,
                            experienceId: experienceRecord ? experienceRecord.id : null,
                            itemType: 'PROVISION_ADDON',
                            title: prov.title,
                            description: `Curated provision for ${itemTitle}`,
                            quantity: 1,
                            unitPrice: Number(prov.price),
                            totalPrice: Number(prov.price),
                            currency: itemCurrency,
                            scheduledDate: checkDate,
                        },
                    });
                }

                await tx.paymentFolio.create({
                    data: {
                        bookingId: newBooking.id,
                        status: 'SETTLED',
                        currency: itemCurrency,
                        paymentMethodType: 'CARD_GUARANTEE',
                        cardBrand: 'VISA_DIPLOMATIC',
                        cardLast4: '8829',
                        gatewayReferenceId: `GTW-${bookingRef}`,
                        payments: [
                            {
                                type: 'STANDALONE_GUARANTEE_SETTLED',
                                reference: `SETTLE-${bookingRef}`,
                                amount: netTariffTotal,
                                currency: itemCurrency,
                                timestamp: new Date().toISOString(),
                                cardLast4: '8829',
                                status: 'SETTLED',
                            },
                        ],
                    },
                });

                return newBooking;
            });

            revalidatePath('/profile');
            revalidatePath('/experiences');

            return {
                success: true,
                bookingReference: standaloneBooking.bookingReference,
                message: `Reservation ratified. Booking #${standaloneBooking.bookingReference}.`,
                redirectUrl: `/experiences/confirmation?ref=${encodeURIComponent(standaloneBooking.bookingReference)}&type=standalone`,
            };
        }
    } catch (error: any) {
        console.error('Failed to ratify experience checkout:', error);
        return {
            success: false,
            message:
                error?.message ||
                'An institutional error occurred during ledger ratifying. Concierge Desk alerted.',
        };
    }
}

export default bookExperienceAction;
