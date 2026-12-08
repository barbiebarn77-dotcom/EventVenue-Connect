import type { VenueSpace } from '../shared/types.ts';
import { ImageWithFallback } from './ImageWithFallback.tsx';

interface SpacesSectionProps {
  venues: VenueSpace[];
  selectedVenueId: string;
  onSelectVenue: (venueId: string) => void;
}

export function SpacesSection({
  venues,
  selectedVenueId,
  onSelectVenue,
}: SpacesSectionProps) {
  return (
    <section id="spaces" className="border-b border-[#E4E0D8]">
      <div className="max-w-[1200px] mx-auto px-6 py-16 lg:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <p className="text-xs font-medium text-[#8C6D46] mb-2">
              01. Architectural Spaces
            </p>
            <h2 className="font-display text-3xl lg:text-4xl font-semibold text-[#1C1C1A] tracking-tight">
              Four spaces tailored to the scale of your gathering
            </h2>
          </div>
          <p className="text-sm text-[#4A4A46] max-w-[44ch] leading-relaxed">
            Reserve an individual sanctuary for an intimate morning baptism or combine
            chapel, courtyard, and conservatory for a full wedding weekend.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {venues.map((venue, index) => {
            const isPrimary = index === 0;
            const isSelected = venue.id === selectedVenueId;

            return (
              <article
                key={venue.id}
                className={`flex flex-col justify-between bg-white rounded-lg border transition-colors ${
                  isPrimary ? 'lg:col-span-2' : ''
                } ${
                  isSelected
                    ? 'border-[#1F3A2E] ring-1 ring-[#1F3A2E]'
                    : 'border-[#E4E0D8]'
                }`}
              >
                <div>
                  <div
                    className={`overflow-hidden rounded-t-lg bg-[#F2F0EB] ${
                      isPrimary ? 'aspect-[16/9]' : 'aspect-[4/3]'
                    }`}
                  >
                    <ImageWithFallback
                      src={venue.imageUrl}
                      alt={venue.name}
                      fallbackTitle={venue.name}
                      className="w-full h-full object-cover transition-transform duration-300 hover:scale-[1.02]"
                    />
                  </div>

                  <div className="p-6">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A4A46] tabular-nums mb-2">
                      <span>
                        {venue.minCapacity}–{venue.maxCapacity} Guests
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{venue.settingType}</span>
                      <span aria-hidden="true">·</span>
                      <span>From ${venue.baseRateUsd.toLocaleString()}</span>
                    </div>

                    <h3 className="font-display text-2xl font-semibold text-[#1C1C1A] mb-2">
                      {venue.name}
                    </h3>

                    <p className="text-sm text-[#4A4A46] leading-relaxed mb-5">
                      {venue.description}
                    </p>

                    <ul className="space-y-1.5 text-xs text-[#4A4A46] border-t border-[#E4E0D8] pt-4">
                      {venue.amenities.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <span aria-hidden="true" className="text-[#8C6D46]">
                            —
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-2 flex items-center justify-between gap-4">
                  <span className="text-xs text-[#4A4A46] tabular-nums">
                    {venue.dimensions}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectVenue(venue.id)}
                    className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isSelected
                        ? 'bg-[#1F3A2E] text-[#FAF9F6]'
                        : 'bg-[#F2F0EB] text-[#1C1C1A] hover:bg-[#E4E0D8]'
                    }`}
                  >
                    {isSelected ? 'Selected for Booking' : 'Select This Space'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
