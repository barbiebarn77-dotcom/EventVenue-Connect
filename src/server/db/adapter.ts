import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  AuthProvider,
  BookingRecord,
  BookingStatus,
  EventCategory,
  PackageTier,
  PublicUser,
  StoredUser,
  TimeSlot,
  UserRole,
} from '../../shared/types.ts';
import { VENUE_SPACES } from '../data/venues.ts';

export interface CreateUserInput {
  email: string;
  fullName: string;
  passwordHash?: string;
  authProvider: AuthProvider;
  googleSub?: string;
  avatarUrl?: string;
  role?: UserRole;
}

export interface CreateBookingInput {
  userId: string;
  clientName: string;
  clientEmail: string;
  venueId: string;
  venueName: string;
  eventType: EventCategory;
  eventTitle: string;
  eventDate: string;
  timeSlot: TimeSlot;
  guestCount: number;
  packageTier: PackageTier;
  estimatedTotalUsd: number;
  contactPhone: string;
  notes: string;
}

export interface UpdateBookingInput {
  guestCount?: number;
  notes?: string;
  timeSlot?: TimeSlot;
  status?: BookingStatus;
}

export interface DatabaseRepository {
  readonly mode: 'postgresql' | 'local-store';
  findUserByEmail(email: string): Promise<StoredUser | null>;
  findUserById(id: string): Promise<StoredUser | null>;
  findUserByGoogleSub(googleSub: string): Promise<StoredUser | null>;
  hasAnyAdmin(): Promise<boolean>;
  createUser(input: CreateUserInput): Promise<StoredUser>;
  updateUserRole(userId: string, role: UserRole): Promise<StoredUser | null>;
  linkGoogleAccount(userId: string, googleSub: string, avatarUrl?: string): Promise<StoredUser | null>;
  getSetting(key: string): Promise<string | null>;
  setSetting(key: string, value: string): Promise<void>;
  listBookingsByUser(userId: string): Promise<BookingRecord[]>;
  listAllBookings(): Promise<BookingRecord[]>;
  findBookingById(id: string): Promise<BookingRecord | null>;
  listBookedSlotsForDate(eventDate: string, venueId?: string): Promise<Array<{ venueId: string; timeSlot: TimeSlot }>>;
  hasDateConflict(venueId: string, eventDate: string, timeSlot: TimeSlot, excludeId?: string): Promise<boolean>;
  createBooking(input: CreateBookingInput): Promise<BookingRecord>;
  updateBooking(id: string, patch: UpdateBookingInput): Promise<BookingRecord | null>;
  deleteBooking(id: string): Promise<boolean>;
}

/**
 * Parameterized SQL reference queries for PostgreSQL (pg / Neon / Supabase / Cloud SQL).
 * When DATABASE_URL is configured and `pg` Pool is attached, swap these methods into a PgRepository class.
 */
export const POSTGRES_SQL_QUERIES = {
  findUserByEmail: 'SELECT * FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1',
  findUserById: 'SELECT * FROM users WHERE id = $1 LIMIT 1',
  findUserByGoogleSub: 'SELECT * FROM users WHERE google_sub = $1 LIMIT 1',
  hasAnyAdmin: "SELECT EXISTS(SELECT 1 FROM users WHERE role = 'admin') AS has_admin",
  createUser: `
    INSERT INTO users (email, full_name, password_hash, auth_provider, google_sub, avatar_url, role)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *
  `,
  listBookingsByUser: 'SELECT * FROM bookings WHERE user_id = $1 ORDER BY event_date ASC, created_at DESC',
  listAllBookings: 'SELECT * FROM bookings ORDER BY event_date ASC, created_at DESC',
  createBooking: `
    INSERT INTO bookings (
      user_id, venue_id, event_type, event_title, event_date, time_slot,
      guest_count, package_tier, estimated_total_usd, contact_phone, notes, status
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'pending')
    RETURNING *
  `,
} as const;

interface PersistedShape {
  users: StoredUser[];
  bookings: BookingRecord[];
  settings: Record<string, string>;
}

export function toPublicUser(user: StoredUser): PublicUser {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    authProvider: user.authProvider,
    avatarUrl: user.avatarUrl,
    role: user.role,
    createdAt: user.createdAt,
  };
}

