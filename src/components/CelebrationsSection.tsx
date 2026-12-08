import { useState } from 'react';
import type { CelebrationPackage, EventCategory } from '../shared/types.ts';
import { ImageWithFallback } from './ImageWithFallback.tsx';

interface CelebrationsSectionProps {
  packages: CelebrationPackage[];
  onStartBooking: (category: EventCategory, packageTier: CelebrationPackage['id']) => void;
}

interface CelebrationGuide {
  id: EventCategory;
  label: string;
  headline: string;
  summary: string;
  recommendedVenue: string;
  typicalSchedule: string;
  highlights: string[];
}

const CELEBRATION_GUIDES: CelebrationGuide[] = [
  {
    id: 'wedding',
    label: 'Weddings',
    headline: 'Ceremony, garden cocktail hour, and candlelit conservatory dining',
    summary:
      'Designed around seamless transitions: exchange vows in St. Jude Stone Chapel or on the Cypress Lawn, toast on the terrace, and dine beneath the glass roof.',
    recommendedVenue: 'The Glass Conservatory + Stone Chapel',
    typicalSchedule: '2:00 PM Arrival through 11:00 PM Farewell',
    highlights: [
      'Private dressing suites open from 10:00 AM',
      'Rain-proof glasshouse ceremony backup included automatically',
      'Dedicated rehearsal walk-through the afternoon prior',
    ],
  },
  {
    id: 'baptism',
    label: 'Baptisms & Christenings',
    headline: 'Reverent morning chapel service followed by a sunlit family banquet',
    summary:
      'St. Jude Stone Chapel features a carved limestone baptismal font and vestry preparation room, paired with an easy walk across the stone terrace to courtyard dining.',
    recommendedVenue: 'St. Jude Stone Chapel + Courtyard Pergola',
    typicalSchedule: '9:30 AM Ceremony · 11:30 AM Family Luncheon',
    highlights: [
      'Vestry room for clergy, parents, and godparents',
      'Warm milk & infant changing suite in the manor house',
      'Long family-style linen tables for multi-generational dining',
    ],
  },
  {
    id: 'birthday_debut',
    label: 'Debuts & Milestones',
    headline: 'Thoughtful staging for 18th debuts, 50th birthdays, and family tributes',
    summary:
      'Host formal cotillion dances inside The Glass Conservatory or set long candlelit tasting tables beneath the climbing roses of The Courtyard Pergola.',
    recommendedVenue: 'The Courtyard Pergola or Glass Conservatory',
    typicalSchedule: '5:30 PM Welcome Toast through 10:30 PM',
    highlights: [
      'Custom stage lighting & acoustic microphone setup',
      'Curated mocktail & seasonal botanical bar service',
      'Dedicated portrait hour across the estate lawns',
    ],
  },
  {
    id: 'private_dinner',
    label: 'Anniversaries & Salons',
    headline: 'Intimate manor dining for vows renewals, golden anniversaries, and leadership retreats',
    summary:
      'The Heritage Drawing Room seats up to 45 guests around a single long oak table or intimate rounds with direct access to the manicured South Lawn.',
    recommendedVenue: 'The Heritage Drawing Room',
    typicalSchedule: '12:00 PM Luncheon or 6:30 PM Tasting Dinner',
    highlights: [
      'Wood-burning limestone hearth in autumn and winter',
      'Sommelier wine pairing or open BYO cellar arrangement',
      'Discreet presentation screen for family retrospectives',
    ],
  },
];

