const API_BASE = import.meta.env.VITE_API_URL || '';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  getHealth: () => request('/api/health'),

  // Auth / Virtual Identity
  getMe: () => request('/api/auth/me'),
  register: (payload) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  googleLogin: (credential) =>
    request('/api/auth/google', { method: 'POST', body: JSON.stringify({ credential }) }),
  guestLogin: (username) =>
    request('/api/auth/guest', { method: 'POST', body: JSON.stringify({ username }) }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),

  // Puzzles (HMAC sealed)
  getNextPuzzle: (mode = 'SPEED_RUSH', fallback = false) =>
    request(`/api/puzzles/next?mode=${encodeURIComponent(mode)}${fallback ? '&fallback=1' : ''}`),
  verifyPuzzle: (payload) =>
    request('/api/puzzles/verify', { method: 'POST', body: JSON.stringify(payload) }),

  // Matches & Leaderboard
  saveMatch: (payload) =>
    request('/api/matches', { method: 'POST', body: JSON.stringify(payload) }),
  getLeaderboard: (mode = 'ALL') =>
    request(`/api/leaderboard?mode=${encodeURIComponent(mode)}&limit=20`),

  // Telemetry
  recordTelemetry: (eventType, payload) =>
    request('/api/telemetry', { method: 'POST', body: JSON.stringify({ eventType, payload }) }),

  // Multiplayer Rooms
  createRoom: (durationMinutes) =>
    request('/api/rooms', { method: 'POST', body: JSON.stringify({ durationMinutes }) }),
  getRoom: (code) => request(`/api/rooms/${encodeURIComponent(code)}`),
  joinRoom: (code) => request(`/api/rooms/${encodeURIComponent(code)}/join`, { method: 'POST' }),
  getRoomPuzzle: (code) => request(`/api/rooms/${encodeURIComponent(code)}/puzzle`, { method: 'POST' }),
  solveRoomPuzzle: (code, payload) =>
    request(`/api/rooms/${encodeURIComponent(code)}/solve`, { method: 'POST', body: JSON.stringify(payload) }),
  forfeitRoom: (code) => request(`/api/rooms/${encodeURIComponent(code)}/forfeit`, { method: 'POST' }),
  getRoomStreamUrl: (code) => `${API_BASE}/api/rooms/${encodeURIComponent(code)}/stream`
};
