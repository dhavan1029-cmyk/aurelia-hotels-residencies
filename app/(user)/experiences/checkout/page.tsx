import React from 'react';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/config/prisma';
import { getAuthenticatedUser } from '@/lib/hotel/actions/auth';
import { ExperienceCheckoutPage } from '@/components/pages/hotel/ExperienceCheckoutPage';
import type { ActiveStayFolioInfo } from '@/components/hotel/experiences/checkout/ExperienceCheckoutHeader';
import type { TableSeatingOption } from '@/components/hotel/experiences/checkout/ExperienceSchedulingForm';
import { getCurrencySymbol } from '@/lib/data/currencyCatalog';

interface ExperienceCheckoutRouteProps {
    searchParams: Promise<{
        experience?: string;
        venue?: string;
        dining?: string;
        sanctuary?: string;
        slot?: string;
        date?: string;
        guests?: string;
    }>;
}

export default async function ExperienceCheckoutRoute({
    searchParams,
}: ExperienceCheckoutRouteProps) {
    const params = await searchParams;
    const experienceSlug = params.experience;
    const venueSlug = params.venue || params.dining;
    const sanctuarySlug = params.sanctuary || 'sanctuary-positano';

    // 1. Resolve Authenticated User & Profile
    const user = await getAuthenticatedUser();

    // 2. Query Target Item from Database: Either Experience OR Dining Venue
    let experienceRecord: any = null;
    let diningRecord: any = null;

    if (venueSlug) {
        diningRecord = await prisma.diningVenue.findFirst({
            where: {
                slug: venueSlug,
            },
            include: {
                sanctuary: true,
            },
        });
    }

    if (!diningRecord) {
        const querySlug = experienceSlug || 'private-riva-aquarama-faraglioni-capri';
        experienceRecord = await prisma.experience.findFirst({
            where: {
                OR: [
                    { slug: querySlug },
                    { id: querySlug },
                ],
            },
            include: {
                sanctuary: true,
            },
        });
    }

    if (!experienceRecord && !diningRecord) {
        notFound();
    }

    const isDining = Boolean(diningRecord);
    const activeItem = isDining ? diningRecord : experienceRecord!;
    const sanctuaryName = activeItem.sanctuary?.name || 'Positano';
    const resolvedSanctuarySlug = activeItem.sanctuary?.slug || sanctuarySlug;

    // 3. Resolve Patron Display Name Safely
    let patronDisplayName = 'Julian Vane';
    let patronPhone = '';
    let patronEmail = '';

    if (user) {
        patronEmail = user.email || '';
        patronPhone = (user as any).phoneNumber || (user as any).profile?.directPhone || '';

        const honorific = user.title;
        const firstName = user.firstName || 'Esteemed';
        const lastName = user.lastName || 'Patron';

        patronDisplayName = honorific
            ? `${honorific} ${firstName} ${lastName}`.trim()
            : `${firstName} ${lastName}`.trim();
    }

    // 4. Detect All Eligible Stay Folios at This Sanctuary for Authenticated Patron
    let eligibleStays: ActiveStayFolioInfo[] = [];

    if (user) {
        const stayBookings = await prisma.booking.findMany({
            where: {
                userId: user.id,
                sanctuaryId: activeItem.sanctuaryId,
                bookingType: 'ACCOMMODATION',
                status: { in: ['CONFIRMED', 'CHECKED_IN', 'GUARANTEED'] },
            },
            orderBy: { checkInDate: 'asc' },
            include: {
                roomUnit: true,
                accommodationCategory: true,
            },
        });

        let discountPercent = 10;
        let tierLabel = 'SOVEREIGN EXPLORER';

        if (user.sovereignTier === 'IMPERIAL_HONORARY') {
            discountPercent = 20;
            tierLabel = 'PATRON IMPERIAL FELLOW';
        } else if (
            user.sovereignKeyNumber === 'SOVEREIGN_KEY' ||
            user.sovereignTier === 'SOVEREIGN_KEY'
        ) {
            discountPercent = 15;
            tierLabel = 'PATRON SOVEREIGN KEY';
        }

        eligibleStays = stayBookings.map(function (stayBooking) {
            const suiteName =
                stayBooking.accommodationCategory?.name || 'Azure Master Ocean Suite';
            const roomNum = stayBooking.roomUnit?.unitCode || '402';
            const checkInIso = stayBooking.checkInDate.toISOString().slice(0, 10);
            const checkOutIso = stayBooking.checkOutDate.toISOString().slice(0, 10);

            return {
                folioNumber: stayBooking.bookingReference,
                patronName: patronDisplayName,
                suiteTitle: `${suiteName} ${roomNum}`,
                roomUnitNumber: roomNum,
                membershipTierLabel: tierLabel,
                courtesyDiscountPercent: discountPercent,
                checkInDateDisplay: stayBooking.checkInDate
                    ? new Date(stayBooking.checkInDate).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                      })
                    : undefined,
                checkOutDateDisplay: stayBooking.checkOutDate
                    ? new Date(stayBooking.checkOutDate).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                      })
                    : '31 Oct 2026',
                checkInIso,
                checkOutIso,
            };
        });
    }

    const activeStay = eligibleStays[0] || null;

    // 5. Default Departure / Table Seating Slots
    const departureSlots = isDining
        ? [
              {
                  id: 'slot-lunch',
                  label: 'LUNCHEON SERVICE',
                  time: '12:30',
                  timeDisplay: '12:30 PM',
                  description: `Midday tasting service at ${diningRecord.name} (${sanctuaryName}). Sommelier reserve wines.`,
              },
              {
                  id: 'slot-twilight',
                  label: 'TWILIGHT HORIZON SEATING',
                  time: '19:30',
                  timeDisplay: '19:30 PM',
                  description: `Candlelit evening dining service at ${diningRecord.name} with curated sommelier pairings.`,
              },
              {
                  id: 'slot-degustation',
                  label: "CHEF'S DEGUSTATION SEATING",
                  time: '21:00',
                  timeDisplay: '21:00 PM',
                  description: `Full sensory gastronomic immersion. 8-course presentation orchestrated by Executive Chef.`,
              },
          ]
        : [
              {
                  id: 'sunrise-calm',
                  label: 'MORNING SESSION',
                  time: '08:30',
                  timeDisplay: '08:30 AM',
                  description: `Early morning private session at ${sanctuaryName}. Artisanal espresso and seasonal refreshments included.`,
              },
              {
                  id: 'golden-hour',
                  label: 'GOLDEN HOUR TWILIGHT',
                  time: '17:00',
                  timeDisplay: '17:00 PM',
                  description: `Late afternoon twilight session at ${sanctuaryName} with vintage aperitivo and chef-crafted bites.`,
              },
          ];

    // 6. Curated Provisions & Cellar Add-Ons
    const provisions = isDining
        ? [
              {
                  id: 'rare-vintage-pairing',
                  title: 'Gran Cru Reserve Wine Pairing Flight',
                  description: '5 rare allocations selected by Head Sommelier from the subterranean cellar vault.',
                  price: 185,
              },
              {
                  id: 'royal-caviar-presentation',
                  title: 'Oscietra Royal Caviar Table Service',
                  description: '50g Oscietra caviar, chilled lemons, blinis, and handmade mother-of-pearl spoons.',
                  price: 160,
              },
              {
                  id: 'dom-perignon-flutes',
                  title: 'Dom Pérignon Vintage 2013 Table Welcome',
                  description: 'Chilled bottle uncorked tableside upon seating with handcrafted Austrian crystal flutes.',
                  price: 390,
              },
          ]
        : [
              {
                  id: 'dom-perignon-2013',
                  title: 'Dom Pérignon Vintage 2013 on Arrival',
                  description: 'Chilled in silver ice bucket with crystal flutes upon arrival.',
                  price: 420,
              },
              {
                  id: 'caviar-crudo-platter',
                  title: 'Sanctuary Executive Chef Royal Caviar & Crudo Platter',
                  description: '50g Oscietra caviar, blinis, Sicilian red prawns & lemon oil accompaniment.',
                  price: 280,
              },
              {
                  id: 'private-specialist-guide',
                  title: 'Private Specialist & Bespoke Documentation',
                  description: 'Dedicated private specialist accompaniment with curated editorial photography.',
                  price: 180,
              },
          ];

    // 7. Extract Media Asset & Seating Options Safely
    const mediaObj = (activeItem.mediaData as Record<string, string> | null) || {};
    const heroImage =
        mediaObj.heroImage ||
        mediaObj.imageUrl ||
        mediaObj.cardImage ||
        (isDining
            ? '/images/positano-cliffside.jpg'
            : 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1200&q=80');

    const parsedSeatingOptions: TableSeatingOption[] | undefined =
        isDining && Array.isArray(diningRecord?.seatingOptions)
            ? (diningRecord.seatingOptions as TableSeatingOption[])
            : undefined;

    const durationHours = isDining
        ? 2
        : Math.max(1, Math.round((experienceRecord?.durationMinutes || 240) / 60));

    const maxPartySize = isDining
        ? diningRecord.maxPartySize
        : experienceRecord?.maxPartySize;

    return (
        <ExperienceCheckoutPage
            bookingType={isDining ? 'DINING_RESERVATION' : 'EXPERIENCE'}
            sanctuarySlug={resolvedSanctuarySlug}
            sanctuaryName={sanctuaryName}
            patronDisplayName={patronDisplayName}
            michelinStars={isDining ? diningRecord.michelinStars : null}
            diningVenueName={isDining ? diningRecord.name : undefined}
            diningDetails={
                isDining
                    ? {
                          venueName: diningRecord.name,
                          cuisineType: diningRecord.cuisineType,
                          dressCode: diningRecord.dressCode || 'Jacket Preferred • Formal Evening',
                          michelinStars: diningRecord.michelinStars,
                      }
                    : undefined
            }
            experience={{
                id: activeItem.id,
                slug: activeItem.slug || activeItem.id,
                title: isDining ? activeItem.name : activeItem.title,
                category: isDining
                    ? `${activeItem.cuisineType.toUpperCase()} • MICHELIN DINING`
                    : activeItem.category || 'CURATED SANCTUARY EXPERIENCE',
                sanctuarySlug: resolvedSanctuarySlug,
                seatingOptions: parsedSeatingOptions,
                priceFrom: isDining
                    ? diningRecord.tastingMenuPrice || 0
                    : experienceRecord?.pricePerPerson || 0,
                imageUrl: heroImage,
                durationLabel: `${durationHours} HOURS`,
                vesselBerth: isDining
                    ? `${activeItem.name} • ${sanctuaryName}`
                    : `${sanctuaryName} • Private Concierge`,
                commanderName: isDining
                    ? 'Head Sommelier Roberto Donati'
                    : 'Sanctuary Liaison',
                currency: getCurrencySymbol(activeItem.currency || 'EUR'),
                maxPartySize,
            }}
            activeStay={activeStay}
            eligibleStays={eligibleStays}
            departureSlots={departureSlots}
            provisions={provisions}
            initialUser={
                user
                    ? {
                          name: patronDisplayName,
                          email: patronEmail,
                          phone: patronPhone,
                          countryIso: user.phoneCountryIso
                      }
                    : null
            }
        />
    );
}