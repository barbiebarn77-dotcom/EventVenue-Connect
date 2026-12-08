import type { CelebrationPackage, VenueSpace } from '../../shared/types.ts';

export const VENUE_SPACES: VenueSpace[] = [
  {
    id: 'glass-conservatory',
    name: 'The Glass Conservatory',
    tagline: 'Sunlit botanical pavilion and limestone terrace',
    description:
      'Floor-to-ceiling steel-framed glass walls overlook three acres of cypress groves and stone terraces, transitioning effortlessly from afternoon vows to candlelit dinner service.',
    minCapacity: 60,
    maxCapacity: 240,
    settingType: 'Indoor & Garden Terrace',
    baseRateUsd: 5800,
    dimensions: '6,400 sq ft',
    imageUrl: '/src/assets/images/hero_estate_conservatory_1796719666521.jpg',
    recommendedFor: ['wedding', 'birthday_debut', 'corporate_gala'],
    amenities: [
      'Climate-controlled glass pavilion',
      'Private bridal & host dressing suite',
      'Dedicated limestone cocktail terrace',
      'Integrated acoustic sound array',
    ],
  },
  {
    id: 'stone-chapel',
    name: 'St. Jude Stone Chapel',
    tagline: 'Quiet sanctuary for baptisms and sacred ceremonies',
    description:
      'Constructed in dressed limestone with vaulted timber ceilings, hand-carved oak pews, and a natural stone baptismal font bathed in morning light.',
    minCapacity: 15,
    maxCapacity: 90,
    settingType: 'Historic Indoor Sanctuary',
    baseRateUsd: 2400,
    dimensions: '2,100 sq ft',
    imageUrl: '/src/assets/images/space_stone_chapel_1796719665890.jpg',
    recommendedFor: ['baptism', 'wedding', 'anniversary'],
    amenities: [
      'Carved limestone baptismal font',
      'Handcrafted oak seating for 90',
      'Vestry preparation room for clergy & family',
      'Adjacent courtyard for post-ceremony reception',
    ],
  },
  {
    id: 'courtyard-pergola',
    name: 'The Courtyard Pergola',
    tagline: 'Open-air rose pergola for luncheons and twilight dinners',
    description:
      'Framed by heritage limestone colonnades and climbing white garden roses, suited for baptismal family banquets, milestone birthdays, and intimate sunset receptions.',
    minCapacity: 20,
    maxCapacity: 120,
    settingType: 'Covered Outdoor Courtyard',
    baseRateUsd: 3400,
    dimensions: '3,600 sq ft',
    imageUrl: '/src/assets/images/space_courtyard_pergola_1796719666986.jpg',
    recommendedFor: ['baptism', 'birthday_debut', 'anniversary', 'wedding'],
    amenities: [
      'Long walnut & linen banquet tables included',
      'Retractable architectural weather canopy',
      'Evening brass candle & lantern rigging',
      'Direct service access from estate kitchen',
    ],
  },
  {
    id: 'heritage-drawing-room',
    name: 'The Heritage Drawing Room',
    tagline: 'Intimate manor salon opening onto manicured lawns',
    description:
      'Tall French doors, herringbone oak parquet, and warm plaster walls create a calm setting for christening luncheons, golden anniversaries, and executive dinners.',
    minCapacity: 10,
    maxCapacity: 45,
    settingType: 'Manor Interior & Lawn',
    baseRateUsd: 1950,
    dimensions: '1,450 sq ft',
    imageUrl: '/src/assets/images/space_drawing_room_1796719667726.jpg',
    recommendedFor: ['private_dinner', 'baptism', 'anniversary', 'corporate_gala'],
    amenities: [
      'Private lawn terrace through three French doors',
      'Fireplace hearth & curated heirloom dining chairs',
      'Private sommelier & coat check alcove',
      'Discreet AV screen for tributes & presentations',
    ],
  },
];

export const CELEBRATION_PACKAGES: CelebrationPackage[] = [
  {
    id: 'estate_only',
    name: 'Estate & Grounds Hire',
    subtitle: 'Private venue access with tables, chairs, and on-site estate steward',
    multiplier: 1,
    flatAdditionUsd: 0,
    inclusions: [
      'Exclusive space access for your selected session',
      'Heirloom oak tables, cross-back chairs & natural stone linens',
      'Dedicated estate steward & private parking valets',
      'Open vendor policy for licensed external caterers',
    ],
  },
  {
    id: 'signature_hosted',
    name: 'Signature Hosted Gathering',
    subtitle: 'Venue hire paired with seasonal plated menu, floral styling, and coordination',
    multiplier: 1.35,
    flatAdditionUsd: 1400,
    inclusions: [
      'Full Estate & Grounds Hire inclusions',
      'Three-course seasonal banquet or family-style feast',
      'White garden rose & olive branch table florals',
      'Day-of celebration director & timeline management',
    ],
  },
  {
    id: 'bespoke_full',
    name: 'Bespoke Full-Estate Production',
    subtitle: 'Full-day private estate buyout with custom culinary, florals, and acoustic curation',
    multiplier: 1.75,
    flatAdditionUsd: 3200,
    inclusions: [
      'Combined chapel ceremony + conservatory or courtyard reception',
      'Five-course chef tasting menu & sommelier cellar pairings',
      'Custom architectural floral installation & printed menus',
      'Full planning concierge from booking through farewell toast',
    ],
  },
];

export function calculateEstimatedTotal(
  venueId: string,
  packageTier: CelebrationPackage['id'],
  timeSlot: 'morning' | 'afternoon' | 'evening' | 'full_day',
  guestCount: number
): number {
  const venue = VENUE_SPACES.find((v) => v.id === venueId) ?? VENUE_SPACES[0];
  const pkg =
    CELEBRATION_PACKAGES.find((p) => p.id === packageTier) ?? CELEBRATION_PACKAGES[0];
  const slotFactor = timeSlot === 'full_day' ? 1.35 : timeSlot === 'evening' ? 1.1 : 1;
  const cateringPerGuest =
    packageTier === 'estate_only' ? 0 : packageTier === 'signature_hosted' ? 68 : 115;

  return Math.round(
    venue.baseRateUsd * slotFactor * pkg.multiplier +
      pkg.flatAdditionUsd +
      guestCount * cateringPerGuest
  );
}
