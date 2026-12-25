'use server';

import { cookies } from 'next/headers';
import { createHash, randomInt } from 'node:crypto';
import { Resend } from 'resend';
import { prisma } from '@/lib/config/prisma';
import { getAuthenticatedUser, createUserSession } from '@/lib/hotel/actions/auth';
import { CurrencyCode } from '@/lib/data/currencyCatalog';
import {
    BookingStatus,
    CountryIso2,
    HousekeepingStatus,
    LineItemType,
    PaymentFolioStatus,
    PillowType,
    AromaBlend,
    MattressType,
    TurndownTea,
    SoakingSalts,
    SovereignTier,
    UserRole,
    PaymentMethod,
} from '@/app/generated/prisma/enums';
import type {
    ConfirmReservationActionInput,
    ConfirmReservationActionResult,
} from '@/components/hotel/checkout/CheckoutCoordinator';
import { buildAureliaOtpEmail } from '@/lib/utils/otpEmailTemplate';

const resend = new Resend(process.env.RESEND_API_KEY);
const PENDING_OTP_COOKIE = 'aurelia-pending-otp';

// ============================================================================
// 1. CRYPTOGRAPHIC & IDENTIFIER HELPERS
// ============================================================================

function generateFolioReference(): string {
    const year = new Date().getFullYear();
    const randomSeq = Math.floor(1000 + Math.random() * 9000);
    return `AUR-${year}-${randomSeq}`;
}

async function generateUniqueSovereignKey(): Promise<string> {
    let key = '';
    let isUnique = false;
    let attempts = 0;

    while (!isUnique && attempts < 10) {
        attempts++;
        const randomSeq = Math.floor(1000 + Math.random() * 9000);
        key = `AUR-${randomSeq}-EXP`;

        const existing = await prisma.user.findUnique({
            where: { sovereignKeyNumber: key },
            select: { id: true },
        });

        if (!existing) {
            isUnique = true;
        }
    }

    return key;
}

function generateVerbalConciergePin(): string {
    return Math.floor(1000 + Math.random() * 9000).toString();
}

function parseDateUtc(dateStr: string): Date {
    const [year, month, day] = dateStr.split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, day, 15, 0, 0));
}

function sanitizeDigits(raw: string): string {
    return raw ? raw.replace(/\D/g, '') : '';
}

function hashOtpToken(otp: string): string {
    return createHash('sha256').update(otp).digest('hex');
}

function resolveSovereignDiscountPercent(tier?: SovereignTier | null): number {
    if (!tier) return 0;

    switch (tier) {
        case SovereignTier.IMPERIAL_HONORARY:
            return 20;
        case SovereignTier.SOVEREIGN_KEY:
            return 15;
        case SovereignTier.EXPLORER:
        default:
            return 10;
    }
}

// ============================================================================
// 2. SHARED BOOKING CREATION HELPER (USED BY BOTH FLOWS)
// ============================================================================

