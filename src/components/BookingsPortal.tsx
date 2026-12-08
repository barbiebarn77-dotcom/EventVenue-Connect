import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Trash2 } from 'lucide-react';
import type {
  AuthConfigResponse,
  BookingRecord,
  BookingStatus,
  PublicUser,
} from '../shared/types.ts';

interface BookingsPortalProps {
  user: PublicUser | null;
  authToken: string | null;
  authConfig: AuthConfigResponse | null;
  bookings: BookingRecord[];
  loading: boolean;
  onOpenAuth: () => void;
  onUserUpdated: (token: string, user: PublicUser) => void;
  onBookingUpdated: (booking: BookingRecord) => void;
  onBookingDeleted: (bookingId: string) => void;
  onBackToEstate: () => void;
}

const STATUS_LABELS: Record<BookingStatus, string> = {
  pending: 'Pending Review',
  tour_scheduled: 'Tour Scheduled',
  confirmed: 'Confirmed',
  cancelled: 'Cancelled',
  declined: 'Declined',
};

const EVENT_LABELS: Record<BookingRecord['eventType'], string> = {
  wedding: 'Wedding',
  baptism: 'Baptism',
  birthday_debut: 'Birthday / Debut',
  anniversary: 'Anniversary',
  corporate_gala: 'Corporate Gala',
  private_dinner: 'Private Dinner',
};

