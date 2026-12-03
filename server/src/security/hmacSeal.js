import crypto from 'node:crypto';
import { config } from '../config.js';

const TOKEN_TTL_MS = 10 * 60 * 1000;
const consumedNonces = new Map();

function pruneExpiredNonces(now) {
  for (const [nonce, expiresAt] of consumedNonces.entries()) {
    if (expiresAt <= now) {
      consumedNonces.delete(nonce);
    }
  }
}

function signPayload(encodedPayload, secret) {
  return crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');
}

/**
 * Cryptographically seals a puzzle solution using HMAC-SHA256 so the client
 * cannot inspect, reverse-engineer, or tamper with the answer in transit.
 */
export function sealPuzzleSolution({ puzzleId, solution, mode = 'SPEED_RUSH', source = 'banana-api' }, secret = config.hmacSecret) {
  const payload = {
    puzzleId,
    solution: Number(solution),
    mode,
    source,
    nonce: crypto.randomBytes(12).toString('hex'),
    issuedAt: Date.now()
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = signPayload(encodedPayload, secret);
  return `${encodedPayload}.${signature}`;
}

/**
 * Verifies an HMAC-SHA256 sealed puzzle token and optionally consumes its nonce.
 */
export function verifyPuzzleToken(token, { consume = true, secret = config.hmacSecret } = {}) {
  if (typeof token !== 'string' || !token.includes('.')) {
    return { valid: false, error: 'Malformed puzzle token.' };
  }

  const parts = token.split('.');
  if (parts.length !== 2) {
    return { valid: false, error: 'Invalid puzzle token structure.' };
  }

  const [encodedPayload, providedSig] = parts;
  const expectedSig = signPayload(encodedPayload, secret);

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    return { valid: false, error: 'Puzzle signature verification failed.' };
  }

  let payload;
  try {
    payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
  } catch {
    return { valid: false, error: 'Corrupt puzzle payload.' };
  }

  const now = Date.now();
  if (!payload.issuedAt || now - payload.issuedAt > TOKEN_TTL_MS) {
    return { valid: false, error: 'Puzzle token has expired.' };
  }

  pruneExpiredNonces(now);
  if (consumedNonces.has(payload.nonce)) {
    return { valid: false, error: 'Puzzle token was already submitted.' };
  }

  if (consume) {
    consumedNonces.set(payload.nonce, payload.issuedAt + TOKEN_TTL_MS);
  }

  return { valid: true, payload };
}
