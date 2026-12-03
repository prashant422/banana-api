import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  Film,
  LogOut,
  ShieldCheck,
  Swords,
  Trophy,
  UserCircle,
  Volume2,
  VolumeX
} from 'lucide-react';
import { EVENT_TYPES, GAME_MODES, GAME_MODE_IDS } from '@shiva-banana/shared';
import { api } from './services/api.js';
import { eventBus } from './events/CustomEventBus.js';
import { soundEngine } from './audio/SoundEngine.js';
import { telemetryAuditor } from './events/TelemetryAuditor.js';
import ShivaCenterpiece from './components/ShivaCenterpiece.jsx';
import PuzzleArena from './components/PuzzleArena.jsx';
import MultiplayerArena from './components/MultiplayerArena.jsx';
import CinematicIntroModal from './components/CinematicIntroModal.jsx';
import IdentityPromptModal from './components/IdentityPromptModal.jsx';

export default function App() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState('dashboard'); // dashboard | solo | multiplayer | leaderboard
  const [selectedMode, setSelectedMode] = useState('SPEED_RUSH');
  const [hoveredModeName, setHoveredModeName] = useState('');
  const [muted, setMuted] = useState(false);
  const [showIntro, setShowIntro] = useState(() => !sessionStorage.getItem('shiva_intro_seen'));
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showBusDrawer, setShowBusDrawer] = useState(false);
  const [busHistory, setBusHistory] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [leaderboardMode, setLeaderboardMode] = useState('ALL');
  const [initialRoomCode, setInitialRoomCode] = useState('');

  useEffect(() => {
    soundEngine.init();
    telemetryAuditor.init();

    api
      .getMe()
      .then((res) => setUser(res.user))
      .catch(() => {});

    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    if (roomParam) {
      setInitialRoomCode(roomParam.toUpperCase());
      setView('multiplayer');
    }

    const unsub = eventBus.on('*', () => {
      setBusHistory(eventBus.getHistory());
    });
    return unsub;
  }, []);

  const loadLeaderboard = useCallback(async (modeFilter = 'ALL') => {
    try {
      const data = await api.getLeaderboard(modeFilter);
      setLeaderboard(data.entries || []);
    } catch {
      // ignore transient error
    }
  }, []);

  useEffect(() => {
    if (view === 'leaderboard') {
      loadLeaderboard(leaderboardMode);
    }
  }, [view, leaderboardMode, loadLeaderboard]);

  const handleCloseIntro = () => {
    sessionStorage.setItem('shiva_intro_seen', '1');
    setShowIntro(false);
  };

  const handleToggleSound = () => {
    const nextMuted = !muted;
    soundEngine.setMuted(nextMuted);
    setMuted(nextMuted);
  };

  const handleLogout = async () => {
    await api.logout().catch(() => {});
    setUser(null);
    eventBus.emit(EVENT_TYPES.AUTH_CHANGED, { userId: null, method: 'logout' });
  };

  const startSoloMode = (modeId) => {
    setSelectedMode(modeId);
    setView('solo');
  };

  return (
    <div className="cosmic-bg">
      {/* Top Navbar */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          backdropFilter: 'blur(14px)',
          background: 'rgba(9, 6, 26, 0.78)',
          borderBottom: '1px solid rgba(129, 140, 248, 0.22)'
        }}
      >
        <div
          style={{
            maxWidth: 1180,
            margin: '0 auto',
            padding: '12px 20px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12
          }}
        >
          <div
            onClick={() => setView('dashboard')}
            style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}
          >
            <span style={{ fontSize: '1.65rem' }}>🔱</span>
            <div>
              <div className="cartoon-font" style={{ fontSize: '1.15rem', fontWeight: 700, color: '#fef08a' }}>
                Shiva’s Cosmic Banana Quest
              </div>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                Cartoon Arcade · EDA EventBus · SSE 1v1 · HMAC-SHA256
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn-secondary" onClick={() => setShowIntro(true)}>
              <Film size={15} /> Intro
            </button>

            <button type="button" className="btn-secondary" onClick={() => setView('leaderboard')}>
              <Trophy size={15} color="#fbbf24" /> Leaderboard
            </button>

            <button
              type="button"
              className="btn-secondary"
              onClick={() => setShowBusDrawer((prev) => !prev)}
              title="Inspect live CustomEventBus telemetry"
            >
              <Activity size={15} color="#38bdf8" /> EDA Bus
            </button>

            <button
              type="button"
              className="btn-secondary"
              onClick={handleToggleSound}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            >
              {muted ? <VolumeX size={16} color="#f87171" /> : <Volume2 size={16} color="#34d399" />}
            </button>

            {user ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div className="shiva-pill" style={{ background: 'rgba(251,191,36,0.14)', color: '#fde68a' }}>
                  <ShieldCheck size={14} /> {user.username} ({user.role})
                </div>
                <button type="button" className="btn-secondary" onClick={handleLogout} title="Sign Out">
                  <LogOut size={15} />
                </button>
              </div>
            ) : (
              <button type="button" className="btn-cosmic" onClick={() => setShowAuthModal(true)}>
                <UserCircle size={16} /> Sign In / Guest
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main style={{ position: 'relative', zIndex: 2, maxWidth: 1180, margin: '0 auto', padding: '26px 20px 64px' }}>
        {view === 'dashboard' && (
          <>
            {/* Hero Section */}
            <section
              className="glass-panel"
              style={{
                padding: '24px 28px',
                marginBottom: 26,
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
                gap: 24,
                alignItems: 'center'
              }}
            >
              <div>
                <div className="shiva-pill" style={{ marginBottom: 12 }}>
                  🌙 PLAYFUL COSMIC CARTOON SHIVA EDITION
                </div>
                <h1
                  className="cartoon-font"
                  style={{
                    margin: '0 0 12px',
                    fontSize: 'clamp(1.9rem, 3.6vw, 2.85rem)',
                    lineHeight: 1.12,
                    color: '#fef08a'
                  }}
                >
                  Crack Cosmic Banana Puzzles with Little Shiva!
                </h1>
                <p style={{ margin: '0 0 20px', color: '#cbd5e1', lineHeight: 1.6, fontSize: '0.98rem' }}>
                  Solve live Marc Conrad Banana API challenges (with self-healing Shiva SVG fallback),
                  synthesized Web Audio Damaru chimes, HMAC-SHA256 sealed tokens, and 1v1 Server-Sent
                  Events multiplayer duels.
                </p>

                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  <button type="button" className="btn-cosmic" onClick={() => startSoloMode('SPEED_RUSH')}>
                    ⚡ Quick Play Speed Rush
                  </button>
                  <button type="button" className="btn-secondary" onClick={() => setView('multiplayer')}>
                    <Swords size={17} color="#ec4899" /> 1v1 Multiplayer Duel
                  </button>
                </div>
              </div>

              <ShivaCenterpiece activeModeName={hoveredModeName} />
            </section>

            {/* 5 Single-Player Arcade Modes */}
            <section style={{ marginBottom: 28 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h2 className="cartoon-font" style={{ margin: 0, fontSize: '1.5rem', color: '#f8fafc' }}>
                  5 Cosmic Arcade Modes
                </h2>
                <span style={{ fontSize: '0.84rem', color: '#94a3b8' }}>Select a mode to launch Match Intro</span>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))',
                  gap: 14
                }}
              >
                {GAME_MODE_IDS.map((modeId) => {
                  const cfg = GAME_MODES[modeId];
                  return (
                    <motion.div
                      key={modeId}
                      whileHover={{ y: -5, scale: 1.015 }}
                      onMouseEnter={() => setHoveredModeName(cfg.name)}
                      onMouseLeave={() => setHoveredModeName('')}
                      onClick={() => startSoloMode(modeId)}
                      className="glass-panel"
                      style={{
                        padding: 18,
                        cursor: 'pointer',
                        borderColor: `${cfg.accent}55`,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 12
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '1.9rem', marginBottom: 8 }}>{cfg.badge}</div>
                        <h3 className="cartoon-font" style={{ margin: '0 0 6px', fontSize: '1.15rem', color: '#fef08a' }}>
                          {cfg.name}
                        </h3>
                        <p style={{ margin: 0, fontSize: '0.84rem', color: '#cbd5e1', lineHeight: 1.5 }}>
                          {cfg.description}
                        </p>
                      </div>
                      <div
                        style={{
                          fontSize: '0.82rem',
                          fontWeight: 700,
                          color: cfg.accent
                        }}
                      >
                        Launch Mode →
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {view === 'solo' && (
          <PuzzleArena
            mode={selectedMode}
            user={user}
            onExit={() => setView('dashboard')}
            onNeedAuth={() => setShowAuthModal(true)}
          />
        )}

        {view === 'multiplayer' && (
          <MultiplayerArena
            initialRoomCode={initialRoomCode}
            user={user}
            onNeedAuth={() => setShowAuthModal(true)}
            onExit={() => setView('dashboard')}
          />
        )}

        {view === 'leaderboard' && (
          <div className="glass-panel" style={{ maxWidth: 860, margin: '0 auto', padding: 26 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 12,
                marginBottom: 18
              }}
            >
              <h2 className="cartoon-font" style={{ margin: 0, color: '#fef08a' }}>
                🏆 Kailash Cosmic Leaderboard
              </h2>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <select
                  value={leaderboardMode}
                  onChange={(e) => setLeaderboardMode(e.target.value)}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 12,
                    background: '#0f172a',
                    color: '#f8fafc',
                    border: '1px solid rgba(129, 140, 248, 0.4)'
                  }}
                >
                  <option value="ALL">All Modes</option>
                  {GAME_MODE_IDS.map((m) => (
                    <option key={m} value={m}>
                      {GAME_MODES[m].name}
                    </option>
                  ))}
                </select>
                <button type="button" className="btn-secondary" onClick={() => setView('dashboard')}>
                  Back to Dashboard
                </button>
              </div>
            </div>

            {leaderboard.length === 0 ? (
              <div style={{ padding: 32, textAlign: 'center', color: '#94a3b8' }}>
                No recorded matches yet. Play a mode and claim the #1 Kailash rank!
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ color: '#94a3b8', borderBottom: '1px solid rgba(255,255,255,0.1)', textAlign: 'left' }}>
                      <th style={{ padding: '10px 8px' }}>#</th>
                      <th style={{ padding: '10px 8px' }}>Player</th>
                      <th style={{ padding: '10px 8px' }}>Mode</th>
                      <th style={{ padding: '10px 8px' }}>Grade</th>
                      <th style={{ padding: '10px 8px' }}>Accuracy</th>
                      <th style={{ padding: '10px 8px' }}>Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaderboard.map((entry, idx) => (
                      <tr key={entry.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                        <td className="mono-font" style={{ padding: '10px 8px', color: '#fbbf24' }}>
                          {idx + 1}
                        </td>
                        <td style={{ padding: '10px 8px', fontWeight: 600 }}>{entry.username}</td>
                        <td style={{ padding: '10px 8px', color: '#cbd5e1' }}>
                          {GAME_MODES[entry.mode]?.shortName || entry.mode}
                        </td>
                        <td className="cartoon-font" style={{ padding: '10px 8px', fontWeight: 700, color: '#38bdf8' }}>
                          {entry.grade}
                        </td>
                        <td className="mono-font" style={{ padding: '10px 8px' }}>{entry.accuracy}%</td>
                        <td className="mono-font" style={{ padding: '10px 8px', fontWeight: 700, color: '#fef08a' }}>
                          {entry.score.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Live EDA CustomEventBus Telemetry Drawer */}
      {showBusDrawer && (
        <aside
          className="glass-panel"
          style={{
            position: 'fixed',
            right: 16,
            bottom: 16,
            width: 'min(400px, calc(100vw - 32px))',
            maxHeight: 340,
            overflowY: 'auto',
            zIndex: 60,
            padding: 16
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <strong className="cartoon-font" style={{ color: '#38bdf8' }}>
              📡 Live CustomEventBus Stream
            </strong>
            <button
              type="button"
              className="btn-secondary"
              style={{ padding: '4px 10px', fontSize: '0.75rem' }}
              onClick={() => setShowBusDrawer(false)}
            >
              Close
            </button>
          </div>
          {busHistory.length === 0 ? (
            <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
              Interact with any puzzle or audio toggle to observe decoupled EDA signals.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {busHistory.slice(0, 15).map((ev) => (
                <div
                  key={ev.id}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 10,
                    background: 'rgba(15,23,42,0.85)',
                    border: '1px solid rgba(56,189,248,0.2)',
                    fontSize: '0.75rem'
                  }}
                >
                  <div className="mono-font" style={{ color: '#fbbf24', fontWeight: 700 }}>
                    {ev.eventType}
                  </div>
                  <div className="mono-font" style={{ color: '#94a3b8', wordBreak: 'break-word' }}>
                    {JSON.stringify(ev.payload)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>
      )}

      <CinematicIntroModal open={showIntro} onClose={handleCloseIntro} />
      <IdentityPromptModal
        open={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onAuthenticated={(authedUser) => setUser(authedUser)}
      />
    </div>
  );
}