export function BookingsPortal({
  user,
  authToken,
  authConfig,
  bookings,
  loading,
  onOpenAuth,
  onUserUpdated,
  onBookingUpdated,
  onBookingDeleted,
  onBackToEstate,
}: BookingsPortalProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editGuests, setEditGuests] = useState<number>(50);
  const [editNotes, setEditNotes] = useState('');
  const [adminPasscode, setAdminPasscode] = useState('');
  const [showAdminClaim, setShowAdminClaim] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  if (!user || !authToken) {
    return (
      <section className="max-w-[900px] mx-auto px-6 py-20 text-center">
        <p className="text-xs font-medium text-[#8C6D46] mb-2">Client Portal</p>
        <h1 className="font-display text-4xl font-semibold text-[#1C1C1A] mb-4">
          Sign in to view and manage your reservations
        </h1>
        <p className="text-sm text-[#4A4A46] max-w-md mx-auto mb-8 leading-relaxed">
          Access saved wedding, baptism, and private event requests using your email
          account or Google Sign-In.
        </p>
        <div className="flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-6 py-3 text-sm font-medium bg-[#1F3A2E] text-[#FAF9F6] rounded-md hover:bg-[#172C22] transition-colors cursor-pointer"
          >
            Sign In or Continue with Google
          </button>
          <button
            type="button"
            onClick={onBackToEstate}
            className="px-5 py-3 text-sm font-medium border border-[#D4CFC4] text-[#1C1C1A] rounded-md hover:border-[#1C1C1A] transition-colors cursor-pointer"
          >
            Return to Estate
          </button>
        </div>
      </section>
    );
  }

  async function handleStatusChange(bookingId: string, status: BookingStatus) {
    setError('');
    setFeedback('');
    try {
      const res = await fetch(`/api/bookings/${encodeURIComponent(bookingId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ status }),
      });
      const data = (await res.json()) as { booking?: BookingRecord; error?: string };
      if (!res.ok || !data.booking) {
        setError(data.error || 'Could not update reservation status.');
        return;
      }
      onBookingUpdated(data.booking);
      setFeedback(`Updated status to ${STATUS_LABELS[data.booking.status]}.`);
    } catch {
      setError('Network error while updating status.');
    }
  }

  async function handleSaveEdit(e: FormEvent, bookingId: string) {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      const res = await fetch(`/api/bookings/${encodeURIComponent(bookingId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ guestCount: editGuests, notes: editNotes }),
      });
      const data = (await res.json()) as { booking?: BookingRecord; error?: string };
      if (!res.ok || !data.booking) {
        setError(data.error || 'Could not update reservation details.');
        return;
      }
      onBookingUpdated(data.booking);
      setEditingId(null);
      setFeedback('Reservation details saved.');
    } catch {
      setError('Network error while updating reservation.');
    }
  }

  async function handleDelete(bookingId: string) {
    setError('');
    setFeedback('');
    try {
      const res = await fetch(`/api/bookings/${encodeURIComponent(bookingId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error || 'Could not remove reservation.');
        return;
      }
      onBookingDeleted(bookingId);
      setFeedback('Reservation removed.');
    } catch {
      setError('Network error while removing reservation.');
    }
  }

  async function handleClaimCoordinator(e: FormEvent) {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      const res = await fetch('/api/auth/admin-claim', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ passcode: adminPasscode }),
      });
      const data = (await res.json()) as {
        token?: string;
        user?: PublicUser;
        error?: string;
      };
      if (!res.ok || !data.token || !data.user) {
        setError(data.error || 'Could not unlock coordinator access.');
        return;
      }
      onUserUpdated(data.token, data.user);
      setShowAdminClaim(false);
      setAdminPasscode('');
      setFeedback('Coordinator access enabled for this account.');
    } catch {
      setError('Network error while claiming coordinator access.');
    }
  }

  return (
    <section className="max-w-[1100px] mx-auto px-6 py-12 lg:py-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#E4E0D8]">
        <div>
          <p className="text-xs font-medium text-[#8C6D46] mb-1">
            {user.role === 'admin' ? 'Estate Coordinator Desk' : 'Client Reservations'}
          </p>
          <h1 className="font-display text-3xl lg:text-4xl font-semibold text-[#1C1C1A]">
            {user.fullName}
          </h1>
          <p className="text-xs text-[#4A4A46] mt-1">
            {user.email} · Signed in via{' '}
            {user.authProvider === 'google' ? 'Google' : 'Email'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {user.role !== 'admin' && authConfig?.adminClaimAvailable && (
            <button
              type="button"
              onClick={() => setShowAdminClaim((v) => !v)}
              className="px-3.5 py-2 text-xs font-medium border border-[#D4CFC4] text-[#4A4A46] hover:text-[#1C1C1A] rounded-md cursor-pointer"
            >
              Coordinator Access
            </button>
          )}
          <button
            type="button"
            onClick={onBackToEstate}
            className="px-4 py-2 text-xs font-medium bg-[#1F3A2E] text-[#FAF9F6] rounded-md hover:bg-[#172C22] transition-colors cursor-pointer"
          >
            New Reservation
          </button>
        </div>
      </div>

      {showAdminClaim && user.role !== 'admin' && (
        <form
          onSubmit={handleClaimCoordinator}
          className="mt-6 p-5 bg-[#F2F0EB] border border-[#E4E0D8] rounded-lg flex flex-col sm:flex-row sm:items-end gap-4"
        >
          <div className="flex-1">
            <label
              htmlFor="admin-claim-code"
              className="block text-xs font-medium text-[#1C1C1A] mb-1"
            >
              Coordinator Access Code (leave empty if claiming first coordinator seat)
            </label>
            <input
              id="admin-claim-code"
              type="password"
              value={adminPasscode}
              onChange={(e) => setAdminPasscode(e.target.value)}
              placeholder="Enter ADMIN_ACCESS_CODE if configured"
              className="w-full px-3 py-2 text-sm bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#1F3A2E]"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium bg-[#1F3A2E] text-[#FAF9F6] rounded-md hover:bg-[#172C22] cursor-pointer whitespace-nowrap"
          >
            Unlock Coordinator View
          </button>
        </form>
      )}

      {error && (
        <div
          role="alert"
          className="mt-6 p-3 rounded-md bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="mt-6 p-3 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-start gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{feedback}</span>
        </div>
      )}

      <div className="mt-8">
        {loading ? (
          <p className="text-sm text-[#4A4A46] py-12 text-center">
            Loading reservations...
          </p>
        ) : bookings.length === 0 ? (
          <div className="py-16 text-center bg-white border border-[#E4E0D8] rounded-lg px-6">
            <h2 className="font-display text-2xl font-semibold text-[#1C1C1A] mb-2">
              No reservations on file yet
            </h2>
            <p className="text-sm text-[#4A4A46] mb-6">
              Choose an estate space and date to submit your first wedding, baptism, or
              private event inquiry.
            </p>
            <button
              type="button"
              onClick={onBackToEstate}
              className="px-5 py-2.5 text-xs font-medium bg-[#1F3A2E] text-[#FAF9F6] rounded-md hover:bg-[#172C22] cursor-pointer"
            >
              Browse Spaces &amp; Availability
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {bookings.map((booking) => {
              const isEditing = editingId === booking.id;

              return (
                <article
                  key={booking.id}
                  className="bg-white border border-[#E4E0D8] rounded-lg p-6"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A4A46] tabular-nums mb-1.5">
                        <span>{EVENT_LABELS[booking.eventType]}</span>
                        <span aria-hidden="true">·</span>
                        <span>{booking.venueName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{booking.eventDate}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">
                          {booking.timeSlot.replace('_', ' ')}
                        </span>
                      </div>

                      <h2 className="font-display text-2xl font-semibold text-[#1C1C1A]">
                        {booking.eventTitle}
                      </h2>

                      <p className="text-xs text-[#4A4A46] mt-1 tabular-nums">
                        {booking.guestCount} Guests · Estimated $
                        {booking.estimatedTotalUsd.toLocaleString()} · Contact{' '}
                        {booking.contactPhone}
                        {user.role === 'admin' && ` · Client: ${booking.clientName} (${booking.clientEmail})`}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <span className="text-xs font-medium text-[#1F3A2E]">
                        Status: {STATUS_LABELS[booking.status]}
                      </span>

                      {user.role === 'admin' ? (
                        <select
                          aria-label={`Change status for ${booking.eventTitle}`}
                          value={booking.status}
                          onChange={(e) =>
                            handleStatusChange(
                              booking.id,
                              e.target.value as BookingStatus
                            )
                          }
                          className="px-2.5 py-1.5 text-xs bg-[#FAF9F6] border border-[#D4CFC4] rounded-md"
                        >
                          <option value="pending">Pending Review</option>
                          <option value="tour_scheduled">Tour Scheduled</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="declined">Declined</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      ) : (
                        booking.status !== 'cancelled' && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(isEditing ? null : booking.id);
                              setEditGuests(booking.guestCount);
                              setEditNotes(booking.notes);
                            }}
                            className="px-3 py-1.5 text-xs font-medium border border-[#D4CFC4] rounded-md hover:border-[#1C1C1A] cursor-pointer"
                          >
                            {isEditing ? 'Close' : 'Edit Details'}
                          </button>
                        )
                      )}

                      <button
                        type="button"
                        onClick={() => handleDelete(booking.id)}
                        aria-label={`Delete ${booking.eventTitle}`}
                        className="p-2 text-[#4A4A46] hover:text-red-700 rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {booking.notes && !isEditing && (
                    <p className="mt-4 pt-4 border-t border-[#E4E0D8] text-xs text-[#4A4A46] leading-relaxed">
                      {booking.notes}
                    </p>
                  )}

                  {isEditing && (
                    <form
                      onSubmit={(e) => handleSaveEdit(e, booking.id)}
                      className="mt-5 pt-5 border-t border-[#E4E0D8] grid grid-cols-1 sm:grid-cols-12 gap-4 items-end"
                    >
                      <div className="sm:col-span-3">
                        <label className="block text-xs font-medium text-[#1C1C1A] mb-1">
                          Guest Count
                        </label>
                        <input
                          type="number"
                          min={10}
                          max={240}
                          value={editGuests}
                          onChange={(e) => setEditGuests(Number(e.target.value))}
                          className="w-full px-3 py-2 text-sm border border-[#D4CFC4] rounded-md tabular-nums"
                        />
                      </div>
                      <div className="sm:col-span-6">
                        <label className="block text-xs font-medium text-[#1C1C1A] mb-1">
                          Notes
                        </label>
                        <input
                          type="text"
                          value={editNotes}
                          onChange={(e) => setEditNotes(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-[#D4CFC4] rounded-md"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <button
                          type="submit"
                          className="w-full py-2 px-4 text-xs font-medium bg-[#1F3A2E] text-[#FAF9F6] rounded-md hover:bg-[#172C22] cursor-pointer"
                        >
                          Save Changes
                        </button>
                      </div>
                    </form>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
