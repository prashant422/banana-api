import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Copy, Flag, Swords, Timer, Users } from 'lucide-react';
import confetti from 'canvas-confetti';
import { EVENT_TYPES, MULTIPLAYER_DURATIONS_MINUTES } from '@shiva-banana/shared';
import { api } from '../services/api.js';
import { eventBus } from '../events/CustomEventBus.js';
import Numpad from './Numpad.jsx';
import FloatingPoints from './FloatingPoints.jsx';

export default function MultiplayerArena({ initialRoomCode = '', user, onNeedAuth, onExit }) {
  const [durationMinutes, setDurationMinutes] = useState(3);
  const [joinCodeInput, setJoinCodeInput] = useState(initialRoomCode);
  const [room, setRoom] = useState(null);
  const [puzzle, setPuzzle] = useState(null);
  const [loadingPuzzle, setLoadingPuzzle] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [popups, setPopups] = useState([]);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const puzzleStartRef = useRef(performance.now());
  const eventSourceRef = useRef(null);

  const loadDuelPuzzle = useCallback(async (code) => {
    setLoadingPuzzle(true);
    try {
      const next = await api.getRoomPuzzle(code);
      setPuzzle(next);
      puzzleStartRef.current = performance.now();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingPuzzle(false);
    }
  }, []);

  const connectStream = useCallback((code) => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    const es = new EventSource(api.getRoomStreamUrl(code), { withCredentials: true });
    eventSourceRef.current = es;

    es.addEventListener('room:state', (e) => {
      const data = JSON.parse(e.data);
      setRoom(data);
    });

    es.addEventListener('room:started', (e) => {
      const data = JSON.parse(e.data);
      setRoom(data);
      eventBus.emit(EVENT_TYPES.MULTIPLAYER_EVENT, { type: 'started', code: data.code });
    });

    es.addEventListener('room:score', (e) => {
      const data = JSON.parse(e.data);
      setRoom(data.room);
      eventBus.emit(EVENT_TYPES.MULTIPLAYER_EVENT, {
        type: 'score',
        actorId: data.actorId,
        pointsAwarded: data.pointsAwarded
      });
    });

    es.addEventListener('room:forfeit', (e) => {
      const data = JSON.parse(e.data);
      setRoom(data);
      eventBus.emit(EVENT_TYPES.MULTIPLAYER_EVENT, { type: 'forfeit', winnerId: data.winnerId });
    });

    es.addEventListener('room:ended', (e) => {
      const data = JSON.parse(e.data);
      setRoom(data);
      eventBus.emit(EVENT_TYPES.MULTIPLAYER_EVENT, { type: 'ended', winnerId: data.winnerId });
    });

    es.onerror = () => {
      // EventSource automatically retries on transient hiccups
    };
  }, []);

  useEffect(() => {
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, []);

  // Load initial puzzle once duel becomes active
  useEffect(() => {
    if (room?.status === 'active' && !puzzle && !loadingPuzzle) {
      loadDuelPuzzle(room.code);
    }
  }, [room?.status, room?.code, puzzle, loadingPuzzle, loadDuelPuzzle]);

  // Countdown clock synced to room.endsAt
  useEffect(() => {
    if (room?.status !== 'active' || !room.endsAt) return undefined;
    const update = () => {
      const remaining = Math.max(0, Math.ceil((room.endsAt - Date.now()) / 1000));
      setSecondsLeft(remaining);
    };
    update();
    const timer = setInterval(update, 500);
    return () => clearInterval(timer);
  }, [room?.status, room?.endsAt]);

  // Victory confetti when current player wins
  useEffect(() => {
    if (room?.status === 'finished' && user && room.winnerId === user.id) {
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
    }
  }, [room?.status, room?.winnerId, user]);

  const handleCreateRoom = async () => {
    if (!user) {
      onNeedAuth();
      return;
    }
    setError('');
    try {
      const data = await api.createRoom(durationMinutes);
      setRoom(data.room);
      connectStream(data.room.code);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleJoinRoom = async (codeOverride) => {
    if (!user) {
      onNeedAuth();
      return;
    }
    const targetCode = (codeOverride || joinCodeInput).trim().toUpperCase();
    if (!targetCode) return;
    setError('');
    try {
      const data = await api.joinRoom(targetCode);
      setRoom(data.room);
      connectStream(data.room.code);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSolve = async (digit) => {
    if (!room || room.status !== 'active' || !puzzle || submitting) return;
    setSubmitting(true);
    const responseTimeMs = Math.round(performance.now() - puzzleStartRef.current);

    try {
      const res = await api.solveRoomPuzzle(room.code, {
        puzzleToken: puzzle.puzzleToken,
        answer: digit,
        responseTimeMs
      });
      setRoom(res.room);

      const id = `${Date.now()}-${Math.random()}`;
      setPopups((prev) => [
        ...prev.slice(-2),
        { id, text: res.correct ? `+${res.pointsAwarded} PTS!` : `Was ${res.solution}`, correct: res.correct }
      ]);
      setTimeout(() => setPopups((prev) => prev.filter((p) => p.id !== id)), 850);

      if (res.correct) {
        eventBus.emit(EVENT_TYPES.PUZZLE_SOLVED, { mode: 'MULTIPLAYER', streak: res.streak });
      } else {
        eventBus.emit(EVENT_TYPES.PUZZLE_FAILED, { mode: 'MULTIPLAYER' });
      }

      await loadDuelPuzzle(room.code);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleForfeit = async () => {
    if (!room) return;
    try {
      const data = await api.forfeitRoom(room.code);
      setRoom(data.room);
    } catch (err) {
      setError(err.message);
    }
  };

  const shareUrl = room ? `${window.location.origin}/?room=${room.code}` : '';

  const handleCopyInvite = () => {
    if (!shareUrl) return;
    navigator.clipboard?.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Lobby View (create or join room)
  if (!room) {
    return (
      <div className="glass-panel" style={{ maxWidth: 680, margin: '0 auto', padding: 28 }}>
        <button type="button" className="btn-secondary" onClick={onExit} style={{ marginBottom: 16 }}>
          <ArrowLeft size={16} /> Back to Dashboard
        </button>

        <div className="shiva-pill" style={{ marginBottom: 10 }}>
          <Swords size={14} /> 1v1 REAL-TIME SSE DUEL ARENA
        </div>
        <h2 className="cartoon-font" style={{ margin: '0 0 8px', fontSize: '1.75rem', color: '#fef08a' }}>
          Cosmic Split-Screen Duel
        </h2>
        <p style={{ margin: '0 0 22px', color: '#cbd5e1', fontSize: '0.92rem' }}>
          Stream live scores over Server-Sent Events (<span className="mono-font">/api/rooms/:code/stream</span>).
          Includes automatic forfeit win detection if your opponent disconnects!
        </p>

        {error && (
          <div
            style={{
              marginBottom: 16,
              padding: '10px 14px',
              borderRadius: 12,
              background: 'rgba(239,68,68,0.18)',
              border: '1px solid rgba(248,113,113,0.5)',
              color: '#fecaca'
            }}
          >
            {error}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 18 }}>
          <div style={subCardStyle}>
            <h3 className="cartoon-font" style={{ margin: '0 0 10px', color: '#7dd3fc' }}>
              Host New Duel
            </h3>
            <div style={{ fontSize: '0.84rem', color: '#cbd5e1', marginBottom: 10 }}>Select Match Length:</div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
              {MULTIPLAYER_DURATIONS_MINUTES.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  className={durationMinutes === mins ? 'btn-cosmic' : 'btn-secondary'}
                  style={{ flex: 1, padding: '8px 10px' }}
                  onClick={() => setDurationMinutes(mins)}
                >
                  {mins}m
                </button>
              ))}
            </div>
            <button type="button" className="btn-cosmic" style={{ width: '100%' }} onClick={handleCreateRoom}>
              <Users size={17} /> Create Duel Room
            </button>
          </div>

          <div style={subCardStyle}>
            <h3 className="cartoon-font" style={{ margin: '0 0 10px', color: '#f9a8d4' }}>
              Join by Room Code
            </h3>
            <input
              type="text"
              maxLength={6}
              placeholder="Enter 6-char code (e.g. A7K9P2)"
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: 12,
                border: '1px solid rgba(129, 140, 248, 0.4)',
                background: 'rgba(15, 23, 42, 0.85)',
                color: '#fef08a',
                fontWeight: 700,
                letterSpacing: '0.12em',
                marginBottom: 14,
                textTransform: 'uppercase'
              }}
              className="mono-font"
            />
            <button
              type="button"
              className="btn-secondary"
              style={{ width: '100%' }}
              onClick={() => handleJoinRoom()}
            >
              Join Duel Room
            </button>
          </div>
        </div>
      </div>
    );
  }

  const me = room.players.find((p) => p.id === user?.id) || room.players[0];
  const opponent = room.players.find((p) => p.id !== me?.id) || null;
  const minsLeft = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secsRem = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div style={{ maxWidth: 980, margin: '0 auto' }}>
      {/* Duel Top Bar */}
      <div
        className="glass-panel"
        style={{
          padding: '14px 20px',
          marginBottom: 18,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button type="button" className="btn-secondary" onClick={onExit} style={{ padding: '8px 12px' }}>
            <ArrowLeft size={16} /> Leave
          </button>
          <div>
            <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>SSE DUEL ROOM</div>
            <div className="mono-font" style={{ fontSize: '1.15rem', fontWeight: 700, color: '#fbbf24' }}>
              {room.code}
            </div>
          </div>
        </div>

        {room.status === 'waiting' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.88rem', color: '#bae6fd' }}>Waiting for Challenger...</span>
            <button type="button" className="btn-secondary" onClick={handleCopyInvite}>
              <Copy size={15} /> {copied ? 'Copied Invite URL!' : 'Copy Shareable URL'}
            </button>
          </div>
        )}

        {room.status === 'active' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="shiva-pill" style={{ background: 'rgba(245,158,11,0.18)', color: '#fde047' }}>
              <Timer size={15} />
              <span className="mono-font" style={{ fontSize: '1.05rem' }}>
                {minsLeft}:{secsRem}
              </span>
            </div>
            <button type="button" className="btn-secondary" onClick={handleForfeit} style={{ color: '#fca5a5' }}>
              <Flag size={15} /> Forfeit
            </button>
          </div>
        )}
      </div>

      {/* Split-Screen Scoreboard */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 14,
          marginBottom: 18
        }}
      >
        <DuelPlayerCard player={me} label="YOU (SHIVA CHALLENGER)" accent="#38bdf8" />
        <DuelPlayerCard
          player={opponent}
          label="OPPONENT (LIVE SSE)"
          accent="#ec4899"
          waitingText="Share the room code or URL to begin!"
        />
      </div>

      {/* Finished Banner */}
      {room.status === 'finished' && (
        <div className="glass-panel" style={{ padding: 28, textAlign: 'center' }}>
          <h2 className="cartoon-font" style={{ margin: '0 0 8px', fontSize: '2rem', color: '#fef08a' }}>
            {room.winnerId === 'TIE'
              ? 'Cosmic Draw!'
              : room.winnerId === me?.id
                ? '🏆 Victory! Shiva Blesses Your Speed!'
                : 'Duel Complete — Opponent Prevailed'}
          </h2>
          {room.forfeitReason && (
            <p style={{ color: '#fda4af', margin: '0 0 18px', fontWeight: 600 }}>{room.forfeitReason}</p>
          )}
          <button type="button" className="btn-cosmic" onClick={onExit}>
            Return to Dashboard
          </button>
        </div>
      )}

      {/* Active Puzzle + Numpad */}
      {room.status === 'active' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: 18
          }}
        >
          <div className="glass-panel" style={{ padding: 18, position: 'relative' }}>
            <FloatingPoints items={popups} />
            <div
              style={{
                minHeight: 250,
                borderRadius: 14,
                background: '#0b071e',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 10
              }}
            >
              {loadingPuzzle || !puzzle ? (
                <div style={{ color: '#a5b4fc' }}>Loading duel puzzle...</div>
              ) : (
                <img
                  src={puzzle.imageUrl}
                  alt="Duel Puzzle"
                  style={{ maxWidth: '100%', maxHeight: 280, objectFit: 'contain', borderRadius: 10 }}
                />
              )}
            </div>
          </div>

          <div className="glass-panel" style={{ padding: 20 }}>
            <h3 className="cartoon-font" style={{ margin: '0 0 12px', color: '#fef08a' }}>
              Rapid Duel Input (0–9)
            </h3>
            <Numpad onSelect={handleSolve} disabled={submitting || loadingPuzzle} />
          </div>
        </div>
      )}
    </div>
  );
}

function DuelPlayerCard({ player, label, accent, waitingText }) {
  return (
    <div
      className="glass-panel"
      style={{
        padding: 18,
        borderColor: `${accent}66`,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}
    >
      <div>
        <div style={{ fontSize: '0.72rem', color: accent, fontWeight: 700 }}>{label}</div>
        {player ? (
          <>
            <div className="cartoon-font" style={{ fontSize: '1.25rem', fontWeight: 700 }}>
              {player.username}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
              {player.connected ? '🟢 Connected' : '🟡 Syncing'} · Streak {player.streak}🔥 · Solved {player.solvedCount}
            </div>
          </>
        ) : (
          <div style={{ fontSize: '0.9rem', color: '#94a3b8', marginTop: 4 }}>{waitingText}</div>
        )}
      </div>

      <div className="mono-font" style={{ fontSize: '1.75rem', fontWeight: 800, color: '#fbbf24' }}>
        {player ? player.score.toLocaleString() : '—'}
      </div>
    </div>
  );
}

const subCardStyle = {
  padding: 20,
  borderRadius: 18,
  background: 'rgba(15, 23, 42, 0.72)',
  border: '1px solid rgba(129, 140, 248, 0.25)'
};
