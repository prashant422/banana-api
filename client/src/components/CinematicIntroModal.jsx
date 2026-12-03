import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Pause, Play, SkipForward, Sparkles } from 'lucide-react';
import { soundEngine } from '../audio/SoundEngine.js';

const SCENES = [
  {
    title: 'Awakening on Mount Kailash',
    subtitle: 'Little Cosmic Shiva opens the Third Eye of Numbers...',
    emoji: '🔱🌙',
    glow: 'rgba(56, 189, 248, 0.35)'
  },
  {
    title: 'The Cosmic Banana Signal',
    subtitle: 'Live RESTful puzzles stream across the universe with SVG self-healing.',
    emoji: '🍌✨',
    glow: 'rgba(251, 191, 36, 0.38)'
  },
  {
    title: 'HMAC-SHA256 & Event-Driven Damaru',
    subtitle: 'Every puzzle is cryptographically sealed while Web Audio chimes react in real time.',
    emoji: '🥁🔐',
    glow: 'rgba(168, 85, 247, 0.4)'
  },
  {
    title: 'Enter the Arcade & 1v1 SSE Arena',
    subtitle: 'Master 5 single-player modes or duel rivals live via Server-Sent Events!',
    emoji: '⚡🏆',
    glow: 'rgba(236, 72, 153, 0.38)'
  }
];

const TOTAL_SECONDS = 12;

export default function CinematicIntroModal({ open, onClose }) {
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!open) {
      setElapsed(0);
      setPlaying(true);
      return undefined;
    }
    if (!playing) return undefined;

    const interval = setInterval(() => {
      setElapsed((prev) => {
        const next = prev + 0.1;
        if (next >= TOTAL_SECONDS) {
          clearInterval(interval);
          onClose();
          return TOTAL_SECONDS;
        }
        return next;
      });
    }, 100);

    return () => clearInterval(interval);
  }, [open, playing, onClose]);

  if (!open) return null;

  const sceneIdx = Math.min(SCENES.length - 1, Math.floor((elapsed / TOTAL_SECONDS) * SCENES.length));
  const scene = SCENES[sceneIdx];
  const progressPct = Math.min(100, (elapsed / TOTAL_SECONDS) * 100);

  const handleTogglePlay = () => {
    soundEngine.playDamaruPulse(true);
    setPlaying((p) => !p);
  };

  const handleScrub = (e) => {
    const val = Number(e.target.value);
    setElapsed((val / 100) * TOTAL_SECONDS);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 100,
          background: 'rgba(5, 3, 15, 0.94)',
          backdropFilter: 'blur(18px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20
        }}
      >
        <div
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: 860,
            borderRadius: 28,
            overflow: 'hidden',
            border: '1px solid rgba(251, 191, 36, 0.35)',
            background: 'linear-gradient(145deg, #120b30 0%, #09061a 100%)',
            boxShadow: `0 0 90px ${scene.glow}, 0 30px 70px rgba(0, 0, 0, 0.8)`
          }}
        >
          {/* Ambient Backlight Glow */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: `radial-gradient(circle at 50% 38%, ${scene.glow}, transparent 68%)`,
              pointerEvents: 'none',
              transition: 'background 0.6s ease'
            }}
          />

          {/* Top Bar */}
          <div
            style={{
              position: 'relative',
              zIndex: 2,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '16px 24px',
              borderBottom: '1px solid rgba(255,255,255,0.08)'
            }}
          >
            <div className="shiva-pill">
              <Sparkles size={14} /> SHIVA COSMIC THEATER INTRO
            </div>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                soundEngine.playDamaruPulse(true);
                onClose();
              }}
            >
              Skip to Dashboard <SkipForward size={16} />
            </button>
          </div>

          {/* Theater Stage */}
          <div
            style={{
              position: 'relative',
              zIndex: 2,
              minHeight: 340,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '36px 28px',
              textAlign: 'center'
            }}
          >
            <motion.div
              key={sceneIdx}
              initial={{ opacity: 0, scale: 0.86, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
            >
              {/* Animated Cartoon Shiva Crest */}
              <motion.div
                animate={{ y: [0, -8, 0], rotate: [0, 2, -2, 0] }}
                transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
                style={{
                  width: 132,
                  height: 132,
                  borderRadius: '50%',
                  background: 'radial-gradient(circle, rgba(56,189,248,0.28), rgba(15,23,42,0.9))',
                  border: '2px solid rgba(251, 191, 36, 0.65)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '3.2rem',
                  marginBottom: 22,
                  boxShadow: `0 0 42px ${scene.glow}`
                }}
              >
                {scene.emoji}
              </motion.div>

              <h2
                className="cartoon-font"
                style={{
                  margin: '0 0 10px',
                  fontSize: 'clamp(1.6rem, 3.2vw, 2.3rem)',
                  color: '#fef08a'
                }}
              >
                {scene.title}
              </h2>
              <p
                style={{
                  margin: 0,
                  maxWidth: 580,
                  fontSize: '1.05rem',
                  color: '#cbd5e1',
                  lineHeight: 1.55
                }}
              >
                {scene.subtitle}
              </p>
            </motion.div>
          </div>

          {/* Scrubber & Controls */}
          <div
            style={{
              position: 'relative',
              zIndex: 2,
              padding: '14px 24px 20px',
              background: 'rgba(9, 6, 26, 0.72)',
              borderTop: '1px solid rgba(255,255,255,0.08)',
              display: 'flex',
              alignItems: 'center',
              gap: 14
            }}
          >
            <button
              type="button"
              className="btn-secondary"
              onClick={handleTogglePlay}
              style={{ padding: '8px 12px' }}
              aria-label={playing ? 'Pause intro' : 'Play intro'}
            >
              {playing ? <Pause size={16} /> : <Play size={16} />}
            </button>

            <input
              type="range"
              min="0"
              max="100"
              value={progressPct}
              onChange={handleScrub}
              style={{ flex: 1, accentColor: '#fbbf24', cursor: 'pointer' }}
              aria-label="Intro progress scrubber"
            />

            <span className="mono-font" style={{ fontSize: '0.82rem', color: '#94a3b8', minWidth: 68, textAlign: 'right' }}>
              {elapsed.toFixed(1)}s / {TOTAL_SECONDS}s
            </span>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
