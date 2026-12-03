/**
 * Hand-crafted decoupled Pub/Sub Event Bus (EventEmitter pattern).
 * Decouples puzzle interactions, Web Audio synthesizer, and telemetry audits
 * without tight component coupling.
 */
class CustomEventBus {
  constructor() {
    this.listeners = new Map();
    this.history = [];
    this.maxHistory = 80;
  }

  on(eventType, handler) {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, new Set());
    }
    this.listeners.get(eventType).add(handler);
    return () => this.off(eventType, handler);
  }

  once(eventType, handler) {
    const unsubscribe = this.on(eventType, (payload, meta) => {
      unsubscribe();
      handler(payload, meta);
    });
    return unsubscribe;
  }

  off(eventType, handler) {
    const bucket = this.listeners.get(eventType);
    if (bucket) {
      bucket.delete(handler);
      if (bucket.size === 0) {
        this.listeners.delete(eventType);
      }
    }
  }

  emit(eventType, payload = {}) {
    const meta = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      eventType,
      timestamp: new Date().toISOString(),
      payload
    };

    this.history.unshift(meta);
    if (this.history.length > this.maxHistory) {
      this.history.pop();
    }

    const exact = this.listeners.get(eventType);
    if (exact) {
      for (const handler of exact) {
        try {
          handler(payload, meta);
        } catch (err) {
          console.error(`[EventBus:${eventType}] listener error:`, err);
        }
      }
    }

    const wildcard = this.listeners.get('*');
    if (wildcard) {
      for (const handler of wildcard) {
        try {
          handler(payload, meta);
        } catch (err) {
          console.error('[EventBus:*] listener error:', err);
        }
      }
    }

    return meta;
  }

  getHistory() {
    return [...this.history];
  }

  clearHistory() {
    this.history = [];
  }
}

export const eventBus = new CustomEventBus();
export default eventBus;
