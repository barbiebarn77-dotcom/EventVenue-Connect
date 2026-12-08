import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import type {
  BookingRecord,
  CelebrationPackage,
  EventCategory,
  PackageTier,
  PublicUser,
  TimeSlot,
  VenueSpace,
} from '../shared/types.ts';

interface BookingPlannerProps {
  venues: VenueSpace[];
  packages: CelebrationPackage[];
  selectedVenueId: string;
  selectedEventType: EventCategory;
  selectedPackageTier: PackageTier;
  user: PublicUser | null;
  authToken: string | null;
  onChangeVenue: (venueId: string) => void;
  onChangeEventType: (type: EventCategory) => void;
  onChangePackageTier: (tier: PackageTier) => void;
  onRequireAuth: () => void;
  onBookingCreated: (booking: BookingRecord) => void;
}

const EVENT_TYPE_OPTIONS: Array<{ value: EventCategory; label: string }> = [
  { value: 'wedding', label: 'Wedding Ceremony & Reception' },
  { value: 'baptism', label: 'Baptism / Christening' },
  { value: 'birthday_debut', label: 'Milestone Birthday / Debut' },
  { value: 'anniversary', label: 'Anniversary Celebration' },
  { value: 'corporate_gala', label: 'Corporate Gala or Retreat' },
  { value: 'private_dinner', label: 'Private Family Dinner' },
];

const SESSION_OPTIONS: Array<{ value: TimeSlot; label: string; hours: string }> = [
  { value: 'morning', label: 'Morning', hours: '8:30 AM – 1:30 PM' },
  { value: 'afternoon', label: 'Afternoon', hours: '1:30 PM – 5:30 PM' },
  { value: 'evening', label: 'Evening', hours: '5:30 PM – 11:00 PM' },
  { value: 'full_day', label: 'Full Day', hours: '9:00 AM – 11:00 PM' },
];

function getDefaultDate(): string {
  const date = new Date(Date.now() + 30 * 86_400_000);
  return date.toISOString().slice(0, 10);
}

