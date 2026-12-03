import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Award, RotateCcw, Trophy } from 'lucide-react';
import { GAME_MODES, computeGradeTier } from '@shiva-banana/shared';
import { api } from '../services/api.js';

export default function GameOverModal({
  summary,
  user,
  onPlayAgain,
  onReturnDashboard,
  onNeedAuth
}) {
  const [saving, setSaving] = useState(false);
  const [savedStatus, setSavedStatus] = useState('');

  const accuracy =
    summary.attemptedCount > 0
      ? Math.round((summary.solvedCount / summary.attemptedCount) * 1000) / 10
      : 0;
  const tier = computeGradeTier(summary.score, accuracy);
  const modeMeta = GAME_MODES[summary.mode] || GAME_MODES.SPEED_RUSH;

  useEffect(() => {
    confetti({
      particleCount: tier.grade === 'S' || tier.grade === 'A' ? 110 : 55,
      spread: 75,
      origin: { y: 0.6 },
      colors: ['#fbbf24', '#38bdf8', '#a855f7', '#ec4899']
    });
  }, [tier.grade]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setSaving(true);
    api
      .saveMatch({
        mode: summary.mode,
        score: summary.score,
        solvedCount: summary.solvedCount,
        attemptedCount: summary.attemptedCount,
        bestStreak: summary.bestStreak,
        durationMs: summary.durationMs
      })
      .then(() => {
        if (!cancelled) setSavedStatus('Saved to Kailash Leaderboard!');
      })
      .catch((err) => {
        if (!cancelled) setSavedStatus(`Could not save: ${err.message}`);
      })
      .finally(() => {
        if (!cancelled) setSaving(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user, summary]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      className="glass-panel"
      style={{
        maxWidth: 560,
        margin: '0 auto',
        padding: 30,
        textAlign: 'center'
      }}
    >
      <div className="shiva-pill" style={{ marginBottom: 12 }}>
        <Trophy size={14} /> {modeMeta.name} Complete
      </div>

      <motion.div
        initial={{ scale: 0.5, rotate: -12 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 280, damping: 14 }}
        className="cartoon-font"
        style={{
          width: 108,
          height: 108,
          margin: '8px auto 14px',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '3.6rem',
          fontWeight: 800,
          color: '#09061a',
          background: `radial-gradient(circle, ${tier.color}, #f59e0b)`,
          boxShadow: `0 0 38px ${tier.color}66`
        }}
      >
        {tier.grade}
      </motion.div>

      <h2 className="cartoon-font" style={{ margin: '0 0 4px', fontSize: '1.8rem', color: '#fef08a' }}>
        {tier.title}
      </h2>
      <p style={{ margin: '0 0 20px', color: '#cbd5e1', fontSize: '0.92rem' }}>
        {summary.reason || 'Cosmic session concluded!'}
      </p>

      {/* Stats Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: 12,
          marginBottom: 20
        }}
      >
        <StatBox label="Final Score" value={`${summary.score.toLocaleString()} PTS`} highlight />
        <StatBox label="Accuracy" value={`${accuracy}%`} />
        <StatBox label="Solved / Tried" value={`${summary.solvedCount} / ${summary.attemptedCount}`} />
        <StatBox label="Best Streak" value={`${summary.bestStreak}🔥`} />
      </div>

      {/* Persistence Banner */}
      <div
        style={{
          padding: '10px 14px',
          borderRadius: 12,
          marginBottom: 20,
          background: 'rgba(15, 23, 42, 0.72)',
          border: '1px solid rgba(129, 140, 248, 0.25)',
          fontSize: '0.86rem',
          color: '#bae6fd'
        }}
      >
        {user ? (
          saving ? (
            'Persisting match to SQLite3 leaderboard...'
          ) : (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Award size={16} color="#fbbf24" /> {savedStatus}
            </span>
          )
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <span>Sign in or play as Guest to save scores!</span>
            <button type="button" className="btn-secondary" onClick={onNeedAuth} style={{ padding: '6px 12px' }}>
              Sign In
            </button>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
        <button type="button" className="btn-cosmic" onClick={onPlayAgain}>
          <RotateCcw size={17} /> Play Again
        </button>
        <button type="button" className="btn-secondary" onClick={onReturnDashboard}>
          Back to Dashboard
        </button>
      </div>
    </motion.div>
  );
}

function StatBox({ label, value, highlight = false }) {
  return (
    <div
      style={{
        padding: '12px 14px',
        borderRadius: 14,
        background: 'rgba(15, 23, 42, 0.7)',
        border: highlight ? '1px solid rgba(251, 191, 36, 0.5)' : '1px solid rgba(129, 140, 248, 0.25)'
      }}
    >
      <div style={{ fontSize: '0.76rem', color: '#94a3b8', marginBottom: 4 }}>{label}</div>
      <div
        className="mono-font"
        style={{ fontSize: '1.15rem', fontWeight: 700, color: highlight ? '#fbbf24' : '#f8fafc' }}
      >
        {value}
      </div>
    </div>
  );
}
