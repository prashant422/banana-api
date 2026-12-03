import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { sealPuzzleSolution, verifyPuzzleToken } from '../src/security/hmacSeal.js';
import { generateProceduralShivaSvgPuzzle } from '../src/services/bananaService.js';

test('HMAC-SHA256 sealing rejects tampering and replay', () => {
  const token = sealPuzzleSolution({
    puzzleId: 'test-1',
    solution: 7,
    mode: 'SPEED_RUSH'
  });

  const tampered = `${token.slice(0, -4)}AAAA`;
  assert.equal(verifyPuzzleToken(tampered).valid, false);

  const firstVerify = verifyPuzzleToken(token, { consume: true });
  assert.equal(firstVerify.valid, true);
  assert.equal(firstVerify.payload.solution, 7);

  const replayVerify = verifyPuzzleToken(token, { consume: true });
  assert.equal(replayVerify.valid, false);
});

test('Procedural Shiva SVG fallback generates valid base64 SVG and 0-9 solution', () => {
  const puzzle = generateProceduralShivaSvgPuzzle();
  assert.equal(puzzle.source, 'shiva-svg-fallback');
  assert.ok(puzzle.imageUrl.startsWith('data:image/svg+xml;base64,'));
  assert.ok(Number.isInteger(puzzle.solution) && puzzle.solution >= 0 && puzzle.solution <= 9);

  const decoded = Buffer.from(puzzle.imageUrl.split(',')[1], 'base64').toString('utf8');
  assert.ok(decoded.includes('SHIVA COSMIC FALLBACK PUZZLE'));
});

test('Server Auth, RBAC, Puzzle Verify, and Multiplayer API integration', async () => {
  const { app, db, roomManager } = await createApp({
    dbPath: ':memory:',
    enableRateLimit: false
  });

  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });

  try {
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    // 1. Register player & verify HttpOnly cookie
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'Kailash Hero',
        email: 'hero@shiva.dev',
        password: 'password123'
      })
    });
    assert.equal(regRes.status, 201);
    const setCookie = regRes.headers.get('set-cookie') || '';
    assert.ok(setCookie.includes('HttpOnly'));
    const cookieHeader = setCookie.split(';')[0];

    // 2. RBAC blocks player from admin endpoint
    const adminBlocked = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Cookie: cookieHeader }
    });
    assert.equal(adminBlocked.status, 403);

    // 3. Guest identity creation
    const guestRes = await fetch(`${baseUrl}/api/auth/guest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'NandiGuest' })
    });
    assert.equal(guestRes.status, 201);
    const guestCookie = (guestRes.headers.get('set-cookie') || '').split(';')[0];
    const guestBody = await guestRes.json();
    assert.equal(guestBody.user.isGuest, true);

    // 4. Fetch fallback puzzle (solution must NOT be exposed)
    const puzzleRes = await fetch(`${baseUrl}/api/puzzles/next?mode=SPEED_RUSH&fallback=1`);
    assert.equal(puzzleRes.status, 200);
    const puzzleData = await puzzleRes.json();
    assert.equal(puzzleData.solution, undefined);
    assert.ok(puzzleData.puzzleToken);

    // 5. Multiplayer create, join, and forfeit flow
    const createRoomRes = await fetch(`${baseUrl}/api/rooms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({ durationMinutes: 3 })
    });
    assert.equal(createRoomRes.status, 201);
    const { room } = await createRoomRes.json();
    assert.equal(room.code.length, 6);

    const joinRes = await fetch(`${baseUrl}/api/rooms/${room.code}/join`, {
      method: 'POST',
      headers: { Cookie: guestCookie }
    });
    assert.equal(joinRes.status, 200);
    const joinedData = await joinRes.json();
    assert.equal(joinedData.room.status, 'active');
    assert.equal(joinedData.room.players.length, 2);

    const forfeitRes = await fetch(`${baseUrl}/api/rooms/${room.code}/forfeit`, {
      method: 'POST',
      headers: { Cookie: guestCookie }
    });
    assert.equal(forfeitRes.status, 200);
    const forfeitData = await forfeitRes.json();
    assert.equal(forfeitData.room.status, 'finished');
    assert.equal(forfeitData.room.winnerId, joinedData.room.players[0].id);
  } finally {
    roomManager.clearAll();
    await db.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
