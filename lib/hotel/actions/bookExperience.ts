'use server';

import { cookies } from 'next/headers';
import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { Resend } from 'resend';
import { prisma } from '@/lib/config/prisma';
import { getAuthenticatedUser } from '@/lib/hotel/actions/auth';
import { CountryIso2, validatePhoneNumberStrict } from '@/lib/data/phoneValidator';
import { BookingType, CurrencyCode } from '@/app/generated/prisma/client';
import { buildAureliaOtpEmail } from '@/lib/utils/otpEmailTemplate';
import { fromZonedTime } from 'date-fns-tz';


const resend = new Resend(process.env.RESEND_API_KEY);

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
    targetBookingRef?: string;

    // Scheduling & Party
    selectedDate: string; // ISO format or YYYY-MM-DD
    departureSlotId: string; // e.g. "slot-morning" or "19:30"
    departureSlotDisplay: string; // e.g. "08:30 AM — Morning Slack Tide" or "07:30 PM Seating"
    departureTime: string; // 12:00, 17:30
    guestsCount: number;

    // Curated Nuances & Add-Ons
    selectedProvisions: SelectedProvisionInput[];
    gastronomicDirectives?: string;
    tableSeatingPreference?: string;

    // Lead Patron Telemetry
    leadPatronName: string;
    sanctuaryResidenceUnit?: string;
    directPhoneCountryCode: CountryIso2;
    directPhoneNumber: string;
    directPhoneIso: CountryIso2;
    nauticalPassEmail: string;
    currency?: CurrencyCode;
    termsAccepted: boolean;
}

export interface BookExperienceResult {
    success: boolean;
    requiresOtp?: boolean;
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

function parseName(fullName: string): { firstName: string; lastName: string, title: string } {
    const parts = fullName.trim().split(' ');
    if (parts.length === 1) {
        return { firstName: parts[0] || 'Patron', lastName: 'Esteemed' , title: ''};
    }
    const title = parts[0] || 'Mr.'
    const firstName = parts[1];
    const lastName = parts.slice(2).join(' ') || '';
    return { firstName, lastName, title };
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

function hashOtpToken(otp: string): string {
    return createHash('sha256').update(otp).digest('hex');
}

class SlotConflictError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'SlotConflictError';
    }
}

interface DailySlotConfig {
    id?: string;
    time?: string;
    maxCapacity?: number;
    capacity?: number;
}

function resolveSlotCapacity(
    dailySlots: unknown,
    departureSlotId: string,
    departureTime: string
): number {
    if (!Array.isArray(dailySlots) || dailySlots.length === 0) {
        return 1;
    }

    const matched = (dailySlots as DailySlotConfig[]).find(function (slot) {
        return slot.id === departureSlotId || slot.time === departureTime;
    });

    if (!matched) {
        return 1;
    }

    return Number(matched.maxCapacity ?? matched.capacity ?? 1);
}

async function assertSlotAvailable(
    tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
    params: {
        isDining: boolean;
        experienceId?: string | null;
        itemTitle: string;
        operatingDays: unknown;
        dailySlots: unknown;
        scheduledDate: Date;
        scheduledTime: Date;
        departureSlotId: string;
        departureTime: string;
    }
): Promise<void> {
    // 1. Enforce operatingDays (0 = Sunday ... 6 = Saturday)
    const dayOfWeek = params.scheduledDate.getUTCDay();
    if (
        Array.isArray(params.operatingDays) &&
        params.operatingDays.length > 0 &&
        !params.operatingDays.includes(dayOfWeek)
    ) {
        throw new SlotConflictError(
            `${params.itemTitle} is not operating on the selected day. Please choose an available date.`
        );
    }

    // 2. Enforce per-slot capacity against active (non-cancelled) bookings
    const slotCapacity = resolveSlotCapacity(
        params.dailySlots,
        params.departureSlotId,
        params.departureTime
    );

    const existingCount = await tx.bookingLineItem.count({
        where: {
            ...(params.isDining
                ? {
                      itemType: 'DINING_RESERVATION',
                      title: params.itemTitle,
                  }
                : {
                      experienceId: params.experienceId!,
                  }),
            scheduledDate: params.scheduledDate,
            scheduledTime: params.scheduledTime,
            booking: {
                status: {
                    notIn: ['CANCELLED', 'NO_SHOW'],
                },
            },
        },
    });

    if (existingCount >= slotCapacity) {
        throw new SlotConflictError(
            `The ${params.departureTime} slot for ${params.itemTitle} on this date is already fully reserved. Please select another time or date.`
        );
    }
}

