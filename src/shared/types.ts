export type UserRole = 'client' | 'admin';
export type AuthProvider = 'credentials' | 'google';

export interface PublicUser {
  id: string;
  email: string;
  fullName: string;
  authProvider: AuthProvider;
  avatarUrl?: string;
  role: UserRole;
  createdAt: string;
}

export interface StoredUser extends PublicUser {
  passwordHash?: string;
  googleSub?: string;
  updatedAt: string;
}

export type EventCategory =
  | 'wedding'
  | 'baptism'
  | 'birthday_debut'
  | 'anniversary'
  | 'corporate_gala'
  | 'private_dinner';

export type TimeSlot = 'morning' | 'afternoon' | 'evening' | 'full_day';

export type PackageTier = 'estate_only' | 'signature_hosted' | 'bespoke_full';

export type BookingStatus =
  | 'pending'
  | 'tour_scheduled'
  | 'confirmed'
  | 'cancelled'
  | 'declined';

export interface VenueSpace {
  id: string;
  name: string;
  tagline: string;
  description: string;
  minCapacity: number;
  maxCapacity: number;
  settingType: string;
  baseRateUsd: number;
  dimensions: string;
  imageUrl: string;
  recommendedFor: EventCategory[];
  amenities: string[];
}

export interface CelebrationPackage {
  id: PackageTier;
  name: string;
  subtitle: string;
  multiplier: number;
  flatAdditionUsd: number;
  inclusions: string[];
}

export interface BookingRecord {
  id: string;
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
  status: BookingStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AuthConfigResponse {
  googleConfigured: boolean;
  databaseMode: 'postgresql' | 'local-store';
  adminClaimAvailable: boolean;
}
