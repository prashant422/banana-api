import React from 'react';
import { motion } from 'framer-motion';
import { REACTION_STATES } from '@shiva-banana/shared';

const STATE_META = {
  [REACTION_STATES.CALM]: {
    label: 'Dhyana Calm',
    border: 'rgba(56, 189, 248, 0.5)',
    glow: 'rgba(56, 189, 248, 0.22)'
  },
  [REACTION_STATES.FOCUSED]: {
    label: 'Trinetra Focus',
    border: 'rgba(251, 191, 36, 0.7)',
    glow: 'rgba(251, 191, 36, 0.28)'
  },
  [REACTION_STATES.CELEBRATORY]: {
    label: 'Tandava Streak!',
    border: 'rgba(236, 72, 153, 0.8)',
    glow: 'rgba(236, 72, 153, 0.35)'
  },
  [REACTION_STATES.DISAPPOINTED]: {
    label: 'Steady & Retry',
    border: 'rgba(248, 113, 113, 0.75)',
    glow: 'rgba(248, 113, 113, 0.28)'
  }
};

export default function ShivaReactionAvatar({ state = REACTION_STATES.CALM, streak = 0 }) {
  const meta = STATE_META[state] || STATE_META[REACTION_STATES.CALM];

  return (
    <motion.div
      key={state}
      initial={{ scale: 0.92 }}
      animate={{ scale: 1 }}
      transition={{ type: 'spring', stiffness: 320, damping: 18 }}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '8px 14px',
        borderRadius: 18,
        background: 'rgba(15, 23, 42, 0.78)',
        border: `1.5px solid ${meta.border}`,
        boxShadow: `0 0 22px ${meta.glow}`
      }}
    >
      <svg viewBox="0 0 80 80" width="52" height="52">
        <circle cx="40" cy="40" r="36" fill="#1e1b4b" stroke={meta.border} strokeWidth="2.5" />
        {/* Hair Bun + Moon */}
        <ellipse cx="40" cy="14" rx="12" ry="8" fill="#0f172a" />
        <path d="M46 8 C42 10, 42 16, 47 17 C43 17, 40 14, 41 11 C42 9, 44 8, 46 8 Z" fill="#fde047" />
        {/* Face */}
        <circle cx="40" cy="43" r="22" fill="#38bdf8" />
        {/* Third eye */}
        <ellipse
          cx="40"
          cy="31"
          rx="4"
          ry={state === REACTION_STATES.CELEBRATORY ? 3 : 2.2}
          fill={state === REACTION_STATES.DISAPPOINTED ? '#fca5a5' : '#fef08a'}
        />

        {/* Eyes based on reaction state */}
        {state === REACTION_STATES.CELEBRATORY ? (
          <>
            <path d="M27 42 Q31 36 35 42" stroke="#0f172a" strokeWidth="2.8" fill="none" strokeLinecap="round" />
            <path d="M45 42 Q49 36 53 42" stroke="#0f172a" strokeWidth="2.8" fill="none" strokeLinecap="round" />
            <path d="M31 51 Q40 60 49 51" stroke="#0f172a" strokeWidth="3" fill="none" strokeLinecap="round" />
          </>
        ) : state === REACTION_STATES.DISAPPOINTED ? (
          <>
            <circle cx="31" cy="42" r="3.5" fill="#0f172a" />
            <circle cx="49" cy="42" r="3.5" fill="#0f172a" />
            <path d="M26 36 L35 39" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
            <path d="M54 36 L45 39" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
            <path d="M33 55 Q40 49 47 55" stroke="#0f172a" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          </>
        ) : state === REACTION_STATES.FOCUSED ? (
          <>
            <circle cx="31" cy="42" r="4" fill="#ffffff" />
            <circle cx="49" cy="42" r="4" fill="#ffffff" />
            <circle cx="31" cy="42" r="2.2" fill="#0f172a" />
            <circle cx="49" cy="42" r="2.2" fill="#0f172a" />
            <path d="M34 52 L46 52" stroke="#0f172a" strokeWidth="2.6" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="31" cy="42" r="3.8" fill="#ffffff" />
            <circle cx="49" cy="42" r="3.8" fill="#ffffff" />
            <circle cx="31" cy="42" r="2" fill="#0f172a" />
            <circle cx="49" cy="42" r="2" fill="#0f172a" />
            <path d="M33 51 Q40 56 47 51" stroke="#0f172a" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          </>
        )}
      </svg>

      <div>
        <div style={{ fontSize: '0.78rem', color: '#cbd5e1', fontWeight: 600 }}>Shiva Aura</div>
        <div className="cartoon-font" style={{ fontSize: '0.95rem', fontWeight: 700, color: '#fde68a' }}>
          {meta.label}
        </div>
        <div className="mono-font" style={{ fontSize: '0.75rem', color: '#7dd3fc' }}>
          Streak: {streak}🔥
        </div>
      </div>
    </motion.div>
  );
}
