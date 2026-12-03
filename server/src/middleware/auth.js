import jwt from 'jsonwebtoken';
import { config } from '../config.js';

/**
 * Signs a stateless JWT and stores it inside an HttpOnly cookie.
 */
export function signAuthCookie(res, user) {
  const token = jwt.sign(
    {
      sub: user.id,
      username: user.username,
      role: user.role,
      isGuest: Boolean(user.is_guest ?? user.isGuest)
    },
    config.jwtSecret,
    { expiresIn: '7d' }
  );

  res.cookie(config.cookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.nodeEnv === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/'
  });

  return token;
}

export function clearAuthCookie(res) {
  res.clearCookie(config.cookieName, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.nodeEnv === 'production',
    path: '/'
  });
}

function extractUserFromRequest(req) {
  const cookieToken = req.cookies?.[config.cookieName];
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
  const token = cookieToken || bearerToken;
  if (!token) return null;

  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    return {
      id: decoded.sub,
      username: decoded.username,
      role: decoded.role,
      isGuest: Boolean(decoded.isGuest)
    };
  } catch {
    return null;
  }
}

export function optionalAuth(req, _res, next) {
  req.user = extractUserFromRequest(req);
  next();
}

export function requireAuth(req, res, next) {
  const user = extractUserFromRequest(req);
  if (!user) {
    return res.status(401).json({ error: 'Authentication required. Please sign in or play as Guest.' });
  }
  req.user = user;
  return next();
}

/**
 * Role-Based Access Control (RBAC) middleware (e.g., Admin vs. Player).
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Forbidden: requires role [${allowedRoles.join(' or ')}], current role is '${req.user.role}'.`
      });
    }
    return next();
  };
}
