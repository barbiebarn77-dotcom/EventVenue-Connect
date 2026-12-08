import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  hashPassword,
  isValidEmail,
  requireAuth,
  sanitizeText,
  signSessionToken,
  timingSafeSecretMatch,
  verifyPassword,
  type AuthenticatedRequest,
} from './src/server/auth.ts';
import { CELEBRATION_PACKAGES, VENUE_SPACES, calculateEstimatedTotal } from './src/server/data/venues.ts';
import { createDatabaseRepository, toPublicUser } from './src/server/db/adapter.ts';
import type { BookingStatus, EventCategory, PackageTier, TimeSlot } from './src/shared/types.ts';

const EVENT_CATEGORIES: EventCategory[] = [
  'wedding',
  'baptism',
  'birthday_debut',
  'anniversary',
  'corporate_gala',
  'private_dinner',
];
const TIME_SLOTS: TimeSlot[] = ['morning', 'afternoon', 'evening', 'full_day'];
const PACKAGE_TIERS: PackageTier[] = ['estate_only', 'signature_hosted', 'bespoke_full'];
const BOOKING_STATUSES: BookingStatus[] = [
  'pending',
  'tour_scheduled',
  'confirmed',
  'cancelled',
  'declined',
];

const oauthStateStore = new Map<string, number>();

function isGoogleConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

function getAppBaseUrl(req: express.Request): string {
  if (process.env.APP_URL && process.env.APP_URL.startsWith('http')) {
    return process.env.APP_URL.replace(/\/+$/, '');
  }
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
  const host = (req.headers['x-forwarded-host'] as string) || req.get('host') || 'localhost:3000';
  return `${proto}://${host}`;
}