async function executeBookingTransaction(
    payload: ConfirmReservationActionInput,
    resolvedUserId: string,
    userPrimaryMajordomoId: string | null,
    userSovereignTier: SovereignTier | null
): Promise<ConfirmReservationActionResult> {
    const { patron, sensory, payment } = payload;
    const normalizedEmail = patron.email.trim().toLowerCase();
    const countryIso: CountryIso2 = (patron.phoneCountryIso as CountryIso2) || CountryIso2.CH;
    const residenceIso: CountryIso2 =
        (patron.countryOfResidence as CountryIso2) || countryIso;

    const checkInDate = parseDateUtc(payload.checkInDate);
    const checkOutDate = parseDateUtc(payload.checkOutDate);
    const nightsCount = Math.max(
        1,
        Math.round((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24))
    );
    const adultsCount = Math.max(1, payload.guestsCount || 2);
    const childrenCount = 0;
    const totalGuests = adultsCount;

    const sanctuary = await prisma.sanctuary.findUnique({
        where: { id: payload.sanctuaryId },
        include: {
            accommodations: true,
            experiences: true,
            staff: {
                where: {
                    isActive: true,
                    role: 'MAJORDOMO',
                },
                orderBy: { createdAt: 'asc' },
            },
        },
    });

    if (!sanctuary) {
        return {
            success: false,
            message: 'The selected sanctuary could not be located in the registry.',
        };
    }

    const accommodation = sanctuary.accommodations.find(function (acc) {
        return acc.id === payload.accommodationCategoryId;
    });

    if (!accommodation) {
        return {
            success: false,
            message: `The selected residence does not exist at ${sanctuary.name}.`,
        };
    }

    const selectedAddOnIds = sensory.selectedAddOnIds || [];
    const matchedExperiences = sanctuary.experiences.filter(function (exp) {
        return selectedAddOnIds.includes(exp.id);
    });

    const currencyCode = (
        accommodation.currency ||
        sanctuary.currency ||
        'EUR'
    ).toUpperCase() as CurrencyCode;

    const nightlyRate = accommodation.basePriceNightly;
    const roomNightlyTotal = nightlyRate * nightsCount;

    const experiencesTotal = matchedExperiences.reduce(function (sum, exp) {
        return sum + (exp.pricePerPerson || 0) * totalGuests;
    }, 0);

    const discountPercent = resolveSovereignDiscountPercent(userSovereignTier);
    const sovereignDiscountTotal = Number(
        (((roomNightlyTotal + experiencesTotal) * discountPercent) / 100).toFixed(2)
    );

    const cleaningFeeAmount =
        accommodation.cleaningFee && accommodation.cleaningFee > 0
            ? Number(accommodation.cleaningFee.toFixed(2))
            : 0;

    const taxableSubtotal =
        Math.max(0, roomNightlyTotal + experiencesTotal - sovereignDiscountTotal) +
        cleaningFeeAmount;

    const vatRate = accommodation.vatRate ?? 10.0;
    const taxesAndServiceTotal = Number(((taxableSubtotal * vatRate) / 100).toFixed(2));
    const cityTaxPerGuest = accommodation.cityTaxPerGuest ?? 5.0;
    const cityTaxTotal = Number((cityTaxPerGuest * totalGuests * nightsCount).toFixed(2));
    const grandTotal = Number(
        (taxableSubtotal + taxesAndServiceTotal + cityTaxTotal).toFixed(2)
    );

    const isEligibleForPersonalMajordomo =
        userSovereignTier === SovereignTier.SOVEREIGN_KEY ||
        userSovereignTier === SovereignTier.IMPERIAL_HONORARY;

    const assignedMajordomo = isEligibleForPersonalMajordomo
        ? sanctuary.staff.find(function (staffMember) {
              return staffMember.id === userPrimaryMajordomoId;
          }) ||
          sanctuary.staff[0] ||
          null
        : null;

    const bookingReference = generateFolioReference();
    const qrCodeData = `AURELIA://FOLIO/${bookingReference}/${sanctuary.code || 'AMA'}`;

    const cleanCardDigits = sanitizeDigits(payment.cardNumber || '');
    const cardLast4 = cleanCardDigits.length >= 4 ? cleanCardDigits.slice(-4) : '8829';

    const createdBooking = await prisma.$transaction(async function (tx) {

        const availableUnit = await tx.roomUnit.findFirst({
            where: {
                accommodationId: payload.accommodationCategoryId,
                // isOccupied: false,
                bookings: {
                    none: {
                        bookingType: 'ACCOMMODATION',
                        status: {
                            in: ['CONFIRMED', 'CHECKED_IN', 'GUARANTEED'],
                        },
                        AND: [
                            { checkInDate: { lt: checkOutDate } },
                            { checkOutDate: { gt: checkInDate } },
                        ],
                    },
                },
            },
            orderBy: {
                unitCode: 'asc',
            },
            select: {
                id: true,
                unitCode: true,
            },
        });

        if (!availableUnit) {
            throw new Error('NO_AVAILABLE_UNIT');
        }

        const newBooking = await tx.booking.create({
            data: {
                bookingReference,
                bookingType: 'ACCOMMODATION',
                user: { connect: { id: resolvedUserId } },
                sanctuary: { connect: { id: sanctuary.id } },
                accommodationCategory: { connect: { id: accommodation.id } },
                ...(availableUnit
                    ? { roomUnit: { connect: { id: availableUnit.id } } }
                    : {}),

                guestTitle: patron.title || 'Mr.',
                guestFirstName: patron.firstName.trim(),
                guestLastName: patron.lastName.trim(),
                guestEmail: normalizedEmail,
                guestPhone: patron.phoneNumber.trim(),
                guestCountryIso: residenceIso,
                accompanyingGuestName: patron.accompanyingGuestName?.trim() || null,

                checkInDate,
                checkOutDate,
                numberOfNights: nightsCount,
                adultsCount,
                childrenCount,

                selectedArrivalWindowId: patron.selectedArrivalWindowId || 'window-sunset',
                transportDesignation: patron.transportDesignation?.trim() || null,
                dietaryAndCellarNuances: patron.dietaryAndCellarNuances?.trim() || null,
                specialRequests: patron.specialRequests?.trim() || null,

                selectedPillowId: sensory.selectedPillowId || PillowType.ORGANIC_GOOSE_DOWN,
                targetTemperatureCelsius: Number(sensory.targetTemperatureCelsius) || 21.0,

                currency: currencyCode,
                roomNightlyTotal,
                experiencesTotal,
                sovereignDiscountTotal,
                voucherCodeApplied: payment.voucherCodeApplied?.trim() || null,
                taxesAndServiceTotal,
                cityTaxTotal,
                grandTotal,
                depositPaid: 0.0,
                balanceDueAtCheckIn: grandTotal,

                status: BookingStatus.GUARANTEED,
                qrCodeData,

                ...(assignedMajordomo
                    ? { assignedMajordomo: { connect: { id: assignedMajordomo.id } } }
                    : {}),
                
                roomUnit: { connect: { id: availableUnit.id } },

                lineItems: {
                    create: [
                        {
                            itemType: LineItemType.ROOM_STAY,
                            title: `${accommodation.name} (${nightsCount} ${nightsCount === 1 ? 'Night' : 'Nights'})`,
                            description: `Guaranteed sanctuary seclusion from ${payload.checkInDate} to ${payload.checkOutDate}.`,
                            quantity: nightsCount,
                            unitPrice: nightlyRate,
                            totalPrice: roomNightlyTotal,
                            currency: currencyCode,
                        },
                        ...matchedExperiences.map(function (exp) {
                            const lineTotal = (exp.pricePerPerson || 0) * totalGuests;
                            return {
                                experienceId: exp.id,
                                itemType: LineItemType.EXPERIENCE,
                                title: exp.title,
                                description:
                                    exp.tagline ||
                                    'Curated sanctuary immersion orchestrated by resident majordomo.',
                                quantity: totalGuests,
                                unitPrice: exp.pricePerPerson || 0,
                                totalPrice: lineTotal,
                                currency: currencyCode,
                                durationMinutes: exp.durationMinutes || null,
                                scheduledDate: checkInDate,
                            };
                        }),
                    ],
                },

                folio: {
                    create: {
                        status: PaymentFolioStatus.OPEN,
                        currency: currencyCode,
                        paymentMethodType:
                            payment.paymentMethodType || PaymentMethod.CARD_GUARANTEE,
                        cardBrand: 'VISA',
                        cardLast4,
                        gatewayReferenceId: `auth_hold_${Date.now()}`,
                        payments: [
                            {
                                id: `chg_${Date.now()}`,
                                amount: grandTotal,
                                type: payment.paymentMethodType || PaymentMethod.CARD_GUARANTEE,
                                status: 'AUTHORIZED',
                                timestamp: new Date().toISOString(),
                                note: 'Sovereign guarantee verified; full settlement upon estate departure.',
                            },
                        ],
                    },
                },
            },
        });

        
        await tx.roomUnit.update({
            where: { id: availableUnit.id },
            data: {
                isOccupied: true,
                currentBookingId: newBooking.id,
            },
        });

        return newBooking;
    });

    return {
        success: true,
        redirectUrl: `/confirmation?bookingRef=${encodeURIComponent(createdBooking.bookingReference)}`,
    };
}

