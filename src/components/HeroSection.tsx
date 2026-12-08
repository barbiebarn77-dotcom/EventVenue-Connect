import { ImageWithFallback } from './ImageWithFallback.tsx';

interface HeroSectionProps {
  onReserveClick: () => void;
  onExploreSpacesClick: () => void;
}

export function HeroSection({
  onReserveClick,
  onExploreSpacesClick,
}: HeroSectionProps) {
  return (
    <section className="border-b border-[#E4E0D8]">
      <div className="max-w-[1200px] mx-auto px-6 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#8C6D46] mb-4">
                Twelve Private Acres · Hudson Valley, New York
              </p>
              <h1
                className="font-display font-medium text-[#1C1C1A] tracking-tight leading-[1.06] mb-6"
                style={{ fontSize: 'clamp(2.35rem, 4vw, 3.65rem)' }}
              >
                Architecture and gardens held quietly for life’s enduring gatherings
              </h1>
              <p className="text-base text-[#4A4A46] leading-relaxed max-w-[52ch] mb-8">
                A sunlit glass conservatory, a consecrated limestone chapel, and walled
                courtyard gardens designed for weddings, infant baptisms, milestone
                birthdays, and private family dinners.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-6">
              <button
                type="button"
                onClick={onReserveClick}
                className="px-6 py-3 text-sm font-medium bg-[#1F3A2E] text-[#FAF9F6] rounded-md hover:bg-[#172C22] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F3A2E]"
              >
                Reserve a Date
              </button>
              <button
                type="button"
                onClick={onExploreSpacesClick}
                className="text-sm font-medium text-[#1C1C1A] hover:text-[#1F3A2E] underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Explore the Four Spaces
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 min-h-[320px] lg:min-h-[460px]">
            <div className="w-full h-full rounded-lg overflow-hidden border border-[#E4E0D8] bg-[#F2F0EB]">
              <ImageWithFallback
                src="/src/assets/images/hero_estate_conservatory_1796719666521.jpg"
                alt="The Glass Conservatory at Briarwood Estate illuminated at golden hour for a wedding reception"
                fallbackTitle="The Glass Conservatory"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Full-width 4-column estate overview strip below the hero split */}
        <div className="mt-12 pt-8 border-t border-[#E4E0D8] grid grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <p className="text-xs text-[#4A4A46] mb-1">Guest Capacity</p>
            <p className="font-display text-2xl font-semibold text-[#1C1C1A] tabular-nums">
              10 to 240 Guests
            </p>
          </div>
          <div>
            <p className="text-xs text-[#4A4A46] mb-1">Distinct Settings</p>
            <p className="font-display text-2xl font-semibold text-[#1C1C1A]">
              Chapel to Conservatory
            </p>
          </div>
          <div>
            <p className="text-xs text-[#4A4A46] mb-1">Ceremonies Hosted</p>
            <p className="font-display text-2xl font-semibold text-[#1C1C1A] tabular-nums">
              Weddings &amp; Baptisms
            </p>
          </div>
          <div>
            <p className="text-xs text-[#4A4A46] mb-1">Estate Access</p>
            <p className="font-display text-2xl font-semibold text-[#1C1C1A]">
              One Event Per Session
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
