import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const devFallbackJwt = crypto.createHash('sha256').update('shiva-dev-jwt-secret').digest('hex');
const devFallbackHmac = crypto.createHash('sha256').update('shiva-dev-hmac-secret').digest('hex');

export const config = {
  port: Number(process.env.PORT) || 4000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET || devFallbackJwt,
  hmacSecret: process.env.HMAC_SECRET || devFallbackHmac,
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  dbPath: process.env.DB_PATH || path.resolve(__dirname, '../data/shiva_banana.sqlite3'),
  cookieName: 'shiva_auth_token',
  bcryptSaltRounds: 10
};
