'use strict';

const { verifyAccessToken } = require('../lib/tokens');

/**
 * Middleware: extract and verify the JWT access token from HttpOnly cookie or
 * Authorization: Bearer header (for API clients).
 * Attaches req.user on success.
 */
function requireAuth(req, res, next) {
  let token = req.cookies?.ltk_access;

  if (!token) {
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7);
    }
  }

  if (!token) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub, email: payload.email, role: payload.role, provider: payload.provider || 'email' };
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token invalid or expired.' });
  }
}

/**
 * Middleware: allow through even without auth (attaches req.user if token exists).
 */
function optionalAuth(req, res, next) {
  let token = req.cookies?.ltk_access;
  if (!token) { return next(); }
  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub, email: payload.email, role: payload.role, provider: payload.provider || 'email' };
  } catch (_) { /* ignore */ }
  next();
}

/**
 * Middleware: ensure req.user.role is 'admin'
 */
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden' });
  }
  next();
}

module.exports = { requireAuth, optionalAuth, requireAdmin };