export function BookingPlanner({
  venues,
  packages,
  selectedVenueId,
  selectedEventType,
  selectedPackageTier,
  user,
  authToken,
  onChangeVenue,
  onChangeEventType,
  onChangePackageTier,
  onRequireAuth,
  onBookingCreated,
}: BookingPlannerProps) {
  const activeVenue =
    venues.find((v) => v.id === selectedVenueId) ?? venues[0];

  const [eventDate, setEventDate] = useState(getDefaultDate);
  const [timeSlot, setTimeSlot] = useState<TimeSlot>('afternoon');
  const [guestCount, setGuestCount] = useState(80);
  const [eventTitle, setEventTitle] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [notes, setNotes] = useState('');

  const [occupiedSlots, setOccupiedSlots] = useState<TimeSlot[]>([]);
  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Keep guest count clamped to chosen venue bounds
  useEffect(() => {
    if (!activeVenue) return;
    setGuestCount((prev) =>
      Math.min(activeVenue.maxCapacity, Math.max(activeVenue.minCapacity, prev))
    );
  }, [activeVenue]);

  // Query live availability from backend
  useEffect(() => {
    if (!activeVenue || !/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) return;
    let cancelled = false;
    setCheckingAvailability(true);

    fetch(
      `/api/availability?date=${encodeURIComponent(eventDate)}&venueId=${encodeURIComponent(
        activeVenue.id
      )}`
    )
      .then((r) => r.json())
      .then((data: { occupied?: Array<{ venueId: string; timeSlot: TimeSlot }> }) => {
        if (!cancelled && Array.isArray(data.occupied)) {
          setOccupiedSlots(data.occupied.map((o) => o.timeSlot));
        }
      })
      .catch(() => {
        if (!cancelled) setOccupiedSlots([]);
      })
      .finally(() => {
        if (!cancelled) setCheckingAvailability(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeVenue, eventDate]);

  if (!activeVenue) return null;

  const activePkg =
    packages.find((p) => p.id === selectedPackageTier) ?? packages[0];
  const slotFactor = timeSlot === 'full_day' ? 1.35 : timeSlot === 'evening' ? 1.1 : 1;
  const cateringPerGuest =
    selectedPackageTier === 'estate_only'
      ? 0
      : selectedPackageTier === 'signature_hosted'
      ? 68
      : 115;
  const estimatedTotal = activePkg
    ? Math.round(
        activeVenue.baseRateUsd * slotFactor * activePkg.multiplier +
          activePkg.flatAdditionUsd +
          guestCount * cateringPerGuest
      )
    : activeVenue.baseRateUsd;

  function isSlotUnavailable(slot: TimeSlot): boolean {
    if (occupiedSlots.includes('full_day')) return true;
    if (slot === 'full_day' && occupiedSlots.length > 0) return true;
    return occupiedSlots.includes(slot);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (!user || !authToken) {
      onRequireAuth();
      return;
    }

    if (isSlotUnavailable(timeSlot)) {
      setError('This time session is already reserved for the selected date.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          venueId: activeVenue.id,
          eventType: selectedEventType,
          eventTitle,
          eventDate,
          timeSlot,
          guestCount,
          packageTier: selectedPackageTier,
          contactPhone,
          notes,
        }),
      });
      const data = (await res.json()) as {
        booking?: BookingRecord;
        error?: string;
      };

      if (!res.ok || !data.booking) {
        setError(data.error || 'Could not submit reservation inquiry.');
        return;
      }

      setSuccessMessage(
        `Reservation request saved for ${data.booking.eventDate}. Redirecting to your bookings.`
      );
      setEventTitle('');
      setNotes('');
      onBookingCreated(data.booking);
    } catch {
      setError('Network error while saving reservation.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="reserve" className="border-b border-[#E4E0D8]">
      <div className="max-w-[1200px] mx-auto px-6 py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left summary & transparent quote */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs font-medium text-[#8C6D46] mb-2">
                03. Date Check &amp; Reservation
              </p>
              <h2 className="font-display text-3xl lg:text-4xl font-semibold text-[#1C1C1A] tracking-tight mb-3">
                Reserve your date or request a private estate walk-through
              </h2>
              <p className="text-sm text-[#4A4A46] leading-relaxed">
                Select your space, celebration type, and preferred session to verify live
                calendar availability and submit a hold request.
              </p>
            </div>

            <div className="p-6 bg-[#F2F0EB] border border-[#E4E0D8] rounded-lg space-y-4">
              <div className="flex items-baseline justify-between gap-4 border-b border-[#E4E0D8] pb-3">
                <span className="text-xs text-[#4A4A46]">Selected Space</span>
                <span className="text-sm font-medium text-[#1C1C1A]">
                  {activeVenue.name}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-b border-[#E4E0D8] pb-3">
                <span className="text-xs text-[#4A4A46]">Hosting Tier</span>
                <span className="text-sm font-medium text-[#1C1C1A]">
                  {activePkg?.name}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-b border-[#E4E0D8] pb-3">
                <span className="text-xs text-[#4A4A46]">Guest Count</span>
                <span className="text-sm font-medium text-[#1C1C1A] tabular-nums">
                  {guestCount} Guests
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-4 pt-1">
                <span className="text-xs font-medium text-[#1C1C1A]">
                  Estimated Total
                </span>
                <span className="font-display text-3xl font-semibold text-[#1F3A2E] tabular-nums">
                  ${estimatedTotal.toLocaleString()}
                </span>
              </div>
              <p className="text-xs text-[#4A4A46] leading-relaxed">
                No payment is collected online. Submitting saves your inquiry directly to
                your client account for coordinator confirmation.
              </p>
            </div>
          </div>

          {/* Right interactive form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 bg-white border border-[#E4E0D8] rounded-lg p-6 sm:p-8 space-y-5"
          >
            {error && (
              <div
                role="alert"
                className="p-3 rounded-md bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {successMessage && (
              <div
                role="status"
                className="p-3 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-start gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{successMessage}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="booking-venue"
                  className="block text-xs font-medium text-[#1C1C1A] mb-1.5"
                >
                  Estate Space
                </label>
                <select
                  id="booking-venue"
                  value={activeVenue.id}
                  onChange={(e) => onChangeVenue(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#1F3A2E]"
                >
                  {venues.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.minCapacity}–{v.maxCapacity} guests)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="booking-event-type"
                  className="block text-xs font-medium text-[#1C1C1A] mb-1.5"
                >
                  Celebration Type
                </label>
                <select
                  id="booking-event-type"
                  value={selectedEventType}
                  onChange={(e) => onChangeEventType(e.target.value as EventCategory)}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#1F3A2E]"
                >
                  {EVENT_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="booking-title"
                  className="block text-xs font-medium text-[#1C1C1A] mb-1.5"
                >
                  Celebration Title
                </label>
                <input
                  id="booking-title"
                  type="text"
                  required
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  placeholder="e.g. Clara’s Baptism Luncheon"
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#1F3A2E]"
                />
              </div>

              <div>
                <label
                  htmlFor="booking-date"
                  className="block text-xs font-medium text-[#1C1C1A] mb-1.5"
                >
                  Preferred Date
                </label>
                <input
                  id="booking-date"
                  type="date"
                  required
                  min={new Date().toISOString().slice(0, 10)}
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#D4CFC4] rounded-md tabular-nums focus:outline-none focus:border-[#1F3A2E]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium text-[#1C1C1A]">
                  Time Session
                </span>
                <span className="text-xs text-[#4A4A46]">
                  {checkingAvailability ? 'Checking calendar...' : 'Live availability'}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {SESSION_OPTIONS.map((slot) => {
                  const unavailable = isSlotUnavailable(slot.value);
                  const active = timeSlot === slot.value;
                  return (
                    <button
                      key={slot.value}
                      type="button"
                      disabled={unavailable}
                      onClick={() => setTimeSlot(slot.value)}
                      className={`p-2.5 rounded-md border text-left transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                        active && !unavailable
                          ? 'border-[#1F3A2E] bg-[#1F3A2E] text-[#FAF9F6]'
                          : 'border-[#D4CFC4] bg-white text-[#1C1C1A] hover:border-[#1F3A2E]'
                      }`}
                    >
                      <div className="text-xs font-medium flex items-center justify-between gap-1">
                        <span>{slot.label}</span>
                        {unavailable && <span className="text-[11px]">Reserved</span>}
                      </div>
                      <div
                        className={`text-[11px] mt-0.5 tabular-nums ${
                          active && !unavailable ? 'text-[#EAE6DD]' : 'text-[#4A4A46]'
                        }`}
                      >
                        {slot.hours}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="booking-guests"
                  className="block text-xs font-medium text-[#1C1C1A] mb-1.5"
                >
                  Guests ({activeVenue.minCapacity}–{activeVenue.maxCapacity})
                </label>
                <input
                  id="booking-guests"
                  type="number"
                  required
                  min={activeVenue.minCapacity}
                  max={activeVenue.maxCapacity}
                  value={guestCount}
                  onChange={(e) => setGuestCount(Number(e.target.value))}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#D4CFC4] rounded-md tabular-nums focus:outline-none focus:border-[#1F3A2E]"
                />
              </div>

              <div>
                <label
                  htmlFor="booking-package"
                  className="block text-xs font-medium text-[#1C1C1A] mb-1.5"
                >
                  Hosting Tier
                </label>
                <select
                  id="booking-package"
                  value={selectedPackageTier}
                  onChange={(e) => onChangePackageTier(e.target.value as PackageTier)}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#1F3A2E]"
                >
                  {packages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="booking-phone"
                  className="block text-xs font-medium text-[#1C1C1A] mb-1.5"
                >
                  Contact Phone
                </label>
                <input
                  id="booking-phone"
                  type="tel"
                  required
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="(555) 234-5678"
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#D4CFC4] rounded-md tabular-nums focus:outline-none focus:border-[#1F3A2E]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="booking-notes"
                className="block text-xs font-medium text-[#1C1C1A] mb-1.5"
              >
                Ceremony &amp; Catering Notes
              </label>
              <textarea
                id="booking-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Share clergy needs, floral preferences, dietary notes, or preferred tour dates..."
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#1F3A2E]"
              />
            </div>

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-xs text-[#4A4A46]">
                {user
                  ? `Submitting as ${user.fullName} (${user.email})`
                  : 'Sign in with Email or Google to save your reservation.'}
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 text-sm font-medium bg-[#1F3A2E] text-[#FAF9F6] rounded-md hover:bg-[#172C22] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {submitting
                  ? 'Saving Request...'
                  : user
                  ? 'Submit Reservation Request'
                  : 'Sign In & Submit Request'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
