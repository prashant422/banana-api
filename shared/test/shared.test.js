import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GAME_MODES,
  GAME_MODE_IDS,
  REACTION_STATES,
  getComboMultiplier,
  calculatePuzzlePoints,
  computeGradeTier,
  getReactionState,
  validateEmail,
  validatePassword,
  validateUsername,
  validateGuess,
  validateGameMode,
  validateRoomDuration,
  validateRoomCode
} from '../src/index.js';

test('GAME_MODES exposes all 5 arcade modes', () => {
  assert.deepEqual(GAME_MODE_IDS, [
    'SPEED_RUSH',
    'SURVIVAL',
    'PERFECT_10',
    'TIME_ATTACK',
    'PRACTICE'
  ]);
  assert.equal(GAME_MODES.SURVIVAL.maxLives, 3);
  assert.equal(GAME_MODES.PERFECT_10.targetPuzzles, 10);
});

test('scoring multipliers and grade tiers scale accurately', () => {
  assert.equal(getComboMultiplier(0), 1);
  assert.equal(getComboMultiplier(2), 1.5);
  assert.equal(getComboMultiplier(3), 2);
  assert.equal(getComboMultiplier(10), 3);

  const result = calculatePuzzlePoints({
    mode: 'SPEED_RUSH',
    streakBeforeSolve: 2,
    responseTimeMs: 1800
  });
  assert.equal(result.multiplier, 2);
  assert.equal(result.speedBonus, 50);
  assert.equal(result.points, 300);

  assert.equal(computeGradeTier(1600, 96).grade, 'S');
  assert.equal(computeGradeTier(950, 88).grade, 'A');
  assert.equal(computeGradeTier(100, 40).grade, 'D');
});

test('reaction state reflects streak and outcome', () => {
  assert.equal(getReactionState(0, 'idle'), REACTION_STATES.CALM);
  assert.equal(getReactionState(1, 'idle'), REACTION_STATES.FOCUSED);
  assert.equal(getReactionState(4, 'correct'), REACTION_STATES.CELEBRATORY);
  assert.equal(getReactionState(5, 'wrong'), REACTION_STATES.DISAPPOINTED);
});

test('contract validators enforce bounds and formats', () => {
  assert.equal(validateEmail(' Shiva@Kailash.io ').value, 'shiva@kailash.io');
  assert.equal(validateEmail('bad-email').valid, false);
  assert.equal(validatePassword('12345').valid, false);
  assert.equal(validatePassword('cosmic99').valid, true);
  assert.equal(validateUsername('Little Shiva').valid, true);
  assert.equal(validateGuess('7').value, 7);
  assert.equal(validateGuess(10).valid, false);
  assert.equal(validateGameMode('SURVIVAL').valid, true);
  assert.equal(validateRoomDuration(5).valid, true);
  assert.equal(validateRoomDuration(10).valid, false);
  assert.equal(validateRoomCode('abc123').value, 'ABC123');
});