// ============================================================================
// 3. MASTER SERVER ACTION: confirmReservationAction
// ============================================================================

export async function confirmReservationAction(
    payload: ConfirmReservationActionInput
): Promise<ConfirmReservationActionResult> {
    try {
        const { patron, payment } = payload;

        // Step 1: Input Validation
        if (!payload.sanctuaryId?.trim() || !payload.accommodationCategoryId?.trim()) {
            return {
                success: false,
                message: 'A valid sanctuary and residence selection are required.',
            };
        }

        if (!patron.firstName?.trim() || !patron.lastName?.trim()) {
            return {
                success: false,
                message: 'Primary patron given name and surname are required.',
            };
        }

        if (!patron.email?.trim() || !patron.email.includes('@')) {
            return {
                success: false,
                message: 'A valid discreet email address is required for encrypted key dispatch.',
            };
        }

        const cleanPhone = sanitizeDigits(patron.phoneNumber);
        if (!cleanPhone || cleanPhone.length < 6 || !patron.isPhoneValid) {
            return {
                success: false,
                message:
                    'A verified direct mobile phone number is required for majordomo coordination.',
            };
        }

        if (!payload.checkInDate || !payload.checkOutDate) {
            return {
                success: false,
                message: 'Valid sanctuary check-in and check-out dates are required.',
            };
        }

        const checkInDate = parseDateUtc(payload.checkInDate);
        const checkOutDate = parseDateUtc(payload.checkOutDate);
        if (
            Number.isNaN(checkInDate.getTime()) ||
            Number.isNaN(checkOutDate.getTime()) ||
            checkOutDate <= checkInDate
        ) {
            return {
                success: false,
                message: 'Check-out date must occur after the check-in date.',
            };
        }

        if (!payment.agreeToPolicies) {
            return {
                success: false,
                message: 'Please ratify the Sanctuary Cancellation & Privacy Charter.',
            };
        }

        // Step 2: Check Authentication State
        const existingSessionUser = await getAuthenticatedUser();

        if (existingSessionUser) {
            const sessionUserRecord = await prisma.user.findUnique({
                where: { id: existingSessionUser.id },
                select: { primaryMajordomoStaffId: true, sovereignTier: true },
            });

            return await executeBookingTransaction(
                payload,
                existingSessionUser.id,
                sessionUserRecord?.primaryMajordomoStaffId ?? null,
                sessionUserRecord?.sovereignTier ?? SovereignTier.EXPLORER
            );
        }

        // Step 3: Unauthenticated user -> Dispatch OTP & store pending checkout payload
        const normalizedEmail = patron.email.trim().toLowerCase();
        const otpCode = randomInt(100000, 999999).toString();
        const tokenHash = hashOtpToken(otpCode);
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

        const existingUser = await prisma.user.findUnique({
            where: { email: normalizedEmail },
            select: { id: true },
        });

        await prisma.otpChallenge.deleteMany({
            where: { identifier: normalizedEmail },
        });

        const challenge = await prisma.otpChallenge.create({
            data: {
                identifier: normalizedEmail,
                userId: existingUser?.id || 'PENDING_CHECKOUT',
                tokenHash,
                expiresAt,
                role: 'GUEST',
                metadata: {
                    flow: 'CHECKOUT_RESERVATION',
                    payload: JSON.parse(JSON.stringify(payload)),
                },
            },
        });

        const { html, text } = buildAureliaOtpEmail({
            heading: 'Reservation Ratification Cipher',
            intro: 'To complete your sanctuary reservation and issue your private folio, please enter the following 6-digit cipher on the verification screen.',
            cipherLabel: 'Ratification Cipher',
            otpCode,
            footerNote: 'This cipher remains valid for 5 minutes. No charges are finalized until your reservation is ratified.',
            signOffTeam: 'Aurelia Sanctuary Concierge Desk',
        });
        
        const { error } = await resend.emails.send({
            from: process.env.EMAIL_FROM || 'concierge@aureliahotels.com',
            to: normalizedEmail,
            subject: 'Aurelia Sanctuary — Your Reservation Verification Cipher',
            html,
            text,
        });


        if(error) {
            console.log(error)
            return {
                success: false
            }
        }

        const cookieStore = await cookies();
        cookieStore.set(PENDING_OTP_COOKIE, challenge.id, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/',
            expires: expiresAt,
        });

        return {
            success: true,
            redirectUrl: '/verify?mode=checkout',
        };
    } catch (error) {
        console.error('Ratification failure in confirmReservationAction:', error);
        return {
            success: false,
            message:
                'A cryptographic dispatch error occurred while ratifying the sanctuary reservation.',
        };
    }
}

