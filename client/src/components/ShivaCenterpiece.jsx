import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { soundEngine } from '../audio/SoundEngine.js';

const TELEMETRY_LINES = [
  'Om Namah! Pick a cosmic arcade mode below.',
  'Third-eye gaze tracking: synchronized ✨',
  'HMAC-SHA256 seals keep every puzzle fair!',
  'Test your reflexes in 1v1 SSE Multiplayer Duel!'
];

export default function ShivaCenterpiece({ activeModeName }) {
  const containerRef = useRef(null);
  const [gaze, setGaze] = useState({ x: 0, y: 0 });
  const [speechIdx, setSpeechIdx] = useState(0);
  const [pulseBoost, setPulseBoost] = useState(false);

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / 260));
      const dy = Math.max(-1, Math.min(1, (e.clientY - cy) / 260));
      setGaze({ x: dx * 5.5, y: dy * 4.5 });
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setSpeechIdx((prev) => (prev + 1) % TELEMETRY_LINES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const handleInteract = () => {
    setPulseBoost(true);
    setSpeechIdx((prev) => (prev + 1) % TELEMETRY_LINES.length);
    soundEngine.playDamaruPulse(true);
    setTimeout(() => setPulseBoost(false), 550);
  };

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px 8px 8px',
        userSelect: 'none'
      }}
    >
      {/* Speech Telemetry Bubble */}
      <motion.div
        key={activeModeName || speechIdx}
        initial={{ opacity: 0, y: 8, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.3 }}
        style={{
          marginBottom: 10,
          padding: '8px 16px',
          borderRadius: 999,
          background: 'rgba(15, 23, 42, 0.88)',
          border: '1px solid rgba(251, 191, 36, 0.45)',
          color: '#fef08a',
          fontSize: '0.84rem',
          fontWeight: 600,
          boxShadow: '0 8px 24px rgba(245, 158, 11, 0.2)',
          textAlign: 'center',
          maxWidth: 340
        }}
      >
        🔱 {activeModeName ? `Mode armed: ${activeModeName}!` : TELEMETRY_LINES[speechIdx]}
      </motion.div>

      {/* Revolving Holographic Cosmic Rings + Cartoon Shiva */}
      <motion.div
        onClick={handleInteract}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        animate={pulseBoost ? { y: [-2, -14, 0], rotate: [0, -3, 3, 0] } : {}}
        transition={{ duration: 0.45 }}
        style={{
          position: 'relative',
          width: 270,
          height: 270,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer'
        }}
        title="Click Little Shiva for a cosmic Damaru pulse!"
      >
        {/* Ambient cosmic halo */}
        <div
          style={{
            position: 'absolute',
            inset: 14,
            borderRadius: '50%',
            background:
              'radial-gradient(circle, rgba(56,189,248,0.28) 0%, rgba(168,85,247,0.2) 52%, transparent 72%)',
            filter: 'blur(10px)'
          }}
        />

        {/* Outer Orbital Ring */}
        <div
          className="orbit-ring"
          style={{
            position: 'absolute',
            inset: 4,
            borderRadius: '50%',
            border: '1.5px dashed rgba(56, 189, 248, 0.45)'
          }}
        >
          <span style={{ position: 'absolute', top: -11, left: '50%', transform: 'translateX(-50%)', fontSize: 18 }}>
            🔱
          </span>
          <span style={{ position: 'absolute', bottom: -11, left: '50%', transform: 'translateX(-50%)', fontSize: 18 }}>
            🍌
          </span>
        </div>

        {/* Inner Orbital Ring */}
        <div
          className="orbit-ring-reverse"
          style={{
            position: 'absolute',
            inset: 28,
            borderRadius: '50%',
            border: '1.5px solid rgba(251, 191, 36, 0.35)'
          }}
        >
          <span style={{ position: 'absolute', top: '50%', left: -11, transform: 'translateY(-50%)', fontSize: 17 }}>
            🌙
          </span>
          <span style={{ position: 'absolute', top: '50%', right: -11, transform: 'translateY(-50%)', fontSize: 17 }}>
            🥁
          </span>
        </div>

        {/* Playful 3D-Styled Cosmic Cartoon Shiva SVG */}
        <svg
          className="float-slow"
          viewBox="0 0 220 220"
          width="206"
          height="206"
          style={{ position: 'relative', zIndex: 2, filter: 'drop-shadow(0 14px 24px rgba(15, 23, 42, 0.7))' }}
        >
          <defs>
            <radialGradient id="shivaSkin" cx="42%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#7dd3fc" />
              <stop offset="65%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#1e3a8a" />
            </radialGradient>
            <linearGradient id="shivaHair" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#312e81" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
            <linearGradient id="tigerCloth" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#ea580c" />
            </linearGradient>
            <radialGradient id="chakraGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="55%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Top Hair Bun (Jata) */}
          <ellipse cx="110" cy="40" rx="26" ry="20" fill="url(#shivaHair)" stroke="#4f46e5" strokeWidth="2" />
          {/* Cute Crescent Moon on Jata */}
          <path
            d="M122 25 C113 28, 113 42, 124 45 C116 44, 110 37, 112 30 C114 25, 118 23, 122 25 Z"
            fill="#fde047"
          />

          {/* Main Hair Crown */}
          <path
            d="M64 78 C64 46, 156 46, 156 78 C156 96, 64 96, 64 78 Z"
            fill="url(#shivaHair)"
          />

          {/* Ears */}
          <circle cx="62" cy="96" r="10" fill="url(#shivaSkin)" />
          <circle cx="158" cy="96" r="10" fill="url(#shivaSkin)" />
          {/* Cute Golden Earrings */}
          <circle cx="62" cy="103" r="4.5" fill="none" stroke="#fbbf24" strokeWidth="2.5" />
          <circle cx="158" cy="103" r="4.5" fill="none" stroke="#fbbf24" strokeWidth="2.5" />

          {/* Cartoon Body & Tiger-Stripe Robe */}
          <path
            d="M74 140 C74 128, 146 128, 146 140 L156 196 C156 206, 64 206, 64 196 Z"
            fill="url(#tigerCloth)"
            stroke="#fde047"
            strokeWidth="2"
          />
          {/* Playful Scarf / Snake Motif */}
          <path
            d="M76 142 Q110 158 144 142"
            fill="none"
            stroke="#a855f7"
            strokeWidth="9"
            strokeLinecap="round"
          />
          {/* Rudraksha Beads */}
          <circle cx="92" cy="147" r="4" fill="#92400e" stroke="#fbbf24" strokeWidth="1" />
          <circle cx="104" cy="151" r="4" fill="#92400e" stroke="#fbbf24" strokeWidth="1" />
          <circle cx="116" cy="151" r="4" fill="#92400e" stroke="#fbbf24" strokeWidth="1" />
          <circle cx="128" cy="147" r="4" fill="#92400e" stroke="#fbbf24" strokeWidth="1" />

          {/* Pulsing Cosmic Chakra Reactor */}
          <circle cx="110" cy="175" r="18" fill="url(#chakraGlow)" opacity={pulseBoost ? 1 : 0.78}>
            <animate attributeName="r" values="15;20;15" dur="2.2s" repeatCount="indefinite" />
          </circle>
          <circle cx="110" cy="175" r="8" fill="#e0f2fe" stroke="#fbbf24" strokeWidth="2" />

          {/* Head */}
          <ellipse cx="110" cy="96" rx="46" ry="42" fill="url(#shivaSkin)" stroke="#bae6fd" strokeWidth="2" />

          {/* Tripundra (3 sacred forehead lines) */}
          <path d="M93 68 Q110 65 127 68" stroke="#f8fafc" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <path d="M95 73 Q110 70 125 73" stroke="#f8fafc" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <path d="M97 78 Q110 75 123 78" stroke="#f8fafc" strokeWidth="2.5" fill="none" strokeLinecap="round" />

          {/* Glowing Third Eye (Trinetra) with subtle gaze */}
          <ellipse cx="110" cy="73" rx="6.5" ry="4" fill="#fef08a" stroke="#f97316" strokeWidth="1.5" />
          <circle cx={110 + gaze.x * 0.3} cy={73 + gaze.y * 0.25} r="2.2" fill="#dc2626" />

          {/* Big Expressive Cartoon Eyes with Interactive Gaze */}
          <ellipse cx="90" cy="96" rx="11" ry="12" fill="#ffffff" />
          <ellipse cx="130" cy="96" rx="11" ry="12" fill="#ffffff" />
          <circle cx={90 + gaze.x} cy={96 + gaze.y} r="6.2" fill="#0f172a" />
          <circle cx={130 + gaze.x} cy={96 + gaze.y} r="6.2" fill="#0f172a" />
          <circle cx={88 + gaze.x} cy={93 + gaze.y} r="2.2" fill="#ffffff" />
          <circle cx={128 + gaze.x} cy={93 + gaze.y} r="2.2" fill="#ffffff" />

          {/* Rosy Cheeks & Happy Smile */}
          <ellipse cx="77" cy="108" rx="6" ry="3.5" fill="#f472b6" opacity="0.55" />
          <ellipse cx="143" cy="108" rx="6" ry="3.5" fill="#f472b6" opacity="0.55" />
          <path
            d="M97 115 Q110 126 123 115"
            fill="none"
            stroke="#0f172a"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </svg>
      </motion.div>
    </div>
  );
}
