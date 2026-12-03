import { Router } from 'express';
import { validateGuess } from '@shiva-banana/shared';
import { requireAuth } from '../middleware/auth.js';
import { fetchBananaPuzzle } from '../services/bananaService.js';
import { sealPuzzleSolution, verifyPuzzleToken } from '../security/hmacSeal.js';

export function createRoomRouter(roomManager) {
  const router = Router();

  router.post('/', requireAuth, (req, res, next) => {
    try {
      const durationMinutes = req.body?.durationMinutes ?? 3;
      const room = roomManager.createRoom({
        hostUser: req.user,
        durationMinutes
      });
      return res.status(201).json({
        room,
        sharePath: `/?room=${room.code}`
      });
    } catch (err) {
      if (err.statusCode) return res.status(err.statusCode).json({ error: err.message });
      return next(err);
    }
  });

  router.get('/:code', (req, res) => {
    const room = roomManager.getRoom(req.params.code);
    if (!room) {
      return res.status(404).json({ error: 'Duel room not found.' });
    }
    return res.json({ room: roomManager.serializeRoom(room) });
  });

  router.post('/:code/join', requireAuth, (req, res, next) => {
    try {
      const room = roomManager.joinRoom({
        code: req.params.code,
        user: req.user
      });
      return res.json({ room });
    } catch (err) {
      if (err.statusCode) return res.status(err.statusCode).json({ error: err.message });
      return next(err);
    }
  });

  // Server-Sent Events (SSE) real-time duel stream
  router.get('/:code/stream', requireAuth, (req, res, next) => {
    try {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();

      const cleanup = roomManager.attachStream({
        code: req.params.code,
        user: req.user,
        res
      });

      req.on('close', cleanup);
    } catch (err) {
      if (!res.headersSent && err.statusCode) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      return next(err);
    }
  });

  router.post('/:code/puzzle', requireAuth, async (req, res, next) => {
    try {
      const room = roomManager.getRoom(req.params.code);
      if (!room) {
        return res.status(404).json({ error: 'Duel room not found.' });
      }
      const puzzle = await fetchBananaPuzzle();
      const puzzleToken = sealPuzzleSolution({
        puzzleId: puzzle.puzzleId,
        solution: puzzle.solution,
        mode: 'SPEED_RUSH',
        source: puzzle.source
      });
      return res.json({
        puzzleId: puzzle.puzzleId,
        imageUrl: puzzle.imageUrl,
        source: puzzle.source,
        puzzleToken
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/:code/solve', requireAuth, (req, res, next) => {
    try {
      const { puzzleToken, answer, responseTimeMs = 3500 } = req.body || {};
      const guessCheck = validateGuess(answer);
      if (!guessCheck.valid) {
        return res.status(400).json({ error: guessCheck.error });
      }

      const tokenResult = verifyPuzzleToken(puzzleToken, { consume: true });
      if (!tokenResult.valid) {
        return res.status(400).json({ error: tokenResult.error });
      }

      const correct = guessCheck.value === tokenResult.payload.solution;
      const result = roomManager.recordAttempt({
        code: req.params.code,
        userId: req.user.id,
        correct,
        responseTimeMs
      });

      return res.json({
        correct,
        solution: tokenResult.payload.solution,
        pointsAwarded: result.pointsAwarded,
        streak: result.playerStreak,
        room: result.room
      });
    } catch (err) {
      if (err.statusCode) return res.status(err.statusCode).json({ error: err.message });
      return next(err);
    }
  });

  router.post('/:code/forfeit', requireAuth, (req, res) => {
    const room = roomManager.finishByForfeit(
      req.params.code,
      req.user.id,
      `${req.user.username} forfeited the duel.`
    );
    if (!room) {
      return res.status(404).json({ error: 'Active duel room not found.' });
    }
    return res.json({ room });
  });

  return router;
}