export function CelebrationsSection({
  packages,
  onStartBooking,
}: CelebrationsSectionProps) {
  const [activeCategory, setActiveCategory] = useState<EventCategory>('wedding');
  const activeGuide =
    CELEBRATION_GUIDES.find((g) => g.id === activeCategory) ?? CELEBRATION_GUIDES[0];

  return (
    <section id="celebrations" className="border-b border-[#E4E0D8] bg-[#F2F0EB]/60">
      <div className="max-w-[1200px] mx-auto px-6 py-16 lg:py-20">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-medium text-[#8C6D46] mb-2">
              02. Celebrations &amp; Hosting Tiers
            </p>
            <h2 className="font-display text-3xl lg:text-4xl font-semibold text-[#1C1C1A] tracking-tight">
              Planned around each tradition
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Celebration categories"
            className="flex flex-wrap items-center gap-1 p-1 bg-[#EAE6DD] rounded-lg"
          >
            {CELEBRATION_GUIDES.map((guide) => {
              const active = guide.id === activeCategory;
              return (
                <button
                  key={guide.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setActiveCategory(guide.id)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#1C1C1A] shadow-xs'
                      : 'text-[#4A4A46] hover:text-[#1C1C1A]'
                  }`}
                >
                  {guide.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active celebration editorial spotlight */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch mb-14 bg-white border border-[#E4E0D8] rounded-lg overflow-hidden">
          <div className="lg:col-span-5 min-h-[260px]">
            <ImageWithFallback
              src="/src/assets/images/celebration_tablescape_1796719665444.jpg"
              alt="Ceramic dinnerware, crystal glassware, and white floral arrangements on linen banquet table"
              fallbackTitle="Estate Banquet Setting"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-7 p-6 lg:p-8 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A4A46] mb-3">
                <span>{activeGuide.recommendedVenue}</span>
                <span aria-hidden="true">·</span>
                <span>{activeGuide.typicalSchedule}</span>
              </div>
              <h3 className="font-display text-2xl lg:text-3xl font-semibold text-[#1C1C1A] mb-3">
                {activeGuide.headline}
              </h3>
              <p className="text-sm text-[#4A4A46] leading-relaxed mb-6">
                {activeGuide.summary}
              </p>
            </div>

            <ul className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-5 border-t border-[#E4E0D8] text-xs text-[#4A4A46]">
              {activeGuide.highlights.map((item) => (
                <li key={item} className="leading-relaxed">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Hosting Packages */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-14">
          {packages.map((pkg, idx) => (
            <div
              key={pkg.id}
              className="bg-white border border-[#E4E0D8] rounded-lg p-6 flex flex-col justify-between"
            >
              <div>
                <p className="text-xs font-medium text-[#8C6D46] mb-2 tabular-nums">
                  0{idx + 1}. Hosting Tier
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#1C1C1A] mb-2">
                  {pkg.name}
                </h3>
                <p className="text-sm text-[#4A4A46] leading-relaxed mb-5">
                  {pkg.subtitle}
                </p>

                <ul className="space-y-2 text-xs text-[#4A4A46] border-t border-[#E4E0D8] pt-4 mb-6">
                  {pkg.inclusions.map((inc) => (
                    <li key={inc} className="flex items-start gap-2">
                      <span aria-hidden="true" className="text-[#1F3A2E]">
                        —
                      </span>
                      <span>{inc}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onStartBooking(activeCategory, pkg.id)}
                className="w-full py-2.5 px-4 text-xs font-medium rounded-md border border-[#1F3A2E] text-[#1F3A2E] hover:bg-[#1F3A2E] hover:text-[#FAF9F6] transition-colors whitespace-nowrap cursor-pointer"
              >
                Plan with {pkg.name}
              </button>
            </div>
          ))}
        </div>

        {/* Claim-to-Proof Adjacent Testimonials */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-10 border-t border-[#E4E0D8]">
          <blockquote className="space-y-3">
            <p className="font-display text-xl text-[#1C1C1A] leading-snug">
              “We held our daughter’s morning baptism inside St. Jude Stone Chapel and walked
              straight out to the courtyard pergola for a 70-guest family luncheon without a
              single logistical handoff.”
            </p>
            <footer className="text-xs text-[#4A4A46]">
              Elena &amp; Marco Alvarez · Infant Baptism &amp; Luncheon · 70 Guests
            </footer>
          </blockquote>
          <blockquote className="space-y-3">
            <p className="font-display text-xl text-[#1C1C1A] leading-snug">
              “An unexpected autumn rain arrived an hour before our ceremony, and the estate team
              transformed the Glass Conservatory seamlessly—every guest thought it was our original
              plan.”
            </p>
            <footer className="text-xs text-[#4A4A46]">
              Camille &amp; Thomas Navarro · October Wedding · 180 Guests
            </footer>
          </blockquote>
        </div>
      </div>
    </section>
  );
}
