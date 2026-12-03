# Shiva's Cosmic Banana Quest

A full-stack **Playful Cosmic Cartoon Shiva** math puzzle arcade built as an **npm workspaces monorepo** (`client/`, `server/`, `shared/`) following **Gitflow** (`main`, `develop`, `feature/*`) and **Conventional Commits**.

## Architecture & Academic Competencies

1. **Version Control (Gitflow & Monorepo)**
   - Workspaces: `shared/` (`@shiva-banana/shared`), `server/` (`@shiva-banana/server`), `client/` (`@shiva-banana/client`).
   - Branches: `main` (release), `develop` (primary integration), and isolated `feature/*` branches.
2. **Event-Driven Architecture (EDA)**
   - `client/src/events/CustomEventBus.js`: Zero-dependency Pub/Sub EventEmitter decoupling gameplay, audio synthesis, and telemetry audits.
   - `client/src/audio/SoundEngine.js`: Real-time polyphonic Web Audio API synthesizer (sine/triangle/square oscillators & ADSR envelopes) driven by EventBus signals.
   - `server/src/services/multiplayerService.js`: Server-Sent Events (`/api/rooms/:code/stream`) powering real-time 1v1 duels with auto-win forfeit detection.
3. **Interoperability & Distributed Systems**
   - Consumes Marc Conrad's Banana API (`https://marcconrad.com/uob/banana/api.php?out=json`).
   - Fault-tolerant procedural Shiva Cartoon SVG fallback (`generateProceduralShivaSvgPuzzle`) when the remote API is unreachable.
   - HMAC-SHA256 cryptographic sealing (`server/src/security/hmacSeal.js`) with single-use nonce anti-replay.
4. **Virtual Identity & Information Security**
   - Google OAuth 2.0 / OpenID Connect (`google-auth-library` + Google Identity Services SDK).
   - Email/Password registration & login with `bcryptjs` (salt rounds = 10) and Guest Identity tokens (`crypto.randomBytes`).
   - Stateless JWT inside `HttpOnly` cookies, `express-rate-limit`, `helmet`, and RBAC (`admin` vs. `player` vs. `guest`).

## Getting Started

1. Copy `.env.example` to `.env` (and configure `GOOGLE_CLIENT_ID` / `VITE_GOOGLE_CLIENT_ID` if using Google Sign-In).
2. Install workspace dependencies:
   ```bash
   npm install
   ```
3. Run tests across `shared/` and `server/`:
   ```bash
   npm test
   ```
4. Launch both backend (`:4000`) and Vite frontend (`:5173`):
   ```bash
   npm run dev
   ```
