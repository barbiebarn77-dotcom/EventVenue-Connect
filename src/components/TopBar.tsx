import type { PublicUser } from '../shared/types.ts';

interface TopBarProps {
  user: PublicUser | null;
  activeView: 'estate' | 'bookings';
  onNavigateSection: (sectionId: string) => void;
  onSelectView: (view: 'estate' | 'bookings') => void;
  onOpenAuth: () => void;
  onSignOut: () => void;
}

export function TopBar({
  user,
  activeView,
  onNavigateSection,
  onSelectView,
  onOpenAuth,
  onSignOut,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-40 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#E4E0D8]">
      <div className="max-w-[1200px] mx-auto px-6 py-4 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => {
            onSelectView('estate');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="font-display text-2xl font-semibold tracking-tight text-[#1C1C1A] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1F3A2E]"
        >
          Briarwood Estate
        </button>

        {/* Zone 2: 4 concise single-line text nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4A4A46]"
        >
          <button
            type="button"
            onClick={() => {
              onSelectView('estate');
              setTimeout(() => onNavigateSection('spaces'), 20);
            }}
            className="hover:text-[#1C1C1A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Spaces
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectView('estate');
              setTimeout(() => onNavigateSection('celebrations'), 20);
            }}
            className="hover:text-[#1C1C1A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Celebrations
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectView('estate');
              setTimeout(() => onNavigateSection('reserve'), 20);
            }}
            className="hover:text-[#1C1C1A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Reserve
          </button>
          <button
            type="button"
            onClick={() => onSelectView('bookings')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer underline-offset-4 ${
              activeView === 'bookings'
                ? 'text-[#1F3A2E] underline font-semibold'
                : 'hover:text-[#1C1C1A] hover:underline'
            }`}
          >
            My Bookings
          </button>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          {user ? (
            <button
              type="button"
              onClick={activeView === 'bookings' ? onSignOut : () => onSelectView('bookings')}
              className="px-4 py-2 text-sm font-medium bg-[#1F3A2E] text-[#FAF9F6] rounded-md hover:bg-[#172C22] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F3A2E]"
            >
              {activeView === 'bookings' ? 'Sign Out' : user.fullName.split(' ')[0]}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-4 py-2 text-sm font-medium bg-[#1F3A2E] text-[#FAF9F6] rounded-md hover:bg-[#172C22] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F3A2E]"
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