// ============================================================================
// 3. CORE TRANSACTION EXECUTOR (Used Directly or After OTP Verification)
// ============================================================================

export async function executeExperienceBookingTransaction(
    payload: BookExperiencePayload
): Promise<BookExperienceResult> {
    const patronEmail = payload.nauticalPassEmail.trim().toLowerCase();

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

    // Resolve authenticated session directly on the server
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

    // Target Entity Resolution (Dining Venue vs. Experience)
    const isDining =
        payload.bookingType === 'DINING_RESERVATION' || Boolean(payload.diningVenueId);

    let experienceRecord: any = null;
    let diningRecord: any = null;
    let itemTitle = '';
    let itemDescription = '';
    let baseUnitPrice = 0;
    let sanctuaryId = payload.sanctuaryId;
    let sanctuaryCode = 'POS';
    let itemCurrency: CurrencyCode = payload.currency || 'EUR';
    let durationMinutes = 120;

    if (isDining) {
        diningRecord = await prisma.diningVenue.findFirst({
            where: {
                id: payload.diningVenueId,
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
            (diningRecord.currency as CurrencyCode) ||
            (diningRecord.sanctuary.currency as CurrencyCode) ||
            payload.currency ||
            'EUR';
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
        itemCurrency =
            (experienceRecord.currency as CurrencyCode) || payload.currency || 'EUR';
        itemTitle = experienceRecord.title;
        itemDescription = `${experienceRecord.tagline}. Directives: ${payload.gastronomicDirectives || 'Standard maritime service'}`;
        baseUnitPrice = Number(experienceRecord.pricePerPerson) || 0;
        durationMinutes = experienceRecord.durationMinutes || 120;
    }

    // Financial Computation & Sovereign Privileges
    const baseTariff = baseUnitPrice * Math.max(1, payload.guestsCount);
    const provisionsSubtotal = payload.selectedProvisions.reduce(function (sum, item) {
        return sum + (Number(item.price) || 0);
    }, 0);
    const grossSubtotal = baseTariff + provisionsSubtotal;

    const courtesyDiscountTotal = (grossSubtotal * discountPercent) / 100;
    const netTariffTotal = Math.max(0, grossSubtotal - courtesyDiscountTotal);

    const dateOnly = payload.selectedDate.slice(0, 10);
    const scheduledExecutionDate = new Date(`${dateOnly}T00:00:00.000Z`);
    const scheduledExecutionTime = fromZonedTime(
        `${dateOnly}T${payload.departureTime}:00`,
        'Europe/Zurich'
    );

    const itemType = isDining ? 'DINING_RESERVATION' : 'EXPERIENCE';
    const referencePrefix = isDining ? 'DIN' : 'EXP';

    // Stay Folio Inscription Mode vs. Standalone Reservation
    if (payload.settlementMode === 'INSCRIBE_ROOM_FOLIO') {
        const activeStay = await prisma.booking.findFirst({
            where: {
                ...(payload.targetBookingRef
                    ? { bookingReference: payload.targetBookingRef }
                    : {}),
                sanctuaryId: sanctuaryId!,
                bookingType: 'ACCOMMODATION',
                OR: [
                    ...(resolvedUserId ? [{ userId: resolvedUserId }] : []),
                    { guestEmail: patronEmail },
                ],
                status: { in: ['CONFIRMED', 'CHECKED_IN', 'GUARANTEED'] },
            },
            orderBy: { checkInDate: 'asc' },
            include: {
                folio: true,
                sanctuary: true,
                accommodationCategory: true,
            },
        });

        if (!activeStay) {
            return {
                success: false,
                message:
                    'No eligible suite folio could be detected at this sanctuary. Please select Standalone Card Guarantee.',
                errorField: 'settlementMode',
            };
        }

        const vatRatePercent = activeStay.accommodationCategory?.vatRate ?? 10;
        const cleaningFee = activeStay.accommodationCategory?.cleaningFee ?? 0;

        const newExperiencesTotal = activeStay.experiencesTotal + grossSubtotal;
        const newCourtesyDiscountAmount =
            ((activeStay.roomNightlyTotal + newExperiencesTotal) * discountPercent) /
            100;

        const newTaxesAndServiceTotal =
            (activeStay.roomNightlyTotal +
                newExperiencesTotal +
                cleaningFee -
                newCourtesyDiscountAmount) *
            (vatRatePercent / 100);

        const newGrandTotal =
            activeStay.roomNightlyTotal +
            newExperiencesTotal +
            cleaningFee -
            newCourtesyDiscountAmount +
            newTaxesAndServiceTotal +
            activeStay.cityTaxTotal;

        const newBalanceDue = Math.max(0, newGrandTotal - activeStay.depositPaid);

        const availabilityParams = {
            isDining,
            experienceId: experienceRecord?.id ?? null,
            itemTitle,
            operatingDays: isDining ? diningRecord?.operatingDays : experienceRecord?.operatingDays,
            dailySlots: isDining ? diningRecord?.dailySlots : experienceRecord?.dailySlots,
            scheduledDate: scheduledExecutionDate,
            scheduledTime: scheduledExecutionTime,
            departureSlotId: payload.departureSlotId,
            departureTime: payload.departureTime,
        };

        try{
            await prisma.$transaction(async function (tx) {
                await assertSlotAvailable(tx, availabilityParams);

                const createdLineItem = await tx.bookingLineItem.create({
                    data: {
                        bookingId: activeStay.id,
                        experienceId: experienceRecord ? experienceRecord.id : null,
                        diningVenueId: isDining && diningRecord ? diningRecord.id : null,
                        itemType,
                        title: itemTitle,
                        description: `Scheduled: ${payload.departureSlotDisplay}. Lead: ${payload.leadPatronName}. Party: ${payload.guestsCount}. ${itemDescription}`,
                        quantity: payload.guestsCount,
                        unitPrice: baseUnitPrice,
                        totalPrice: baseTariff,
                        currency: itemCurrency,
                        scheduledDate: scheduledExecutionDate,
                        scheduledTime: scheduledExecutionTime,
                        durationMinutes,
                    },
                });

                for (const prov of payload.selectedProvisions) {
                    await tx.bookingLineItem.create({
                        data: {
                            bookingId: activeStay.id,
                            experienceId: experienceRecord ? experienceRecord.id : null,
                            diningVenueId: isDining && diningRecord ? diningRecord.id : null,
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
                        experiencesTotal: newExperiencesTotal,
                        sovereignDiscountTotal: newCourtesyDiscountAmount,
                        taxesAndServiceTotal: newTaxesAndServiceTotal,
                        grandTotal: newGrandTotal,
                        balanceDueAtCheckIn: newBalanceDue,
                    },
                });

                if (activeStay.folio) {
                    const existingPayments = Array.isArray(activeStay.folio.payments)
                        ? (activeStay.folio.payments as Array<Record<string, unknown>>)
                        : [];

                    const syncedPayments = existingPayments.map(function (entry) {
                        if (
                            entry.status === 'AUTHORIZED' &&
                            activeStay.folio?.status !== 'SETTLED'
                        ) {
                            return {
                                ...entry,
                                amount: newGrandTotal,
                            };
                        }
                        return entry;
                    });

                    const updatedPayments = [
                        ...syncedPayments,
                        {
                            lineItemId: createdLineItem.id,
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
                            payments: updatedPayments as unknown as object[],
                            updatedAt: new Date(),
                        },
                    });
                }
            });
        } catch (err) {
            if (err instanceof SlotConflictError) {
                return {
                    success: false,
                    message: err.message,
                    errorField: 'departureSlotId',
                };
            }
            throw err;
        }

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
    }

    // Standalone Guaranteed Experience or Dining Booking Transaction
    const bookingRef = generateNauticalReference(sanctuaryCode, referencePrefix);
    const { title, firstName, lastName } = parseName(payload.leadPatronName);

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

    const availabilityParams = {
        isDining,
        experienceId: experienceRecord?.id ?? null,
        itemTitle,
        operatingDays: isDining ? diningRecord?.operatingDays : experienceRecord?.operatingDays,
        dailySlots: isDining ? diningRecord?.dailySlots : experienceRecord?.dailySlots,
        scheduledDate: scheduledExecutionDate,
        scheduledTime: scheduledExecutionTime,
        departureSlotId: payload.departureSlotId,
        departureTime: payload.departureTime,
    };

    let standaloneBooking;
    try {
        standaloneBooking = await prisma.$transaction(async function (tx) {
            await assertSlotAvailable(tx, availabilityParams);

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
                    experiencesTotal: grossSubtotal,
                    taxesAndServiceTotal: 0.0,
                    cityTaxTotal: 0.0,
                    grandTotal: grossSubtotal,
                    depositPaid: grossSubtotal,
                    balanceDueAtCheckIn: 0.0,
                    guestTitle: title,
                    guestFirstName: firstName,
                    guestLastName: lastName,
                    guestEmail: patronEmail,
                    guestPhone: phoneValidation.e164Formatted || payload.directPhoneNumber,
                    guestCountryIso: payload.directPhoneIso || 'IT',
                    dietaryAndCellarNuances:
                        payload.gastronomicDirectives || payload.tableSeatingPreference || null,
                    sovereignDiscountTotal: 0,
                    qrCodeData: `AURELIA://${referencePrefix}/${bookingRef}/${firstName}-${lastName}`.toUpperCase(),
                },
            });
        
            await tx.bookingLineItem.create({
                data: {
                    bookingId: newBooking.id,
                    experienceId: experienceRecord ? experienceRecord.id : null,
                    diningVenueId: isDining && diningRecord ? diningRecord.id : null,
                    itemType,
                    title: itemTitle,
                    description: `Scheduled slot: ${payload.departureSlotDisplay}. Lead: ${payload.leadPatronName}. Party: ${payload.guestsCount}. ${itemDescription}`,
                    quantity: payload.guestsCount,
                    unitPrice: baseUnitPrice,
                    totalPrice: netTariffTotal,
                    currency: itemCurrency,
                    scheduledDate: checkDate,
                    scheduledTime: scheduledExecutionTime,
                    durationMinutes,
                },
            });

            for (const prov of payload.selectedProvisions) {
                await tx.bookingLineItem.create({
                    data: {
                        bookingId: newBooking.id,
                        experienceId: experienceRecord ? experienceRecord.id : null,
                        diningVenueId: isDining && diningRecord ? diningRecord.id : null,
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
    } catch (err) {
        if (err instanceof SlotConflictError) {
            return {
                success: false,
                message: err.message,
                errorField: 'departureSlotId',
            };
        }
        throw err;
    }

    revalidatePath('/profile');
    revalidatePath('/experiences');

    return {
        success: true,
        bookingReference: standaloneBooking.bookingReference,
        message: `Reservation ratified. Booking #${standaloneBooking.bookingReference}.`,
        redirectUrl: `/experiences/confirmation?bookingRef=${encodeURIComponent(standaloneBooking.bookingReference)}&type=standalone`,
    };
}

// ============================================================================
// 4. MASTER SERVER ACTION (Matches /checkout Flow)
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

        // 4. Check Authentication Status
        const authenticatedUser = await getAuthenticatedUser();

        if (authenticatedUser) {
            return await executeExperienceBookingTransaction(payload);
        }

        // 5. Unauthenticated Flow: Generate OTP Challenge & Redirect to /login/verify
        const otpCode = String(randomInt(100000, 999999));
        const tokenHash = hashOtpToken(otpCode);
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5-minute window

        const challenge = await prisma.otpChallenge.create({
            data: {
                identifier: patronEmail,
                userId: 'PENDING_EXPERIENCE_CHECKOUT',
                tokenHash,
                expiresAt,
                role: 'GUEST',
                metadata: {
                    flow: 'EXPERIENCE_CHECKOUT',
                    payload: JSON.parse(JSON.stringify(payload)),
                },
            },
        });

        const cookieStore = await cookies();
        cookieStore.set('aurelia-pending-otp', challenge.id, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            expires: expiresAt,
            path: '/',
        });

        const {error} = await resend.emails.send({
            from: process.env.EMAIL_FROM || 'concierge@aureliahotels.com',
            to: patronEmail,
            subject: 'Aurelia Hotels & Residences — Your Expedition Verification Cipher',
            ...buildAureliaOtpEmail({
                heading: 'Verify Your Expedition Inscription',
                greeting: `Dear ${payload.leadPatronName || 'Esteemed Patron'},`,
                intro: 'Please enter the following 6-digit verification cipher to ratify your sanctuary experience reservation.',
                cipherLabel: 'EXPEDITION VERIFICATION CIPHER',
                otpCode,
                expiryMinutes: 5,
                signOffTeam: 'Aurelia Concierge Desk',
            })           
        });

        return {
            success: true,
            requiresOtp: true,
            message: 'Verification cipher dispatched to your email.',
            redirectUrl: '/verify?mode=experience_checkout',
        };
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

export async function verifyExperienceCheckoutOtpAction(
    otpCode: string
): Promise<BookExperienceResult> {
    try {
        const cleanOtp = otpCode.trim();
        if (!/^\d{6}$/.test(cleanOtp)) {
            return {
                success: false,
                message: 'Please enter a valid 6-digit verification cipher.',
            };
        }

        const cookieStore = await cookies();
        const challengeId = cookieStore.get('aurelia-pending-otp')?.value;

        if (!challengeId) {
            return {
                success: false,
                message: 'Verification session not found or expired. Please submit your reservation again.',
            };
        }

        const challenge = await prisma.otpChallenge.findUnique({
            where: { id: challengeId },
        });

        if (!challenge) {
            return {
                success: false,
                message: 'Verification challenge not found. Please request a new cipher.',
            };
        }

        if (challenge.expiresAt < new Date()) {
            await prisma.otpChallenge.delete({ where: { id: challenge.id } });
            cookieStore.delete('aurelia-pending-otp');
            return {
                success: false,
                message: 'Your verification cipher has expired. Please request a new one.',
            };
        }

        if (challenge.attempts >= 5) {
            await prisma.otpChallenge.delete({ where: { id: challenge.id } });
            cookieStore.delete('aurelia-pending-otp');
            return {
                success: false,
                message: 'Maximum verification attempts exceeded. Please restart your reservation.',
            };
        }

        const providedHash = Buffer.from(hashOtpToken(cleanOtp), 'hex');
        const storedHash = Buffer.from(challenge.tokenHash, 'hex');

        const isMatch =
            providedHash.length === storedHash.length &&
            timingSafeEqual(providedHash, storedHash);

        if (!isMatch) {
            await prisma.otpChallenge.update({
                where: { id: challenge.id },
                data: { attempts: { increment: 1 } },
            });
            return {
                success: false,
                message: 'Invalid verification cipher. Please check your email and try again.',
            };
        }

        const metadata = challenge.metadata as {
            flow?: string;
            payload?: BookExperiencePayload;
        } | null;

        if (!metadata || metadata.flow !== 'EXPERIENCE_CHECKOUT' || !metadata.payload) {
            return {
                success: false,
                message: 'Invalid verification context. Please restart your reservation.',
            };
        }

        // Clean up challenge & cookie before executing transaction
        await prisma.otpChallenge.delete({ where: { id: challenge.id } });
        cookieStore.delete('aurelia-pending-otp');

        return await executeExperienceBookingTransaction(metadata.payload);
    } catch (error: any) {
        console.error('Failed to verify experience checkout OTP:', error);
        return {
            success: false,
            message:
                error?.message ||
                'Unable to verify cipher and complete reservation. Please try again.',
        };
    }
}


export default bookExperienceAction;