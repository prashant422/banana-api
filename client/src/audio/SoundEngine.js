import { EVENT_TYPES } from '@shiva-banana/shared';
import { eventBus } from '../events/CustomEventBus.js';

/**
 * Web Audio API Polyphonic Sound Engine driven purely by CustomEventBus signals.
 * Synthesizes cosmic chimes, damaru percussion, countdown ticks, and victory arpeggios
 * using sine/square/triangle oscillators and ADSR gain envelopes (no external audio files).
 */
class ShivaSoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.initialized = false;
    this.unsubscribers = [];
  }

  ensureContext() {
    if (this.muted) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone({ freq = 440, endFreq = null, type = 'sine', duration = 0.22, gainPeak = 0.14, delay = 0 }) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playDamaruPulse(high = false) {
    this.playTone({
      freq: high ? 240 : 165,
      endFreq: high ? 130 : 75,
      type: 'triangle',
      duration: 0.16,
      gainPeak: 0.2
    });
  }

  playSolveChime(streak = 1) {
    const boost = Math.min(streak, 8) * 22;
    const notes = [523.25 + boost, 659.25 + boost, 783.99 + boost];
    notes.forEach((n, idx) => {
      this.playTone({
        freq: n,
        type: idx === 2 ? 'triangle' : 'sine',
        duration: 0.22,
        gainPeak: 0.12,
        delay: idx * 0.055
      });
    });
  }

  playFailBuzz() {
    this.playTone({
      freq: 190,
      endFreq: 110,
      type: 'square',
      duration: 0.24,
      gainPeak: 0.07
    });
    this.playDamaruPulse(false);
  }

  playCountdownTick(step) {
    if (step === 'SOLVE!') {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        this.playTone({ freq, type: 'triangle', duration: 0.28, gainPeak: 0.13, delay: i * 0.04 });
      });
    } else {
      this.playDamaruPulse(true);
      this.playTone({ freq: 440, type: 'sine', duration: 0.12, gainPeak: 0.1 });
    }
  }

  playVictoryFanfare() {
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    fanfare.forEach((freq, idx) => {
      this.playTone({
        freq,
        type: idx % 2 === 0 ? 'sine' : 'triangle',
        duration: 0.34,
        gainPeak: 0.12,
        delay: idx * 0.09
      });
    });
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    eventBus.emit(EVENT_TYPES.AUDIO_TOGGLED, { muted: this.muted });
  }

  isMuted() {
    return this.muted;
  }

  init() {
    if (this.initialized) return;
    this.initialized = true;

    this.unsubscribers.push(
      eventBus.on(EVENT_TYPES.PUZZLE_SOLVED, ({ streak = 1 }) => this.playSolveChime(streak)),
      eventBus.on(EVENT_TYPES.PUZZLE_FAILED, () => this.playFailBuzz()),
      eventBus.on(EVENT_TYPES.COUNTDOWN_TICK, ({ step }) => this.playCountdownTick(step)),
      eventBus.on(EVENT_TYPES.GAME_STARTED, () => this.playDamaruPulse(true)),
      eventBus.on(EVENT_TYPES.GAME_ENDED, () => this.playVictoryFanfare()),
      eventBus.on(EVENT_TYPES.MULTIPLAYER_EVENT, ({ type }) => {
        if (type === 'score') {
          this.playTone({ freq: 620, type: 'sine', duration: 0.14, gainPeak: 0.08 });
        } else if (type === 'forfeit') {
          this.playVictoryFanfare();
        }
      })
    );
  }
}

export const soundEngine = new ShivaSoundEngine();
export default soundEngine;
