import crypto from 'node:crypto';
import { Router } from 'express';
import {
  ROLES,
  computeGradeTier,
  validateGameMode
} from '@shiva-banana/shared';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';

export function createMatchRouter(db) {
  const router = Router();

  router.post('/matches', requireAuth, async (req, res, next) => {
    try {
      const {
        mode,
        score = 0,
        solvedCount = 0,
        attemptedCount = 0,
        bestStreak = 0,
        durationMs = 0
      } = req.body || {};

      const modeCheck = validateGameMode(mode);
      if (!modeCheck.valid) {
        return res.status(400).json({ error: modeCheck.error });
      }

      const safeScore = Math.max(0, Math.min(Number(score) || 0, 1_000_000));
      const safeSolved = Math.max(0, Math.floor(Number(solvedCount) || 0));
      const safeAttempted = Math.max(safeSolved, Math.floor(Number(attemptedCount) || 0));
      const safeStreak = Math.max(0, Math.floor(Number(bestStreak) || 0));
      const safeDuration = Math.max(0, Math.floor(Number(durationMs) || 0));

      const accuracy = safeAttempted > 0 ? Math.round((safeSolved / safeAttempted) * 1000) / 10 : 0;
      const tier = computeGradeTier(safeScore, accuracy);
      const matchId = crypto.randomUUID();

      await db.run(
        `INSERT INTO matches (
          id, user_id, username, mode, score, accuracy,
          solved_count, attempted_count, best_streak, grade, duration_ms
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          matchId,
          req.user.id,
          req.user.username,
          modeCheck.value,
          safeScore,
          accuracy,
          safeSolved,
          safeAttempted,
          safeStreak,
          tier.grade,
          safeDuration
        ]
      );

      const saved = await db.get('SELECT * FROM matches WHERE id = ?', [matchId]);
      return res.status(201).json({ match: saved, tier });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/leaderboard', async (req, res, next) => {
    try {
      const mode = req.query.mode;
      const limit = Math.max(1, Math.min(Number(req.query.limit) || 20, 50));

      let rows;
      if (mode && mode !== 'ALL') {
        const modeCheck = validateGameMode(mode);
        if (!modeCheck.valid) {
          return res.status(400).json({ error: modeCheck.error });
        }
        rows = await db.all(
          `SELECT id, username, mode, score, accuracy, solved_count, best_streak, grade, created_at
           FROM matches
           WHERE mode = ?
           ORDER BY score DESC, accuracy DESC, created_at ASC
           LIMIT ?`,
          [modeCheck.value, limit]
        );
      } else {
        rows = await db.all(
          `SELECT id, username, mode, score, accuracy, solved_count, best_streak, grade, created_at
           FROM matches
           ORDER BY score DESC, accuracy DESC, created_at ASC
           LIMIT ?`,
          [limit]
        );
      }

      return res.json({ entries: rows });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/telemetry', optionalAuth, async (req, res, next) => {
    try {
      const { eventType, payload } = req.body || {};
      if (typeof eventType !== 'string' || !eventType.trim()) {
        return res.status(400).json({ error: 'eventType is required.' });
      }
      await db.run(
        `INSERT INTO telemetry_events (user_id, event_type, payload_json) VALUES (?, ?, ?)`,
        [req.user?.id || null, eventType.slice(0, 64), JSON.stringify(payload || {}).slice(0, 2000)]
      );
      return res.status(202).json({ recorded: true });
    } catch (err) {
      return next(err);
    }
  });

  // RBAC Admin-only routes
  router.get('/admin/overview', requireAuth, requireRole(ROLES.ADMIN), async (_req, res, next) => {
    try {
      const [userStats, matchStats, recentTelemetry] = await Promise.all([
        db.get('SELECT COUNT(*) AS totalUsers, SUM(is_guest) AS guestUsers FROM users'),
        db.get('SELECT COUNT(*) AS totalMatches, MAX(score) AS topScore FROM matches'),
        db.all('SELECT id, user_id, event_type, payload_json, created_at FROM telemetry_events ORDER BY id DESC LIMIT 25')
      ]);
      return res.json({ userStats, matchStats, recentTelemetry });
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/admin/leaderboard/:id', requireAuth, requireRole(ROLES.ADMIN), async (req, res, next) => {
    try {
      const result = await db.run('DELETE FROM matches WHERE id = ?', [req.params.id]);
      if (result.changes === 0) {
        return res.status(404).json({ error: 'Leaderboard entry not found.' });
      }
      return res.json({ deleted: true, id: req.params.id });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
