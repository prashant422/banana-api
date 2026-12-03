import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Sparkles, UserCheck, X } from 'lucide-react';
import { EVENT_TYPES } from '@shiva-banana/shared';
import { api } from '../services/api.js';
import { eventBus } from '../events/CustomEventBus.js';
import GoogleSignInButton from './GoogleSignInButton.jsx';

export default function IdentityPromptModal({ open, onClose, onAuthenticated }) {
  const [tab, setTab] = useState('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [guestName, setGuestName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const completeAuth = (user, method) => {
    eventBus.emit(EVENT_TYPES.AUTH_CHANGED, { userId: user.id, username: user.username, method });
    onAuthenticated(user);
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data =
        tab === 'register'
          ? await api.register({ username, email, password })
          : await api.login({ email, password });
      completeAuth(data.user, tab);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGuestPlay = async () => {
    setError('');
    setLoading(true);
    try {
      const data = await api.guestLogin(guestName.trim() || undefined);
      completeAuth(data.user, 'guest');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleCredential = async (credential) => {
    setError('');
    setLoading(true);
    try {
      const data = await api.googleLogin(credential);
      completeAuth(data.user, 'google-oidc');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 90,
        background: 'rgba(5, 3, 15, 0.82)',
        backdropFilter: 'blur(12px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="glass-panel"
        style={{ width: '100%', maxWidth: 460, padding: 26, position: 'relative' }}
      >
        <button
          type="button"
          onClick={onClose}
          style={{
            position: 'absolute',
            top: 16,
            right: 16,
            background: 'transparent',
            border: 'none',
            color: '#94a3b8',
            cursor: 'pointer'
          }}
          aria-label="Close identity modal"
        >
          <X size={20} />
        </button>

        <div className="shiva-pill" style={{ marginBottom: 10 }}>
          <ShieldCheck size={14} /> VIRTUAL IDENTITY GATEWAY
        </div>
        <h2 className="cartoon-font" style={{ margin: '0 0 6px', fontSize: '1.55rem', color: '#fef08a' }}>
          Choose Your Cosmic Identity
        </h2>
        <p style={{ margin: '0 0 18px', fontSize: '0.88rem', color: '#cbd5e1' }}>
          Secured with HttpOnly JWT cookies, bcryptjs (10 rounds), and Google OAuth 2.0 / OIDC.
        </p>

        {/* Google OAuth Button */}
        <div style={{ marginBottom: 16 }}>
          <GoogleSignInButton onCredential={handleGoogleCredential} onError={setError} />
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            margin: '14px 0',
            color: '#64748b',
            fontSize: '0.78rem'
          }}
        >
          <div style={{ flex: 1, height: 1, background: 'rgba(148,163,184,0.22)' }} />
          OR EMAIL / PASSWORD
          <div style={{ flex: 1, height: 1, background: 'rgba(148,163,184,0.22)' }} />
        </div>

        {/* Login / Register Toggle */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <button
            type="button"
            className={tab === 'login' ? 'btn-cosmic' : 'btn-secondary'}
            style={{ flex: 1, padding: '8px 12px' }}
            onClick={() => {
              setTab('login');
              setError('');
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={tab === 'register' ? 'btn-cosmic' : 'btn-secondary'}
            style={{ flex: 1, padding: '8px 12px' }}
            onClick={() => {
              setTab('register');
              setError('');
            }}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {tab === 'register' && (
            <input
              type="text"
              placeholder="Warrior Name (e.g. LittleShiva)"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              style={inputStyle}
            />
          )}
          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={inputStyle}
          />
          <input
            type="password"
            placeholder="Password (min 6 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={inputStyle}
          />

          {error && (
            <div
              style={{
                padding: '9px 12px',
                borderRadius: 10,
                background: 'rgba(239, 68, 68, 0.16)',
                border: '1px solid rgba(248, 113, 113, 0.5)',
                color: '#fecaca',
                fontSize: '0.84rem'
              }}
            >
              {error}
            </div>
          )}

          <button type="submit" className="btn-cosmic" disabled={loading} style={{ width: '100%' }}>
            <UserCheck size={17} />
            {loading ? 'Authenticating...' : tab === 'register' ? 'Register & Enter' : 'Sign In'}
          </button>
        </form>

        {/* Instant Guest Identity */}
        <div
          style={{
            marginTop: 18,
            paddingTop: 16,
            borderTop: '1px solid rgba(148,163,184,0.2)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8
          }}
        >
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              type="text"
              placeholder="Optional Guest Nickname"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              style={{ ...inputStyle, flex: 1 }}
            />
            <button type="button" className="btn-secondary" disabled={loading} onClick={handleGuestPlay}>
              <Sparkles size={16} /> Guest Play
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

const inputStyle = {
  width: '100%',
  padding: '10px 14px',
  borderRadius: 12,
  border: '1px solid rgba(129, 140, 248, 0.35)',
  background: 'rgba(15, 23, 42, 0.82)',
  color: '#f8fafc',
  fontSize: '0.92rem',
  outline: 'none'
};
