import { EVENT_TYPES } from '@shiva-banana/shared';
import { eventBus } from './CustomEventBus.js';
import { api } from '../services/api.js';

const AUDITED_EVENTS = new Set([
  EVENT_TYPES.GAME_STARTED,
  EVENT_TYPES.GAME_ENDED,
  EVENT_TYPES.PUZZLE_SOLVED,
  EVENT_TYPES.PUZZLE_FAILED,
  EVENT_TYPES.AUTH_CHANGED,
  EVENT_TYPES.MULTIPLAYER_EVENT
]);

class TelemetryAuditor {
  constructor() {
    this.initialized = false;
  }

  init() {
    if (this.initialized) return;
    this.initialized = true;

    eventBus.on('*', (payload, meta) => {
      if (!AUDITED_EVENTS.has(meta.eventType)) return;
      api.recordTelemetry(meta.eventType, payload).catch(() => {
        // Telemetry failures must never interrupt gameplay
      });
    });
  }
}

export const telemetryAuditor = new TelemetryAuditor();
export default telemetryAuditor;
