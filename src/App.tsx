import { useCallback, useEffect, useState } from 'react';
import { AuthModal } from './components/AuthModal.tsx';
import { BookingPlanner } from './components/BookingPlanner.tsx';
import { BookingsPortal } from './components/BookingsPortal.tsx';
import { CelebrationsSection } from './components/CelebrationsSection.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { SpacesSection } from './components/SpacesSection.tsx';
import { TopBar } from './components/TopBar.tsx';
import type {
  AuthConfigResponse,
  BookingRecord,
  CelebrationPackage,
  EventCategory,
  PackageTier,
  PublicUser,
  VenueSpace,
} from './shared/types.ts';

export default function App() {
  const [venues, setVenues] = useState<VenueSpace[]>([]);
  const [packages, setPackages] = useState<CelebrationPackage[]>([]);
  const [authConfig, setAuthConfig] = useState<AuthConfigResponse | null>(null);

  // Auth token kept strictly in React memory (never localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [activeView, setActiveView] = useState<'estate' | 'bookings'>('estate');
  const [selectedVenueId, setSelectedVenueId] = useState('glass-conservatory');
  const [selectedEventType, setSelectedEventType] = useState<EventCategory>('wedding');
  const [selectedPackageTier, setSelectedPackageTier] =
    useState<PackageTier>('signature_hosted');

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(false);

  const fetchBookings = useCallback(async (token: string) => {
    setLoadingBookings(true);
    try {
      const res = await fetch('/api/bookings', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { bookings?: BookingRecord[] };
        setBookings(Array.isArray(data.bookings) ? data.bookings : []);
      }
    } catch {
      // Keep current state on transient failure
    } finally {
      setLoadingBookings(false);
    }
  }, []);

  // Load initial venue catalog, auth capabilities, and capture any Google OAuth callback token
  useEffect(() => {
    fetch('/api/venues')
      .then((r) => r.json())
      .then((data: { venues?: VenueSpace[]; packages?: CelebrationPackage[] }) => {
        if (Array.isArray(data.venues) && data.venues.length > 0) {
          setVenues(data.venues);
          setSelectedVenueId(data.venues[0].id);
        }
        if (Array.isArray(data.packages)) {
          setPackages(data.packages);
        }
      })
      .catch(() => {});

    fetch('/api/auth/config')
      .then((r) => r.json())
      .then((data: AuthConfigResponse) => setAuthConfig(data))
      .catch(() => {});

    if (window.location.hash.startsWith('#google_session=')) {
      const token = decodeURIComponent(
        window.location.hash.slice('#google_session='.length)
      );
      window.history.replaceState(null, '', window.location.pathname);
      if (token) {
        fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then((r) => r.json())
          .then((data: { user?: PublicUser }) => {
            if (data.user) {
              setAuthToken(token);
              setUser(data.user);
              fetchBookings(token);
            }
          })
          .catch(() => {});
      }
    }
  }, [fetchBookings]);

  function scrollToSection(sectionId: string) {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function handleAuthenticated(token: string, authenticatedUser: PublicUser) {
    setAuthToken(token);
    setUser(authenticatedUser);
    fetchBookings(token);
  }

  function handleSignOut() {
    setAuthToken(null);
    setUser(null);
    setBookings([]);
    setActiveView('estate');
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#1C1C1A]">
      <TopBar
        user={user}
        activeView={activeView}
        onNavigateSection={scrollToSection}
        onSelectView={(view) => {
          setActiveView(view);
          if (view === 'bookings' && authToken) {
            fetchBookings(authToken);
          }
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenAuth={() => setAuthModalOpen(true)}
        onSignOut={handleSignOut}
      />

      <main className="flex-1">
        {activeView === 'bookings' ? (
          <BookingsPortal
            user={user}
            authToken={authToken}
            authConfig={authConfig}
            bookings={bookings}
            loading={loadingBookings}
            onOpenAuth={() => setAuthModalOpen(true)}
            onUserUpdated={handleAuthenticated}
            onBookingUpdated={(updated) =>
              setBookings((prev) =>
                prev.map((item) => (item.id === updated.id ? updated : item))
              )
            }
            onBookingDeleted={(id) =>
              setBookings((prev) => prev.filter((item) => item.id !== id))
            }
            onBackToEstate={() => {
              setActiveView('estate');
              setTimeout(() => scrollToSection('reserve'), 40);
            }}
          />
        ) : (
          <>
            <HeroSection
              onReserveClick={() => scrollToSection('reserve')}
              onExploreSpacesClick={() => scrollToSection('spaces')}
            />

            <SpacesSection
              venues={venues}
              selectedVenueId={selectedVenueId}
              onSelectVenue={(venueId) => {
                setSelectedVenueId(venueId);
                scrollToSection('reserve');
              }}
            />

            <CelebrationsSection
              packages={packages}
              onStartBooking={(category, tier) => {
                setSelectedEventType(category);
                setSelectedPackageTier(tier);
                scrollToSection('reserve');
              }}
            />

            <BookingPlanner
              venues={venues}
              packages={packages}
              selectedVenueId={selectedVenueId}
              selectedEventType={selectedEventType}
              selectedPackageTier={selectedPackageTier}
              user={user}
              authToken={authToken}
              onChangeVenue={setSelectedVenueId}
              onChangeEventType={setSelectedEventType}
              onChangePackageTier={setSelectedPackageTier}
              onRequireAuth={() => setAuthModalOpen(true)}
              onBookingCreated={(created) => {
                setBookings((prev) => [created, ...prev]);
                setActiveView('bookings');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </>
        )}
      </main>

      <footer className="bg-[#FAF9F6] border-t border-[#E4E0D8]">
        <div className="max-w-[1200px] mx-auto px-6 py-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6 text-xs text-[#4A4A46]">
          <div className="space-y-1">
            <p className="font-display text-lg font-semibold text-[#1C1C1A]">
              Briarwood Estate
            </p>
            <p>
              1420 Old Limestone Road, Hudson Valley · Private Tours Wednesday–Sunday
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => {
                setActiveView('estate');
                setTimeout(() => scrollToSection('spaces'), 20);
              }}
              className="hover:text-[#1C1C1A] cursor-pointer"
            >
              Spaces
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveView('estate');
                setTimeout(() => scrollToSection('celebrations'), 20);
              }}
              className="hover:text-[#1C1C1A] cursor-pointer"
            >
              Celebrations
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveView('estate');
                setTimeout(() => scrollToSection('reserve'), 20);
              }}
              className="hover:text-[#1C1C1A] cursor-pointer"
            >
              Reserve
            </button>
            <span>© {new Date().getFullYear()} Briarwood Estate</span>
          </div>
        </div>
      </footer>

      <AuthModal
        isOpen={authModalOpen}
        authConfig={authConfig}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />
    </div>
  );
}
