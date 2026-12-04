import crypto from 'node:crypto';

const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const AUTH_SECRET =
  process.env.ADMIN_AUTH_SECRET || `${ADMIN_USER}:${ADMIN_PASSWORD}:bingkaikita-secret`;
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

const revokedTokens = new Set();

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

function signPayload(payloadB64) {
  return crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(payloadB64)
    .digest('base64url');
}

function verifyToken(token) {
  if (!token || revokedTokens.has(token)) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  const expectedSig = signPayload(payloadB64);
  if (sig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8'));
    if (!payload.exp || payload.exp <= Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function verifyAdminCredentials(username, password) {
  return username === ADMIN_USER && password === ADMIN_PASSWORD;
}

export function createAdminSession(username) {
  const payload = {
    username,
    role: 'admin',
    exp: Date.now() + SESSION_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function revokeAdminSession(token) {
  if (token) {
    revokedTokens.add(token);
  }
}

/**
 * Middleware: attaches `req.auth` with role 'admin' or 'user'.
 */
export function attachUserRole(req, _res, next) {
  const token = extractToken(req);
  const payload = verifyToken(token);
  if (payload && payload.role === 'admin') {
    req.auth = { role: 'admin', username: payload.username, token };
    return next();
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