async function startServer() {
  const app = express();
  const db = createDatabaseRepository();

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, databaseMode: db.mode });
  });

  app.get('/api/venues', (_req, res) => {
    res.json({
      venues: VENUE_SPACES,
      packages: CELEBRATION_PACKAGES,
    });
  });

  app.get('/api/availability', async (req, res) => {
    const date = sanitizeText(req.query.date, 20);
    const venueId = sanitizeText(req.query.venueId, 64) || undefined;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      res.status(400).json({ error: 'Valid YYYY-MM-DD date is required.' });
      return;
    }
    const occupied = await db.listBookedSlotsForDate(date, venueId);
    res.json({ date, occupied });
  });

  app.get('/api/auth/config', async (_req, res) => {
    const hasAdmin = await db.hasAnyAdmin();
    const adminPasscodeConfigured = Boolean(process.env.ADMIN_ACCESS_CODE);
    res.json({
      googleConfigured: isGoogleConfigured(),
      databaseMode: db.mode,
      adminClaimAvailable: !hasAdmin || adminPasscodeConfigured,
      adminPasscodeRequired: adminPasscodeConfigured,
    });
  });

  app.post('/api/auth/register', async (req, res) => {
    const fullName = sanitizeText(req.body?.fullName, 120);
    const email = sanitizeText(req.body?.email, 254).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (fullName.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }

    const existing = await db.findUserByEmail(email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const user = await db.createUser({
      email,
      fullName,
      passwordHash: hashPassword(password),
      authProvider: 'credentials',
      role: 'client',
    });

    const token = signSessionToken({ userId: user.id, email: user.email, role: user.role });
    res.status(201).json({ token, user: toPublicUser(user) });
  });

  app.post('/api/auth/login', async (req, res) => {
    const email = sanitizeText(req.body?.email, 254).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = await db.findUserByEmail(email);
    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signSessionToken({ userId: user.id, email: user.email, role: user.role });
    res.json({ token, user: toPublicUser(user) });
  });

  app.get('/api/auth/google/url', (req, res) => {
    if (!isGoogleConfigured()) {
      res.status(503).json({ error: 'Google OAuth credentials are not configured yet.' });
      return;
    }

    const state = crypto.randomBytes(24).toString('hex');
    oauthStateStore.set(state, Date.now() + 10 * 60 * 1000);

    const redirectUri = `${getAppBaseUrl(req)}/api/auth/google/callback`;
    const params = new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID as string,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      prompt: 'select_account',
    });

    res.json({ url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}` });
  });

  app.get('/api/auth/google/callback', async (req, res) => {
    if (!isGoogleConfigured()) {
      res.status(503).send('Google OAuth is not configured.');
      return;
    }
    const code = sanitizeText(req.query.code, 1024);
    const state = sanitizeText(req.query.state, 128);
    const expiresAt = oauthStateStore.get(state);
    oauthStateStore.delete(state);

    if (!code || !state || !expiresAt || expiresAt < Date.now()) {
      res.status(400).send('Invalid or expired Google OAuth state.');
      return;
    }

    try {
      const redirectUri = `${getAppBaseUrl(req)}/api/auth/google/callback`;
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: process.env.GOOGLE_CLIENT_ID as string,
          client_secret: process.env.GOOGLE_CLIENT_SECRET as string,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      });
      if (!tokenRes.ok) {
        res.status(502).send('Failed to exchange Google authorization code.');
        return;
      }

      const tokenJson = (await tokenRes.json()) as { access_token?: string };
      if (!tokenJson.access_token) {
        res.status(502).send('Google token missing access_token.');
        return;
      }

      const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
      });
      if (!profileRes.ok) {
        res.status(502).send('Failed to fetch Google user profile.');
        return;
      }

      const profile = (await profileRes.json()) as {
        sub?: string;
        email?: string;
        name?: string;
        picture?: string;
        email_verified?: boolean;
      };
      if (!profile.sub || !profile.email || !profile.email_verified) {
        res.status(400).send('Verified Google email account is required.');
        return;
      }

      const email = profile.email.toLowerCase();
      let user =
        (await db.findUserByGoogleSub(profile.sub)) ?? (await db.findUserByEmail(email));

      if (!user) {
        user = await db.createUser({
          email,
          fullName: profile.name || email.split('@')[0],
          authProvider: 'google',
          googleSub: profile.sub,
          avatarUrl: profile.picture,
          role: 'client',
        });
      } else if (!user.googleSub) {
        user = (await db.linkGoogleAccount(user.id, profile.sub, profile.picture)) ?? user;
      }

      const sessionToken = signSessionToken({
        userId: user.id,
        email: user.email,
        role: user.role,
      });

      // Short-lived one-time fragment handoff so same-frame SPA captures token into memory
      res.redirect(`/#google_session=${encodeURIComponent(sessionToken)}`);
    } catch {
      res.status(500).send('Unable to complete Google sign-in.');
    }
  });

  // Non-production preview Google sign-in when GOOGLE_CLIENT_ID is not yet configured
  app.post('/api/auth/google/preview', async (req, res) => {
    if (isGoogleConfigured() || process.env.NODE_ENV === 'production') {
      res.status(403).json({ error: 'Preview Google login is disabled when OAuth or production is active.' });
      return;
    }

    const email = sanitizeText(req.body?.email, 254).toLowerCase();
    const fullName = sanitizeText(req.body?.fullName, 120);
    if (!isValidEmail(email) || fullName.length < 2) {
      res.status(400).json({ error: 'Valid Google email and name are required.' });
      return;
    }

    const googleSub = `preview-google-${crypto.createHash('sha256').update(email).digest('hex').slice(0, 16)}`;
    let user = (await db.findUserByGoogleSub(googleSub)) ?? (await db.findUserByEmail(email));
    if (!user) {
      user = await db.createUser({
        email,
        fullName,
        authProvider: 'google',
        googleSub,
        role: 'client',
      });
    }

    const token = signSessionToken({ userId: user.id, email: user.email, role: user.role });
    res.json({ token, user: toPublicUser(user) });
  });

  app.get('/api/auth/me', requireAuth, async (req: AuthenticatedRequest, res) => {
    const user = await db.findUserById(req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json({ user: toPublicUser(user) });
  });

  app.post('/api/auth/admin-claim', requireAuth, async (req: AuthenticatedRequest, res) => {
    const user = await db.findUserById(req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }

    const configuredCode = process.env.ADMIN_ACCESS_CODE;
    const submittedCode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    const hasAdmin = await db.hasAnyAdmin();

    if (configuredCode) {
      if (!submittedCode || !timingSafeSecretMatch(submittedCode, configuredCode)) {
        res.status(403).json({ error: 'Invalid coordinator access code.' });
        return;
      }
    } else if (hasAdmin) {
      res.status(403).json({ error: 'Coordinator role has already been claimed.' });
      return;
    }

    const updated = await db.updateUserRole(user.id, 'admin');
    if (!updated) {
      res.status(500).json({ error: 'Could not update role.' });
      return;
    }

    const token = signSessionToken({ userId: updated.id, email: updated.email, role: updated.role });
    res.json({ token, user: toPublicUser(updated) });
  });

  app.get('/api/bookings', requireAuth, async (req: AuthenticatedRequest, res) => {
    const user = await db.findUserById(req.auth!.userId);
    if (!user) {
      res.status(401).json({ error: 'User not found.' });
      return;
    }
    const bookings =
      user.role === 'admin'
        ? await db.listAllBookings()
        : await db.listBookingsByUser(user.id);
    res.json({ bookings });
  });

  app.post('/api/bookings', requireAuth, async (req: AuthenticatedRequest, res) => {
    const user = await db.findUserById(req.auth!.userId);
    if (!user) {
      res.status(401).json({ error: 'User not found.' });
      return;
    }

    const venueId = sanitizeText(req.body?.venueId, 64);
    const venue = VENUE_SPACES.find((v) => v.id === venueId);
    if (!venue) {
      res.status(400).json({ error: 'Please select a valid estate space.' });
      return;
    }

    const eventType = sanitizeText(req.body?.eventType, 40) as EventCategory;
    if (!EVENT_CATEGORIES.includes(eventType)) {
      res.status(400).json({ error: 'Please select a valid celebration type.' });
      return;
    }

    const timeSlot = sanitizeText(req.body?.timeSlot, 20) as TimeSlot;
    if (!TIME_SLOTS.includes(timeSlot)) {
      res.status(400).json({ error: 'Please select a valid time session.' });
      return;
    }

    const packageTier = sanitizeText(req.body?.packageTier, 32) as PackageTier;
    if (!PACKAGE_TIERS.includes(packageTier)) {
      res.status(400).json({ error: 'Please select a valid celebration package.' });
      return;
    }

    const eventDate = sanitizeText(req.body?.eventDate, 20);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) {
      res.status(400).json({ error: 'Please select a valid event date.' });
      return;
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    if (eventDate < todayStr) {
      res.status(400).json({ error: 'Event date must be today or in the future.' });
      return;
    }

    const guestCount = Number(req.body?.guestCount);
    if (
      !Number.isInteger(guestCount) ||
      guestCount < venue.minCapacity ||
      guestCount > venue.maxCapacity
    ) {
      res.status(400).json({
        error: `${venue.name} accommodates between ${venue.minCapacity} and ${venue.maxCapacity} guests.`,
      });
      return;
    }

    const eventTitle = sanitizeText(req.body?.eventTitle, 140);
    if (eventTitle.length < 3) {
      res.status(400).json({ error: 'Please provide a celebration title (at least 3 characters).' });
      return;
    }

    const contactPhone = sanitizeText(req.body?.contactPhone, 40);
    if (contactPhone.length < 7) {
      res.status(400).json({ error: 'Please provide a valid contact phone number.' });
      return;
    }

    const notes = sanitizeText(req.body?.notes, 1000);

    const hasConflict = await db.hasDateConflict(venue.id, eventDate, timeSlot);
    if (hasConflict) {
      res.status(409).json({
        error: `${venue.name} is already reserved for that date and session. Please choose another date or space.`,
      });
      return;
    }

    const estimatedTotalUsd = calculateEstimatedTotal(venue.id, packageTier, timeSlot, guestCount);

    const booking = await db.createBooking({
      userId: user.id,
      clientName: user.fullName,
      clientEmail: user.email,
      venueId: venue.id,
      venueName: venue.name,
      eventType,
      eventTitle,
      eventDate,
      timeSlot,
      guestCount,
      packageTier,
      estimatedTotalUsd,
      contactPhone,
      notes,
    });

    res.status(201).json({ booking });
  });

  app.patch('/api/bookings/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    const id = sanitizeText(req.params.id, 64);
    const existing = await db.findBookingById(id);
    if (!existing) {
      res.status(404).json({ error: 'Reservation not found.' });
      return;
    }

    const user = await db.findUserById(req.auth!.userId);
    if (!user) {
      res.status(401).json({ error: 'User not found.' });
      return;
    }

    const isAdmin = user.role === 'admin';
    const isOwner = existing.userId === user.id;
    if (!isAdmin && !isOwner) {
      res.status(403).json({ error: 'Not authorized to modify this reservation.' });
      return;
    }

    const patch: { guestCount?: number; notes?: string; status?: BookingStatus } = {};

    if (req.body?.guestCount !== undefined) {
      const venue = VENUE_SPACES.find((v) => v.id === existing.venueId);
      const count = Number(req.body.guestCount);
      if (
        !venue ||
        !Number.isInteger(count) ||
        count < venue.minCapacity ||
        count > venue.maxCapacity
      ) {
        res.status(400).json({ error: 'Guest count is outside venue capacity.' });
        return;
      }
      patch.guestCount = count;
    }

    if (req.body?.notes !== undefined) {
      patch.notes = sanitizeText(req.body.notes, 1000);
    }

    if (req.body?.status !== undefined) {
      const nextStatus = sanitizeText(req.body.status, 32) as BookingStatus;
      if (!BOOKING_STATUSES.includes(nextStatus)) {
        res.status(400).json({ error: 'Invalid status value.' });
        return;
      }
      if (!isAdmin && nextStatus !== 'cancelled') {
        res.status(403).json({ error: 'Only estate coordinators can confirm or schedule tours.' });
        return;
      }
      patch.status = nextStatus;
    }

    const updated = await db.updateBooking(id, patch);
    res.json({ booking: updated });
  });

  app.delete('/api/bookings/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    const id = sanitizeText(req.params.id, 64);
    const existing = await db.findBookingById(id);
    if (!existing) {
      res.status(404).json({ error: 'Reservation not found.' });
      return;
    }

    const user = await db.findUserById(req.auth!.userId);
    if (!user) {
      res.status(401).json({ error: 'User not found.' });
      return;
    }

    if (user.role !== 'admin' && existing.userId !== user.id) {
      res.status(403).json({ error: 'Not authorized to delete this reservation.' });
      return;
    }

    await db.deleteBooking(id);
    res.json({ ok: true });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Briarwood Estate server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