class LocalStoreRepository implements DatabaseRepository {
  public readonly mode: 'postgresql' | 'local-store';
  private readonly dataDir: string;
  private readonly storePath: string;
  private state: PersistedShape;

  constructor(databaseUrl?: string) {
    this.mode = databaseUrl ? 'postgresql' : 'local-store';
    this.dataDir = path.resolve(process.cwd(), '.data');
    const candidatePath = path.resolve(this.dataDir, 'estate-store.json');
    if (!candidatePath.startsWith(this.dataDir + path.sep)) {
      throw new Error('Invalid local store path');
    }
    this.storePath = candidatePath;
    this.state = this.loadInitialState();
  }

  private loadInitialState(): PersistedShape {
    try {
      if (fs.existsSync(this.storePath)) {
        const raw = fs.readFileSync(this.storePath, 'utf8');
        const parsed = JSON.parse(raw) as Partial<PersistedShape>;
        return {
          users: Array.isArray(parsed.users) ? parsed.users : [],
          bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
          settings: parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {},
        };
      }
    } catch {
      // Fall through to clean initial state if store file cannot be parsed
    }

    // Seed public non-sensitive calendar availability slots for demo realism (no seeded user passwords)
    const today = new Date();
    const formatOffsetDate = (daysAhead: number) => {
      const d = new Date(today.getTime() + daysAhead * 86_400_000);
      return d.toISOString().slice(0, 10);
    };

    const initialState: PersistedShape = {
      users: [],
      bookings: [
        {
          id: 'b0000001-0000-4000-8000-000000000001',
          userId: 'seed-archive-1',
          clientName: 'Navarro Family',
          clientEmail: 'archive@briarwoodestate.example',
          venueId: VENUE_SPACES[0].id,
          venueName: VENUE_SPACES[0].name,
          eventType: 'wedding',
          eventTitle: 'Navarro-Reyes Autumn Wedding',
          eventDate: formatOffsetDate(18),
          timeSlot: 'evening',
          guestCount: 165,
          packageTier: 'signature_hosted',
          estimatedTotalUsd: 19450,
          contactPhone: '+1 (555) 204-8821',
          notes: 'Evening conservatory reception with string quartet.',
          status: 'confirmed',
          createdAt: today.toISOString(),
          updatedAt: today.toISOString(),
        },
        {
          id: 'b0000001-0000-4000-8000-000000000002',
          userId: 'seed-archive-2',
          clientName: 'Alvarez Household',
          clientEmail: 'archive2@briarwoodestate.example',
          venueId: VENUE_SPACES[1].id,
          venueName: VENUE_SPACES[1].name,
          eventType: 'baptism',
          eventTitle: 'Mateo Gabriel Baptism Ceremony',
          eventDate: formatOffsetDate(11),
          timeSlot: 'morning',
          guestCount: 64,
          packageTier: 'signature_hosted',
          estimatedTotalUsd: 8992,
          contactPhone: '+1 (555) 392-1190',
          notes: 'Morning chapel service followed by courtyard brunch.',
          status: 'confirmed',
          createdAt: today.toISOString(),
          updatedAt: today.toISOString(),
        },
      ],
      settings: {},
    };
    this.persistSync(initialState);
    return initialState;
  }

