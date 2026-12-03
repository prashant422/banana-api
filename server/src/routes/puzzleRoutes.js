import { Router } from 'express';
import {
  calculatePuzzlePoints,
  getReactionState,
  validateGameMode,
  validateGuess
} from '@shiva-banana/shared';
import { fetchBananaPuzzle } from '../services/bananaService.js';
import { sealPuzzleSolution, verifyPuzzleToken } from '../security/hmacSeal.js';

export function createPuzzleRouter() {
  const router = Router();

  router.get('/next', async (req, res, next) => {
    try {
      const modeParam = req.query.mode || 'SPEED_RUSH';
      const modeCheck = validateGameMode(modeParam);
      if (!modeCheck.valid) {
        return res.status(400).json({ error: modeCheck.error });
      }

      const forceFallback = req.query.fallback === '1';
      const puzzle = await fetchBananaPuzzle({ forceFallback });
      const puzzleToken = sealPuzzleSolution({
        puzzleId: puzzle.puzzleId,
        solution: puzzle.solution,
        mode: modeCheck.value,
        source: puzzle.source
      });

      return res.json({
        puzzleId: puzzle.puzzleId,
        imageUrl: puzzle.imageUrl,
        source: puzzle.source,
        mode: modeCheck.value,
        puzzleToken
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/verify', (req, res) => {
    const { puzzleToken, answer, responseTimeMs = 4000, currentStreak = 0 } = req.body || {};

    const guessCheck = validateGuess(answer);
    if (!guessCheck.valid) {
      return res.status(400).json({ error: guessCheck.error });
    }

    const tokenResult = verifyPuzzleToken(puzzleToken, { consume: true });
    if (!tokenResult.valid) {
      return res.status(400).json({ error: tokenResult.error });
    }

    const { payload } = tokenResult;
    const correct = guessCheck.value === payload.solution;
    const safeStreak = Math.max(0, Number(currentStreak) || 0);

    if (correct) {
      const scoring = calculatePuzzlePoints({
        mode: payload.mode,
        streakBeforeSolve: safeStreak,
        responseTimeMs
      });
      const newStreak = safeStreak + 1;
      return res.json({
        correct: true,
        solution: payload.solution,
        pointsAwarded: scoring.points,
        multiplier: scoring.multiplier,
        speedBonus: scoring.speedBonus,
        newStreak,
        reaction: getReactionState(newStreak, 'correct')
      });
    }

    return res.json({
      correct: false,
      solution: payload.solution,
      pointsAwarded: 0,
      multiplier: 1,
      speedBonus: 0,
      newStreak: 0,
      reaction: getReactionState(0, 'wrong')
    });
  });

  return router;
}
