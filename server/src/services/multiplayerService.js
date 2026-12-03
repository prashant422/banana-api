import crypto from 'node:crypto';
import { calculatePuzzlePoints, validateRoomCode, validateRoomDuration } from '@shiva-banana/shared';

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const RECONNECT_GRACE_MS = 4500;

export class MultiplayerRoomManager {
  constructor() {
    this.rooms = new Map();
  }

  generateRoomCode() {
    let code = '';
    for (let i = 0; i < 6; i += 1) {
      code += ROOM_ALPHABET[crypto.randomInt(0, ROOM_ALPHABET.length)];
    }
    return this.rooms.has(code) ? this.generateRoomCode() : code;
  }

  serializeRoom(room) {
    return {
      code: room.code,
      durationMinutes: room.durationMinutes,
      status: room.status,
      createdAt: room.createdAt,
      startedAt: room.startedAt,
      endsAt: room.endsAt,
      winnerId: room.winnerId,
      forfeitReason: room.forfeitReason,
      players: room.players.map((p) => ({
        id: p.id,
        username: p.username,
        score: p.score,
        streak: p.streak,
        solvedCount: p.solvedCount,
        connected: p.connected
      }))
    };
  }

  broadcast(room, eventName, data) {
    const payload = `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const streamSet of room.streams.values()) {
      for (const res of streamSet) {
        if (!res.writableEnded) {
          res.write(payload);
        }
      }
    }
  }

  createRoom({ hostUser, durationMinutes = 3 }) {
    const durationCheck = validateRoomDuration(durationMinutes);
    if (!durationCheck.valid) {
      throw Object.assign(new Error(durationCheck.error), { statusCode: 400 });
    }

    const code = this.generateRoomCode();
    const room = {
      code,
      durationMinutes: durationCheck.value,
      status: 'waiting',
      createdAt: Date.now(),
      startedAt: null,
      endsAt: null,
      winnerId: null,
      forfeitReason: null,
      players: [
        {
          id: hostUser.id,
          username: hostUser.username,
          score: 0,
          streak: 0,
          solvedCount: 0,
          connected: false
        }
      ],
      streams: new Map(),
      disconnectTimers: new Map(),
      matchTimer: null
    };

    this.rooms.set(code, room);
    return this.serializeRoom(room);
  }

  getRoom(codeInput) {
    const check = validateRoomCode(codeInput);
    if (!check.valid) return null;
    return this.rooms.get(check.value) || null;
  }

  joinRoom({ code, user }) {
    const room = this.getRoom(code);
    if (!room) {
      throw Object.assign(new Error('Duel room not found.'), { statusCode: 404 });
    }

    const existing = room.players.find((p) => p.id === user.id);
    if (existing) {
      return this.serializeRoom(room);
    }

    if (room.players.length >= 2) {
      throw Object.assign(new Error('Duel room is already full (2/2 players).'), { statusCode: 409 });
    }

    if (room.status === 'finished') {
      throw Object.assign(new Error('This duel has already finished.'), { statusCode: 409 });
    }

    room.players.push({
      id: user.id,
      username: user.username,
      score: 0,
      streak: 0,
      solvedCount: 0,
      connected: false
    });

    // Start the duel immediately when second player joins
    room.status = 'active';
    room.startedAt = Date.now();
    room.endsAt = room.startedAt + room.durationMinutes * 60 * 1000;

    if (room.matchTimer) clearTimeout(room.matchTimer);
    room.matchTimer = setTimeout(() => {
      this.finishByTimeout(room.code);
    }, room.durationMinutes * 60 * 1000);

    const snapshot = this.serializeRoom(room);
    this.broadcast(room, 'room:state', snapshot);
    this.broadcast(room, 'room:started', snapshot);
    return snapshot;
  }

  attachStream({ code, user, res }) {
    const room = this.getRoom(code);
    if (!room) {
      throw Object.assign(new Error('Duel room not found.'), { statusCode: 404 });
    }

    const player = room.players.find((p) => p.id === user.id);
    if (player) {
      player.connected = true;
      const pendingDisconnect = room.disconnectTimers.get(user.id);
      if (pendingDisconnect) {
        clearTimeout(pendingDisconnect);
        room.disconnectTimers.delete(user.id);
      }
    }

    if (!room.streams.has(user.id)) {
      room.streams.set(user.id, new Set());
    }
    room.streams.get(user.id).add(res);

    const snapshot = this.serializeRoom(room);
    res.write(`event: room:state\ndata: ${JSON.stringify(snapshot)}\n\n`);
    this.broadcast(room, 'room:state', snapshot);

    const heartbeat = setInterval(() => {
      if (!res.writableEnded) {
        res.write(`: heartbeat ${Date.now()}\n\n`);
      }
    }, 15000);

    const cleanup = () => {
      clearInterval(heartbeat);
      const userStreams = room.streams.get(user.id);
      if (userStreams) {
        userStreams.delete(res);
        if (userStreams.size === 0) {
          room.streams.delete(user.id);
          if (player) {
            player.connected = false;
            this.broadcast(room, 'room:state', this.serializeRoom(room));
            this.scheduleDisconnectForfeit(room, user.id);
          }
        }
      }
    };

    return cleanup;
  }

  scheduleDisconnectForfeit(room, disconnectedUserId) {
    if (room.status !== 'active') return;
    if (room.disconnectTimers.has(disconnectedUserId)) return;

    const timer = setTimeout(() => {
      room.disconnectTimers.delete(disconnectedUserId);
      if (room.status !== 'active') return;
      const survivor = room.players.find((p) => p.id !== disconnectedUserId);
      const leaver = room.players.find((p) => p.id === disconnectedUserId);
      if (survivor && (!leaver || !leaver.connected)) {
        this.finishByForfeit(
          room.code,
          disconnectedUserId,
          `${leaver?.username || 'Opponent'} disconnected — auto-win forfeit awarded!`
        );
      }
    }, RECONNECT_GRACE_MS);

    room.disconnectTimers.set(disconnectedUserId, timer);
  }

  recordAttempt({ code, userId, correct, responseTimeMs }) {
    const room = this.getRoom(code);
    if (!room) {
      throw Object.assign(new Error('Duel room not found.'), { statusCode: 404 });
    }
    if (room.status !== 'active') {
      throw Object.assign(new Error('Duel is not currently active.'), { statusCode: 409 });
    }
    const player = room.players.find((p) => p.id === userId);
    if (!player) {
      throw Object.assign(new Error('You are not a participant in this duel.'), { statusCode: 403 });
    }

    let pointsAwarded = 0;
    if (correct) {
      const scoring = calculatePuzzlePoints({
        mode: 'SPEED_RUSH',
        streakBeforeSolve: player.streak,
        responseTimeMs
      });
      pointsAwarded = scoring.points;
      player.score += pointsAwarded;
      player.streak += 1;
      player.solvedCount += 1;
    } else {
      player.streak = 0;
    }

    const snapshot = this.serializeRoom(room);
    this.broadcast(room, 'room:score', {
      room: snapshot,
      actorId: userId,
      correct,
      pointsAwarded
    });

    return { room: snapshot, pointsAwarded, playerStreak: player.streak };
  }

  finishByForfeit(code, forfeitingUserId, reason = 'Opponent forfeited the duel.') {
    const room = this.getRoom(code);
    if (!room || room.status === 'finished') return null;

    const winner = room.players.find((p) => p.id !== forfeitingUserId) || null;
    room.status = 'finished';
    room.winnerId = winner ? winner.id : null;
    room.forfeitReason = reason;
    if (room.matchTimer) {
      clearTimeout(room.matchTimer);
      room.matchTimer = null;
    }
    for (const timer of room.disconnectTimers.values()) {
      clearTimeout(timer);
    }
    room.disconnectTimers.clear();

    const snapshot = this.serializeRoom(room);
    this.broadcast(room, 'room:forfeit', snapshot);
    this.broadcast(room, 'room:state', snapshot);
    return snapshot;
  }

  finishByTimeout(code) {
    const room = this.getRoom(code);
    if (!room || room.status === 'finished') return null;

    room.status = 'finished';
    room.matchTimer = null;
    if (room.players.length === 2) {
      const [p1, p2] = room.players;
      if (p1.score > p2.score) room.winnerId = p1.id;
      else if (p2.score > p1.score) room.winnerId = p2.id;
      else room.winnerId = 'TIE';
    } else if (room.players.length === 1) {
      room.winnerId = room.players[0].id;
    }

    const snapshot = this.serializeRoom(room);
    this.broadcast(room, 'room:ended', snapshot);
    this.broadcast(room, 'room:state', snapshot);
    return snapshot;
  }

  clearAll() {
    for (const room of this.rooms.values()) {
      if (room.matchTimer) clearTimeout(room.matchTimer);
      for (const timer of room.disconnectTimers.values()) {
        clearTimeout(timer);
      }
      for (const streamSet of room.streams.values()) {
        for (const res of streamSet) {
          if (!res.writableEnded) res.end();
        }
      }
    }
    this.rooms.clear();
  }
}