// ============================================================================
// 4. VERIFY CHECKOUT OTP, REGISTER IF NEEDED, CREATE SESSION & BOOKING
// ============================================================================

export async function verifyCheckoutOtpAction(
    otpCode: string
): Promise<ConfirmReservationActionResult> {
    try {
        const cookieStore = await cookies();
        const challengeId = cookieStore.get(PENDING_OTP_COOKIE)?.value;

        if (!challengeId) {
            return {
                success: false,
                message: 'Verification session expired. Please submit your reservation again.',
            };
        }

        const challenge = await prisma.otpChallenge.findUnique({
            where: { id: challengeId },
        });

        if (!challenge || challenge.expiresAt < new Date()) {
            return {
                success: false,
                message: 'This verification cipher has expired. Please request a new one.',
            };
        }

        const incomingHash = hashOtpToken(otpCode.trim());
        if (incomingHash !== challenge.tokenHash) {
            return {
                success: false,
                message: 'Invalid verification cipher. Please check your email and try again.',
            };
        }

        const metadata = challenge.metadata as {
            flow?: string;
            payload?: ConfirmReservationActionInput;
        } | null;

        if (!metadata || metadata.flow !== 'CHECKOUT_RESERVATION' || !metadata.payload) {
            return {
                success: false,
                message: 'Invalid checkout verification payload.',
            };
        }

        const payload = metadata.payload;
        const { patron, sensory } = payload;
        const normalizedEmail = patron.email.trim().toLowerCase();
        const cleanPhone = sanitizeDigits(patron.phoneNumber);
        const countryIso: CountryIso2 = (patron.phoneCountryIso as CountryIso2) || CountryIso2.CH;
        const residenceIso: CountryIso2 =
            (patron.countryOfResidence as CountryIso2) || countryIso;

        // 1. Find existing user or register a new one
        let user = await prisma.user.findUnique({
            where: { email: normalizedEmail },
            select: { id: true, primaryMajordomoStaffId: true, sovereignTier: true, role: true },
        });

        if (!user) {
            const sovereignKeyNumber = await generateUniqueSovereignKey();
            const verbalConciergePin = generateVerbalConciergePin();

            user = await prisma.user.create({
                data: {
                    email: normalizedEmail,
                    passwordHash: null,
                    phoneNumber: `+${cleanPhone}`,
                    phoneCountryIso: countryIso,
                    nationality: residenceIso,
                    title: patron.title || 'Mr.',
                    firstName: patron.firstName.trim(),
                    lastName: patron.lastName.trim(),
                    role: UserRole.GUEST,
                    sovereignTier: SovereignTier.EXPLORER,
                    sovereignKeyNumber,
                    avatarUrl: '/garden-pavillion.png',
                    profile: {
                        create: {
                            roomAromaBlend: AromaBlend.AMALFI_NEROLI_BERGAMOT,
                            aromaIntensityPercent: 25,
                            atomizationProtocolActive: true,
                            preferredMattress: MattressType.NATURAL_LATEX_COIR,
                            preferredPillowLeft:
                                sensory.selectedPillowId || PillowType.ORGANIC_GOOSE_DOWN,
                            preferredPillowRight: PillowType.BUCKWHEAT,
                            idealRoomTemperatureCelsius: sensory.targetTemperatureCelsius ?? 21.0,
                            motorizedBlackoutLouverActive: true,
                            amberDawnSequenceActive: true,
                            circadianWakeHour: '07:15',
                            circadianWarmEveningDimHour: '22:30',
                            turndownHerbalTea: TurndownTea.WILD_CHAMOMILE,
                            preferredSoakingSalts: SoakingSalts.VOLCANIC_SULFUR_MINERAL,
                            preferredChampagneOrCru: "2016 Tenuta dell'Ornellaia Bolgheri Superiore",
                            arrivalMineralWater: 'Suntory Minami-Alps Glacial & Lurisia Stille',
                            morningBaristaRitual: 'Panama Geisha Natural Lot #04',
                            baristaScheduleHour: '08:30',
                            dietaryRestrictions: patron.dietaryAndCellarNuances
                                ? [patron.dietaryAndCellarNuances]
                                : ['None'],
                            registeredCompanions: patron.accompanyingGuestName
                                ? [{ fullName: patron.accompanyingGuestName }]
                                : [],
                            verbalConciergePin,
                            confidentialityLevel: 'Level IV Swiss Banking Privacy Protocol',
                        },
                    },
                },
                select: { id: true, primaryMajordomoStaffId: true, sovereignTier: true, role: true },
            });
        }
        

        // 2. Create user session
        await createUserSession(user.id, true);

        if(user.role !== 'GUEST') return {
            success: true,
            redirectUrl: '/dashboard'
        }

        // 3. Create the booking
        const bookingResult = await executeBookingTransaction(
            payload,
            user.id,
            user.primaryMajordomoStaffId ?? null,
            user.sovereignTier
        );

        // 4. Clean up OTP challenge & cookie
        await prisma.otpChallenge.delete({ where: { id: challenge.id } });
        cookieStore.delete(PENDING_OTP_COOKIE);

        return bookingResult;
    } catch (error) {
        console.error('verifyCheckoutOtpAction error:', error);
        return {
            success: false,
            message: 'Unable to verify cipher and complete reservation.',
        };
    }
}