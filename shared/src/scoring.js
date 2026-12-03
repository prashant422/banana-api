import { GAME_MODES, GRADE_TIERS, REACTION_STATES } from './constants.js';

/**
 * Computes combo multiplier from current streak.
 * @param {number} streak
 * @returns {number}
 */
export function getComboMultiplier(streak) {
  if (!Number.isFinite(streak) || streak <= 0) return 1;
  if (streak >= 10) return 3.0;
  if (streak >= 6) return 2.5;
  if (streak >= 3) return 2.0;
  if (streak >= 2) return 1.5;
  return 1.0;
}

/**
 * Calculates authoritative points awarded for a solved puzzle.
 * @param {object} params
 * @param {string} params.mode
 * @param {number} params.streakBeforeSolve
 * @param {number} params.responseTimeMs
 * @returns {{ points: number, multiplier: number, speedBonus: number }}
 */
export function calculatePuzzlePoints({ mode = 'SPEED_RUSH', streakBeforeSolve = 0, responseTimeMs = 5000 }) {
  const modeConfig = GAME_MODES[mode] || GAME_MODES.SPEED_RUSH;
  const newStreak = Math.max(1, streakBeforeSolve + 1);
  const multiplier = getComboMultiplier(newStreak);
  const clampedMs = Math.max(250, Math.min(Number(responseTimeMs) || 5000, 30000));
  const speedBonus = clampedMs <= 2500 ? 50 : clampedMs <= 5000 ? 25 : clampedMs <= 9000 ? 10 : 0;
  const points = Math.round((modeConfig.basePoints + speedBonus) * multiplier);
  return { points, multiplier, speedBonus };
}

/**
 * Computes final match grade tier (S/A/B/C/D) from score and accuracy.
 * @param {number} score
 * @param {number} accuracyPercent
 * @returns {{ grade: string, title: string, color: string }}
 */
export function computeGradeTier(score, accuracyPercent) {
  const safeScore = Math.max(0, Number(score) || 0);
  const safeAccuracy = Math.max(0, Math.min(100, Number(accuracyPercent) || 0));
  for (const tier of GRADE_TIERS) {
    if (safeAccuracy >= tier.minAccuracy && safeScore >= tier.minScore) {
      return { grade: tier.grade, title: tier.title, color: tier.color };
    }
  }
  const fallback = GRADE_TIERS[GRADE_TIERS.length - 1];
  return { grade: fallback.grade, title: fallback.title, color: fallback.color };
}

/**
 * Maps current streak and recent outcome to Shiva Cartoon avatar reaction state.
 * @param {number} streak
 * @param {'idle'|'correct'|'wrong'} lastOutcome
 * @returns {string}
 */
export function getReactionState(streak, lastOutcome = 'idle') {
  if (lastOutcome === 'wrong') return REACTION_STATES.DISAPPOINTED;
  if (lastOutcome === 'correct' || streak >= 3) return REACTION_STATES.CELEBRATORY;
  if (streak >= 1) return REACTION_STATES.FOCUSED;
  return REACTION_STATES.CALM;
}
