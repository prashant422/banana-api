import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export default function FloatingPoints({ items = [] }) {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'visible',
        zIndex: 20
      }}
    >
      <AnimatePresence>
        {items.map((item) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 16, scale: 0.75 }}
            animate={{ opacity: 1, y: -48, scale: 1.08 }}
            exit={{ opacity: 0, y: -90, scale: 0.9 }}
            transition={{ duration: 0.85, ease: 'easeOut' }}
            className="cartoon-font"
            style={{
              position: 'absolute',
              padding: '8px 18px',
              borderRadius: 999,
              background: item.correct
                ? 'linear-gradient(135deg, #fbbf24 0%, #f97316 100%)'
                : 'linear-gradient(135deg, #f87171 0%, #dc2626 100%)',
              color: item.correct ? '#09061a' : '#ffffff',
              fontWeight: 800,
              fontSize: '1.15rem',
              boxShadow: '0 10px 28px rgba(0, 0, 0, 0.45)'
            }}
          >
            {item.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
