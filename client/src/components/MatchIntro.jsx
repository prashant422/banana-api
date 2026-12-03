import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { EVENT_TYPES } from '@shiva-banana/shared';
import { eventBus } from '../events/CustomEventBus.js';

const STEPS = ['3', '2', '1', 'SOLVE!'];

export default function MatchIntro({ modeName, onComplete }) {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    eventBus.emit(EVENT_TYPES.COUNTDOWN_TICK, { step: STEPS[idx] });

    if (idx === STEPS.length - 1) {
      const doneTimer = setTimeout(() => onComplete(), 550);
      return () => clearTimeout(doneTimer);
    }

    const nextTimer = setTimeout(() => setIdx((prev) => prev + 1), 650);
    return () => clearTimeout(nextTimer);
  }, [idx, onComplete]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        onComplete();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onComplete]);

  const current = STEPS[idx];
  const isFinal = current === 'SOLVE!';

  return (
    <div
      className="glass-panel"
      style={{
        position: 'relative',
        minHeight: 380,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        textAlign: 'center',
        padding: 32
      }}
    >
      {/* Cosmic Particle Field */}
      {[...Array(14)].map((_, i) => (
        <motion.span
          key={i}
          initial={{ opacity: 0, scale: 0 }}
          animate={{
            opacity: [0, 0.85, 0],
            scale: [0.4, 1.3, 0.4],
            x: Math.cos((i / 14) * Math.PI * 2) * 170,
            y: Math.sin((i / 14) * Math.PI * 2) * 120
          }}
          transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.12 }}
          style={{
            position: 'absolute',
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: i % 2 === 0 ? '#fbbf24' : '#38bdf8'
          }}
        />
      ))}

      <div className="shiva-pill" style={{ marginBottom: 16 }}>
        🔱 {modeName}
      </div>

      <motion.div
        key={current}
        initial={{ scale: 0.45, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 360, damping: 18 }}
        className="cartoon-font"
        style={{
          fontSize: isFinal ? '4.2rem' : '5.5rem',
          fontWeight: 800,
          background: isFinal
            ? 'linear-gradient(135deg, #fbbf24 0%, #f472b6 50%, #38bdf8 100%)'
            : 'linear-gradient(135deg, #fde047 0%, #f97316 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          filter: 'drop-shadow(0 10px 30px rgba(251, 191, 36, 0.35))'
        }}
      >
        {current}
      </motion.div>

      <button
        type="button"
        className="btn-secondary"
        onClick={onComplete}
        style={{ marginTop: 26, fontSize: '0.84rem' }}
      >
        Press Spacebar or Click to Skip Countdown
      </button>
    </div>
  );
}
