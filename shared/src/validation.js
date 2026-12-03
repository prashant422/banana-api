import { GAME_MODE_IDS, MULTIPLAYER_DURATIONS_MINUTES } from './constants.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ROOM_CODE_RE = /^[A-Z0-9]{6}$/;

/**
 * Validates an email address.
 * @param {unknown} email
 * @returns {{ valid: boolean, error?: string, value?: string }}
 */
export function validateEmail(email) {
  if (typeof email !== 'string') {
    return { valid: false, error: 'Email must be a string.' };
  }
  const normalized = email.trim().toLowerCase();
  if (!EMAIL_RE.test(normalized)) {
    return { valid: false, error: 'Please enter a valid email address.' };
  }
  return { valid: true, value: normalized };
}

/**
 * Validates a user password (minimum 6 characters, max 128).
 * @param {unknown} password
 * @returns {{ valid: boolean, error?: string }}
 */
export function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 6) {
    return { valid: false, error: 'Password must be at least 6 characters.' };
  }
  if (password.length > 128) {
    return { valid: false, error: 'Password must be 128 characters or fewer.' };
  }
  return { valid: true };
}

/**
 * Validates a display username.
 * @param {unknown} username
 * @returns {{ valid: boolean, error?: string, value?: string }}
 */
export function validateUsername(username) {
  if (typeof username !== 'string') {
    return { valid: false, error: 'Username is required.' };
  }
  const trimmed = username.trim();
  if (trimmed.length < 2 || trimmed.length > 24) {
    return { valid: false, error: 'Username must be between 2 and 24 characters.' };
  }
  if (!/^[a-zA-Z0-9 _-]+$/.test(trimmed)) {
    return { valid: false, error: 'Username can only use letters, numbers, spaces, hyphens, and underscores.' };
  }
  return { valid: true, value: trimmed };
}

/**
 * Validates a single-digit puzzle guess (0 through 9).
 * @param {unknown} guess
 * @returns {{ valid: boolean, error?: string, value?: number }}
 */
export function validateGuess(guess) {
  const num = typeof guess === 'number' ? guess : Number(String(guess).trim());
  if (!Number.isInteger(num) || num < 0 || num > 9) {
    return { valid: false, error: 'Answer must be a single digit between 0 and 9.' };
  }
  return { valid: true, value: num };
}

/**
 * Validates a game mode identifier.
 * @param {unknown} mode
 * @returns {{ valid: boolean, error?: string, value?: string }}
 */
export function validateGameMode(mode) {
  if (typeof mode !== 'string' || !GAME_MODE_IDS.includes(mode)) {
    return { valid: false, error: `Invalid game mode. Expected one of: ${GAME_MODE_IDS.join(', ')}` };
  }
  return { valid: true, value: mode };
}

/**
 * Validates multiplayer duel duration (3, 5, or 7 minutes).
 * @param {unknown} minutes
 * @returns {{ valid: boolean, error?: string, value?: number }}
 */
export function validateRoomDuration(minutes) {
  const num = Number(minutes);
  if (!MULTIPLAYER_DURATIONS_MINUTES.includes(num)) {
    return { valid: false, error: 'Match duration must be 3, 5, or 7 minutes.' };
  }
  return { valid: true, value: num };
}

/**
 * Validates a 6-character alphanumeric multiplayer room code.
 * @param {unknown} code
 * @returns {{ valid: boolean, error?: string, value?: string }}
 */
export function validateRoomCode(code) {
  if (typeof code !== 'string') {
    return { valid: false, error: 'Room code must be a string.' };
  }
  const normalized = code.trim().toUpperCase();
  if (!ROOM_CODE_RE.test(normalized)) {
    return { valid: false, error: 'Room code must be 6 alphanumeric characters.' };
  }
  return { valid: true, value: normalized };
}
