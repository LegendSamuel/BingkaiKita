import crypto from 'node:crypto';

const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

// Active admin sessions: token -> { username, expiresAt }
const adminSessions = new Map();

function extractToken(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const headerToken = req.headers['x-admin-token'];
  if (typeof headerToken === 'string' && headerToken.trim()) {
    return headerToken.trim();
  }
  return null;
}

export function verifyAdminCredentials(username, password) {
  return username === ADMIN_USER && password === ADMIN_PASSWORD;
}

export function createAdminSession(username) {
  const token = crypto.randomBytes(24).toString('hex');
  adminSessions.set(token, {
    username,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });
  return token;
}

export function revokeAdminSession(token) {
  if (token) {
    adminSessions.delete(token);
  }
}

/**
 * Middleware: attaches `req.auth` with role 'admin' or 'user'.
 */
export function attachUserRole(req, _res, next) {
  const token = extractToken(req);
  if (token && adminSessions.has(token)) {
    const session = adminSessions.get(token);
    if (session.expiresAt > Date.now()) {
      req.auth = { role: 'admin', username: session.username, token };
      return next();
    }
    adminSessions.delete(token);
  }

  req.auth = { role: 'user', username: null, token: null };
  return next();
}

/**
 * Middleware: allows public users and admins.
 */
export function requireUser(req, res, next) {
  if (!req.auth || (req.auth.role !== 'user' && req.auth.role !== 'admin')) {
    return res.status(403).json({ error: 'Akses pengguna tidak valid.' });
  }
  return next();
}

/**
 * Middleware: restricts route to authenticated admins only.
 */
export function requireAdmin(req, res, next) {
  if (!req.auth || req.auth.role !== 'admin') {
    return res.status(401).json({
      error: 'Akses khusus Admin. Silakan masuk sebagai Admin terlebih dahulu.',
    });
  }
  return next();
}