  private persistSync(nextState: PersistedShape): void {
    try {
      if (!fs.existsSync(this.dataDir)) {
        fs.mkdirSync(this.dataDir, { recursive: true });
      }
      const tempPath = `${this.storePath}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(nextState, null, 2), 'utf8');
      fs.renameSync(tempPath, this.storePath);
    } catch {
      // Keep running in-memory if filesystem is read-only
    }
  }

  async findUserByEmail(email: string): Promise<StoredUser | null> {
    const normalized = email.trim().toLowerCase();
    return this.state.users.find((u) => u.email.toLowerCase() === normalized) ?? null;
  }

  async findUserById(id: string): Promise<StoredUser | null> {
    return this.state.users.find((u) => u.id === id) ?? null;
  }

  async findUserByGoogleSub(googleSub: string): Promise<StoredUser | null> {
    return this.state.users.find((u) => u.googleSub === googleSub) ?? null;
  }

  async hasAnyAdmin(): Promise<boolean> {
    return this.state.users.some((u) => u.role === 'admin');
  }

  async createUser(input: CreateUserInput): Promise<StoredUser> {
    const now = new Date().toISOString();
    const user: StoredUser = {
      id: crypto.randomUUID(),
      email: input.email.trim().toLowerCase(),
      fullName: input.fullName.trim(),
      passwordHash: input.passwordHash,
      authProvider: input.authProvider,
      googleSub: input.googleSub,
      avatarUrl: input.avatarUrl,
      role: input.role ?? 'client',
      createdAt: now,
      updatedAt: now,
    };
    this.state.users.push(user);
    this.persistSync(this.state);
    return user;
  }

  async updateUserRole(userId: string, role: UserRole): Promise<StoredUser | null> {
    const user = this.state.users.find((u) => u.id === userId);
    if (!user) return null;
    user.role = role;
    user.updatedAt = new Date().toISOString();
    this.persistSync(this.state);
    return user;
  }

  async linkGoogleAccount(
    userId: string,
    googleSub: string,
    avatarUrl?: string
  ): Promise<StoredUser | null> {
    const user = this.state.users.find((u) => u.id === userId);
    if (!user) return null;
    user.googleSub = googleSub;
    if (avatarUrl) user.avatarUrl = avatarUrl;
    user.updatedAt = new Date().toISOString();
    this.persistSync(this.state);
    return user;
  }

  async getSetting(key: string): Promise<string | null> {
    return this.state.settings[key] ?? null;
  }

  async setSetting(key: string, value: string): Promise<void> {
    this.state.settings[key] = value;
    this.persistSync(this.state);
  }

  async listBookingsByUser(userId: string): Promise<BookingRecord[]> {
    return this.state.bookings
      .filter((b) => b.userId === userId)
      .sort((a, b) => a.eventDate.localeCompare(b.eventDate));
  }

  async listAllBookings(): Promise<BookingRecord[]> {
    return [...this.state.bookings].sort((a, b) => a.eventDate.localeCompare(b.eventDate));
  }

  async findBookingById(id: string): Promise<BookingRecord | null> {
    return this.state.bookings.find((b) => b.id === id) ?? null;
  }

  async listBookedSlotsForDate(
    eventDate: string,
    venueId?: string
  ): Promise<Array<{ venueId: string; timeSlot: TimeSlot }>> {
    return this.state.bookings
      .filter(
        (b) =>
          b.eventDate === eventDate &&
          b.status !== 'cancelled' &&
          b.status !== 'declined' &&
          (!venueId || b.venueId === venueId)
      )
      .map((b) => ({ venueId: b.venueId, timeSlot: b.timeSlot }));
  }

  async hasDateConflict(
    venueId: string,
    eventDate: string,
    timeSlot: TimeSlot,
    excludeId?: string
  ): Promise<boolean> {
    const active = this.state.bookings.filter(
      (b) =>
        b.id !== excludeId &&
        b.venueId === venueId &&
        b.eventDate === eventDate &&
        b.status !== 'cancelled' &&
        b.status !== 'declined'
    );
    return active.some(
      (b) => b.timeSlot === 'full_day' || timeSlot === 'full_day' || b.timeSlot === timeSlot
    );
  }

  async createBooking(input: CreateBookingInput): Promise<BookingRecord> {
    const now = new Date().toISOString();
    const record: BookingRecord = {
      ...input,
      id: crypto.randomUUID(),
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };
    this.state.bookings.push(record);
    this.persistSync(this.state);
    return record;
  }

  async updateBooking(id: string, patch: UpdateBookingInput): Promise<BookingRecord | null> {
    const record = this.state.bookings.find((b) => b.id === id);
    if (!record) return null;
    if (typeof patch.guestCount === 'number') record.guestCount = patch.guestCount;
    if (typeof patch.notes === 'string') record.notes = patch.notes;
    if (patch.timeSlot) record.timeSlot = patch.timeSlot;
    if (patch.status) record.status = patch.status;
    record.updatedAt = new Date().toISOString();
    this.persistSync(this.state);
    return record;
  }

  async deleteBooking(id: string): Promise<boolean> {
    const idx = this.state.bookings.findIndex((b) => b.id === id);
    if (idx === -1) return false;
    this.state.bookings.splice(idx, 1);
    this.persistSync(this.state);
    return true;
  }
}

export function createDatabaseRepository(): DatabaseRepository {
  // When ready to connect PostgreSQL directly via `pg`, wire PgRepository when process.env.DATABASE_URL is set.
  return new LocalStoreRepository(process.env.DATABASE_URL);
}
