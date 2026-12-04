import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { config } from './config.js';
import { Database } from './db/database.js';
import { getBananaApiStatus } from './services/bananaService.js';
import { MultiplayerRoomManager } from './services/multiplayerService.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createPuzzleRouter } from './routes/puzzleRoutes.js';
import { createMatchRouter } from './routes/matchRoutes.js';
import { createRoomRouter } from './routes/roomRoutes.js';

export async function createApp({ dbPath = config.dbPath, enableRateLimit = true } = {}) {
  const db = new Database(dbPath);
  await db.init();

  const roomManager = new MultiplayerRoomManager();
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' }
    })
  );
  app.use(
    cors({
      origin: config.clientOrigin,
      credentials: true
    })
  );
  app.use(express.json({ limit: '128kb' }));
  app.use(cookieParser());

  const apiLimiter = enableRateLimit
    ? rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 600,
        standardHeaders: true,
        legacyHeaders: false
      })
    : (_req, _res, next) => next();

  const authLimiter = enableRateLimit
    ? rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 60,
        standardHeaders: true,
        legacyHeaders: false,
        message: { error: 'Too many authentication attempts. Please try again shortly.' }
      })
    : (_req, _res, next) => next();

  app.use('/api', apiLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      theme: 'shiva-cartoon',
      bananaApi: getBananaApiStatus(),
      googleOAuthConfigured: Boolean(config.googleClientId),
      timestamp: new Date().toISOString()
    });
  });

  app.use('/api/auth', createAuthRouter(db, authLimiter));
  app.use('/api/puzzles', createPuzzleRouter());
  app.use('/api', createMatchRouter(db));
  app.use('/api/rooms', createRoomRouter(roomManager));

  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const clientDistDir = path.resolve(__dirname, '../../client/dist');
  const clientIndexHtml = path.join(clientDistDir, 'index.html');

  if (config.nodeEnv === 'production' && fs.existsSync(clientIndexHtml)) {
    app.use(express.static(clientDistDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      return res.sendFile(clientIndexHtml);
    });
  } else {
    app.get('/', (_req, res) => {
      res.redirect(config.clientOrigin);
    });
  }

  app.use((err, _req, res, _next) => {
    console.error('[Server Error]', err);
    res.status(err.statusCode || 500).json({
      error: err.message || 'Internal server error'
    });
  });

  return { app, db, roomManager };
}
