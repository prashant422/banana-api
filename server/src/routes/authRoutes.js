import crypto from 'node:crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import { ROLES, validateEmail, validatePassword, validateUsername } from '@shiva-banana/shared';
import { config } from '../config.js';
import { clearAuthCookie, optionalAuth, signAuthCookie } from '../middleware/auth.js';

function sanitizeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    email: row.email || null,
    avatarUrl: row.avatar_url || null,
    role: row.role,
    isGuest: Boolean(row.is_guest),
    createdAt: row.created_at
  };
}

export function createAuthRouter(db, authLimiter) {
  const router = Router();
  const googleClient = config.googleClientId ? new OAuth2Client(config.googleClientId) : null;

  router.get('/me', optionalAuth, async (req, res, next) => {
    try {
      if (!req.user) {
        return res.json({ user: null });
      }
      const row = await db.get('SELECT * FROM users WHERE id = ?', [req.user.id]);
      if (!row) {
        clearAuthCookie(res);
        return res.json({ user: null });
      }
      return res.json({ user: sanitizeUser(row) });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/register', authLimiter, async (req, res, next) => {
    try {
      const emailCheck = validateEmail(req.body?.email);
      if (!emailCheck.valid) return res.status(400).json({ error: emailCheck.error });

      const userCheck = validateUsername(req.body?.username);
      if (!userCheck.valid) return res.status(400).json({ error: userCheck.error });

      const passCheck = validatePassword(req.body?.password);
      if (!passCheck.valid) return res.status(400).json({ error: passCheck.error });

      const existing = await db.get('SELECT id FROM users WHERE email = ?', [emailCheck.value]);
      if (existing) {
        return res.status(409).json({ error: 'An account with this email already exists.' });
      }

      const passwordHash = await bcrypt.hash(req.body.password, config.bcryptSaltRounds);
      const userId = crypto.randomUUID();

      // First registered non-guest account can optionally become admin if email matches ADMIN_EMAIL, else player
      const role =
        process.env.ADMIN_EMAIL && process.env.ADMIN_EMAIL.toLowerCase() === emailCheck.value
          ? ROLES.ADMIN
          : ROLES.PLAYER;

      await db.run(
        `INSERT INTO users (id, username, email, password_hash, role, is_guest)
         VALUES (?, ?, ?, ?, ?, 0)`,
        [userId, userCheck.value, emailCheck.value, passwordHash, role]
      );

      const user = await db.get('SELECT * FROM users WHERE id = ?', [userId]);
      signAuthCookie(res, user);
      return res.status(201).json({ user: sanitizeUser(user) });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/login', authLimiter, async (req, res, next) => {
    try {
      const emailCheck = validateEmail(req.body?.email);
      if (!emailCheck.valid) return res.status(400).json({ error: emailCheck.error });

      if (typeof req.body?.password !== 'string' || !req.body.password) {
        return res.status(400).json({ error: 'Password is required.' });
      }

      const user = await db.get('SELECT * FROM users WHERE email = ?', [emailCheck.value]);
      if (!user || !user.password_hash) {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }

      const valid = await bcrypt.compare(req.body.password, user.password_hash);
      if (!valid) {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }

      signAuthCookie(res, user);
      return res.json({ user: sanitizeUser(user) });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/google', authLimiter, async (req, res, next) => {
    try {
      const credential = req.body?.credential;
      if (typeof credential !== 'string' || !credential.trim()) {
        return res.status(400).json({ error: 'Missing Google ID token credential.' });
      }
      if (!googleClient || !config.googleClientId) {
        return res.status(503).json({
          error: 'Google OAuth is not configured on the server (set GOOGLE_CLIENT_ID in .env).'
        });
      }

      const ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: config.googleClientId
      });
      const payload = ticket.getPayload();
      if (!payload?.sub) {
        return res.status(401).json({ error: 'Invalid Google identity payload.' });
      }

      let user = await db.get(
        'SELECT * FROM users WHERE google_sub = ? OR email = ?',
        [payload.sub, payload.email?.toLowerCase() || null]
      );

      if (!user) {
        const userId = crypto.randomUUID();
        const username = (payload.name || payload.email?.split('@')[0] || 'Shiva Seeker').slice(0, 24);
        await db.run(
          `INSERT INTO users (id, username, email, google_sub, avatar_url, role, is_guest)
           VALUES (?, ?, ?, ?, ?, ?, 0)`,
          [userId, username, payload.email?.toLowerCase() || null, payload.sub, payload.picture || null, ROLES.PLAYER]
        );
        user = await db.get('SELECT * FROM users WHERE id = ?', [userId]);
      } else if (!user.google_sub) {
        await db.run(
          'UPDATE users SET google_sub = ?, avatar_url = COALESCE(avatar_url, ?) WHERE id = ?',
          [payload.sub, payload.picture || null, user.id]
        );
        user = await db.get('SELECT * FROM users WHERE id = ?', [user.id]);
      }

      signAuthCookie(res, user);
      return res.json({ user: sanitizeUser(user) });
    } catch (err) {
      if (err.message?.includes('Token used too late') || err.message?.includes('Wrong number of segments')) {
        return res.status(401).json({ error: 'Invalid or expired Google Sign-In token.' });
      }
      return next(err);
    }
  });

  router.post('/guest', authLimiter, async (req, res, next) => {
    try {
      const requestedName = req.body?.username;
      const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
      let username = `Guest-${suffix}`;

      if (requestedName) {
        const check = validateUsername(requestedName);
        if (!check.valid) return res.status(400).json({ error: check.error });
        username = check.value;
      }

      const guestId = `guest-${crypto.randomBytes(16).toString('hex')}`;
      await db.run(
        `INSERT INTO users (id, username, role, is_guest) VALUES (?, ?, ?, 1)`,
        [guestId, username, ROLES.GUEST]
      );

      const user = await db.get('SELECT * FROM users WHERE id = ?', [guestId]);
      signAuthCookie(res, user);
      return res.status(201).json({ user: sanitizeUser(user) });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/logout', (_req, res) => {
    clearAuthCookie(res);
    res.json({ ok: true });
  });

  return router;
}
