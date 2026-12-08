import React from 'react';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/config/prisma';
import { getAuthenticatedUser } from '@/lib/hotel/actions/auth';
import { ExperienceCheckoutPage } from '@/components/pages/hotel/ExperienceCheckoutPage';
import type { ActiveStayFolioInfo } from '@/components/hotel/experiences/checkout/ExperienceCheckoutHeader';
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

    // 4. Detect Active Stay Folio for Authenticated Patron
    let activeStay: ActiveStayFolioInfo | null = null;

    if (user) {
        const stayBooking = await prisma.booking.findFirst({
            where: {
                userId: user.id,
                status: { in: ['CONFIRMED', 'CHECKED_IN'] },
            },
            orderBy: { checkInDate: 'desc' },
            include: {
                roomUnit: true,
                accommodationCategory: true,
            },
        });

        if (stayBooking) {
            const suiteName = stayBooking.accommodationCategory?.name || 'Azure Master Ocean Suite';
            const roomNum = stayBooking.roomUnit?.unitCode || '402';

            let discountPercent = 10;
            let tierLabel = 'SOVEREIGN EXPLORER';

            if (user.sovereignTier === 'IMPERIAL_HONORARY') {
                discountPercent = 20;
                tierLabel = 'PATRON IMPERIAL FELLOW';
            } else if (user.sovereignKeyNumber === 'SOVEREIGN_KEY' || user.sovereignTier === 'SOVEREIGN_KEY') {
                discountPercent = 15;
                tierLabel = 'PATRON SOVEREIGN KEY';
            }

            activeStay = {
                folioNumber: stayBooking.bookingReference,
                patronName: patronDisplayName,
                suiteTitle: `${suiteName} ${roomNum}`,
                roomUnitNumber: roomNum,
                membershipTierLabel: tierLabel,
                courtesyDiscountPercent: discountPercent,
                checkOutDateDisplay: stayBooking.checkOutDate
                    ? new Date(stayBooking.checkOutDate).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                      })
                    : '31 Oct 2026',
            };
        }
    }

    // 5. Default Departure / Table Seating Slots
    const departureSlots = isDining
        ? [
              {
                  id: 'slot-lunch',
                  label: 'LUNCHEON SERVICE',
                  timeDisplay: '12:30 PM',
                  description: `Midday Mediterranean tasting overlooking sheer cliffs at ${diningRecord.name}. Sommelier reserve wines.`,
              },
              {
                  id: 'slot-twilight',
                  label: 'TWILIGHT HORIZON SEATING',
                  timeDisplay: '19:30 PM',
                  description: `Amalfi sunset dining service. Candlelit tables overlooking the Faraglioni horizon with sommelier pairings.`,
              },
              {
                  id: 'slot-degustation',
                  label: "CHEF'S DEGUSTATION SEATING",
                  timeDisplay: '21:00 PM',
                  description: `Full sensory gastronomic immersion. 8-course presentation orchestrated by Executive Chef.`,
              },
          ]
        : [
              {
                  id: 'sunrise-calm',
                  label: 'MORNING SUNRISE CRUISE',
                  timeDisplay: '08:30 AM',
                  description: 'Amalfi dawn light over Li Galli archipelago. Artisanal espresso, brioche, and fresh figs served on teak foredeck.',
              },
              {
                  id: 'golden-hour',
                  label: 'GOLDEN HOUR TWILIGHT',
                  timeDisplay: '17:00 PM',
                  description: 'Faraglioni sunset circuit into Capri sound. Vintage chilled aperitivo & chef-crafted savory bites while cliffs turn amber.',
              },
          ];

    // 6. Curated Provisions & Cellar Add-Ons
    const provisions = isDining
        ? [
              {
                  id: 'rare-vintage-pairing',
                  title: 'Gran Cru Reserve Wine Pairing Flight',
                  description: '5 rare allocations selected by Head Sommelier Roberto Donati from subterranean limestone vault.',
                  price: 185,
              },
              {
                  id: 'royal-caviar-presentation',
                  title: 'Oscietra Royal Caviar Table Service',
                  description: '50g Oscietra caviar, chilled Amalfi lemons, blinis, and handmade mother-of-pearl spoons.',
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
                  title: 'Dom Pérignon Vintage 2013 on Boarding',
                  description: 'Chilled in maritime silver ice bucket with crystal flutes upon pontoon embarkation.',
                  price: 420,
              },
              {
                  id: 'caviar-crudo-platter',
                  title: 'Sanctuary Executive Chef Royal Caviar & Crudo Platter',
                  description: '50g Oscietra caviar, blinis, Sicilian red prawns & lemon oil accompaniment.',
                  price: 280,
              },
              {
                  id: 'marine-biologist-guide',
                  title: 'Private Marine Biologist & Faraglioni Snorkeling Guide',
                  description: 'Guided private sea-cave diving with titanium seabob & bespoke underwater footage.',
                  price: 180,
              },
          ];

    // 7. Extract Media Asset Safely
    const mediaObj = (activeItem.mediaData as Record<string, string> | null) || {};
    const heroImage =
        mediaObj.heroImage ||
        mediaObj.imageUrl ||
        mediaObj.cardImage ||
        (isDining
            ? '/images/positano-cliffside.jpg'
            : 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1200&q=80');

    const durationHours = isDining
        ? 2
        : Math.max(1, Math.round((experienceRecord?.durationMinutes || 240) / 60));

    const maxPartySize = isDining
        ? diningRecord.maxPartySize
        : experienceRecord?.maxPartySize;

    return (
        <ExperienceCheckoutPage
            bookingType={isDining ? 'DINING_RESERVATION' : 'EXPERIENCE'}
            sanctuarySlug={sanctuarySlug}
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
                    : activeItem.category || 'FLAGSHIP MARITIME CHARTER',
                priceFrom: isDining
                    ? diningRecord.tastingMenuPrice || 0
                    : experienceRecord?.pricePerPerson || 0,
                imageUrl: heroImage,
                durationLabel: `${durationHours} HOURS`,
                vesselBerth: isDining
                    ? `${activeItem.name} • Cliffside Terrace`
                    : 'Sanctuary Positano • Pontoon Dock 01',
                commanderName: isDining
                    ? 'Head Sommelier Roberto Donati'
                    : 'Capitano Lorenzo Esposito',
                currency: getCurrencySymbol(activeItem.currency || 'EUR'),
                maxPartySize,
            }}
            activeStay={activeStay}
            departureSlots={departureSlots}
            provisions={provisions}
            initialUser={
                user
                    ? {
                          name: patronDisplayName,
                          email: patronEmail,
                          phone: patronPhone,
                      }
                    : null
            }
        />
    );
}