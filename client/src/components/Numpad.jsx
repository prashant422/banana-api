import React, { useEffect } from 'react';
import { motion } from 'framer-motion';

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];

export default function Numpad({ onSelect, disabled = false, activeDigit = null }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (disabled) return;
      if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        onSelect(Number(e.key));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onSelect, disabled]);

  return (
    <div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
          gap: 10
        }}
      >
        {DIGITS.map((digit) => {
          const isSelected = activeDigit === digit;
          return (
            <motion.button
              key={digit}
              type="button"
              disabled={disabled}
              whileHover={disabled ? undefined : { scale: 1.05, y: -2 }}
              whileTap={disabled ? undefined : { scale: 0.94 }}
              onClick={() => onSelect(digit)}
              className="cartoon-font"
              style={{
                height: 56,
                borderRadius: 16,
                border: isSelected
                  ? '2px solid #fbbf24'
                  : '1.5px solid rgba(129, 140, 248, 0.35)',
                background: isSelected
                  ? 'linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)'
                  : 'linear-gradient(180deg, rgba(49, 46, 129, 0.85) 0%, rgba(30, 27, 75, 0.95) 100%)',
                color: isSelected ? '#0b071c' : '#f8fafc',
                fontSize: '1.35rem',
                fontWeight: 700,
                cursor: disabled ? 'not-allowed' : 'pointer',
                opacity: disabled ? 0.55 : 1,
                boxShadow: '0 6px 14px rgba(4, 2, 18, 0.45)'
              }}
            >
              {digit}
            </motion.button>
          );
        })}
      </div>
      <div style={{ marginTop: 8, textAlign: 'center', fontSize: '0.78rem', color: '#a5b4fc' }}>
        Tip: Tap a cosmic tile or press keys <span className="mono-font">0–9</span> on your keyboard
      </div>
    </div>
  );
}
