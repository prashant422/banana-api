/**
 * Shared Arcade Modes, Event Bus Channels, RBAC Roles, and Shiva Theme Constants.
 * Used identically across client, server, and contract validation tests.
 */

export const GAME_MODES = Object.freeze({
  SPEED_RUSH: {
    id: 'SPEED_RUSH',
    name: 'Tandava Speed Rush',
    shortName: 'Speed Rush',
    description: 'Solve as many cosmic puzzles as possible in 60 seconds. Quick answers multiply your Shiva aura.',
    durationSeconds: 60,
    maxLives: null,
    targetPuzzles: null,
    basePoints: 100,
    badge: '⚡',
    accent: '#f59e0b'
  },
  SURVIVAL: {
    id: 'SURVIVAL',
    name: 'Kailash Survival',
    shortName: 'Survival',
    description: 'Three sacred lives. One wrong digit dims a flame. Survive and climb the cosmic peak.',
    durationSeconds: null,
    maxLives: 3,
    targetPuzzles: null,
    basePoints: 120,
    badge: '🔱',
    accent: '#06b6d4'
  },
  PERFECT_10: {
    id: 'PERFECT_10',
    name: 'Dashavatar Perfect 10',
    shortName: 'Perfect 10',
    description: '10 curated puzzles. Maximum accuracy and lightning speed unlock S-Tier enlightenment.',
    durationSeconds: null,
    maxLives: null,
    targetPuzzles: 10,
    basePoints: 150,
    badge: '🌙',
    accent: '#a855f7'
  },
  TIME_ATTACK: {
    id: 'TIME_ATTACK',
    name: 'Damaru Time Attack',
    shortName: 'Time Attack',
    description: 'Start with 45s. Each correct solution adds +4s to the cosmic hourglass; mistakes cost -3s.',
    durationSeconds: 45,
    bonusSecondsOnSolve: 4,
    penaltySecondsOnMiss: 3,
    maxLives: null,
    targetPuzzles: null,
    basePoints: 110,
    badge: '⏳',
    accent: '#ec4899'
  },
  PRACTICE: {
    id: 'PRACTICE',
    name: 'Dhyana Practice',
    shortName: 'Practice',
    description: 'Meditative, untimed cosmic mode. Train your third-eye intuition with zero pressure.',
    durationSeconds: null,
    maxLives: null,
    targetPuzzles: null,
    basePoints: 50,
    badge: '🪷',
    accent: '#10b981'
  }
});

export const GAME_MODE_IDS = Object.freeze(Object.keys(GAME_MODES));

export const MULTIPLAYER_DURATIONS_MINUTES = Object.freeze([3, 5, 7]);

export const ROLES = Object.freeze({
  ADMIN: 'admin',
  PLAYER: 'player',
  GUEST: 'guest'
});

export const REACTION_STATES = Object.freeze({
  CALM: 'calm',
  FOCUSED: 'focused',
  CELEBRATORY: 'celebratory',
  DISAPPOINTED: 'disappointed'
});

export const EVENT_TYPES = Object.freeze({
  GAME_STARTED: 'game:started',
  GAME_ENDED: 'game:ended',
  PUZZLE_LOADED: 'puzzle:loaded',
  PUZZLE_SOLVED: 'puzzle:solved',
  PUZZLE_FAILED: 'puzzle:failed',
  STREAK_UPDATED: 'streak:updated',
  COUNTDOWN_TICK: 'countdown:tick',
  AUDIO_TOGGLED: 'audio:toggled',
  AUTH_CHANGED: 'auth:changed',
  MULTIPLAYER_EVENT: 'multiplayer:event',
  TELEMETRY_AUDIT: 'telemetry:audit'
});

export const GRADE_TIERS = Object.freeze([
  { grade: 'S', minAccuracy: 95, minScore: 1500, title: 'Mahayogi Grandmaster', color: '#fbbf24' },
  { grade: 'A', minAccuracy: 85, minScore: 900, title: 'Trishul Prodigy', color: '#38bdf8' },
  { grade: 'B', minAccuracy: 70, minScore: 500, title: 'Damaru Striker', color: '#c084fc' },
  { grade: 'C', minAccuracy: 50, minScore: 200, title: 'Kailash Seeker', color: '#34d399' },
  { grade: 'D', minAccuracy: 0, minScore: 0, title: 'Cosmic Apprentice', color: '#f87171' }
]);
