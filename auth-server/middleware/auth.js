'use strict';

const db = require('../db');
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
    const user = db.get('SELECT disabled, role FROM users WHERE id = ?', [payload.sub]);
    if (!user || user.disabled) {
      return res.status(401).json({ error: 'Account is disabled or does not exist.' });
    }
    req.user = { id: payload.sub, email: payload.email, role: user.role, provider: payload.provider || 'email' };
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
    const user = db.get('SELECT disabled, role FROM users WHERE id = ?', [payload.sub]);
    if (user && !user.disabled) {
      req.user = { id: payload.sub, email: payload.email, role: user.role, provider: payload.provider || 'email' };
    }
  } catch (_) { /* ignore */ }
  next();
}

/**
 * Middleware: ensure req.user.role is 'admin'
 */
function requireAdmin(req, res, next) {
  if (!req.user || !['admin', 'manager', 'super_admin'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  next();
}

module.exports = { requireAuth, optionalAuth, requireAdmin };
