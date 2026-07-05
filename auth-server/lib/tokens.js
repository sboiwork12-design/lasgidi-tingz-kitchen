'use strict';

const jwt    = require('jsonwebtoken');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const db     = require('../db');

const ACCESS_SECRET  = process.env.JWT_SECRET;
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;
const ACCESS_TTL     = process.env.JWT_EXPIRES_IN         || '15m';
const REFRESH_TTL    = process.env.JWT_REFRESH_EXPIRES_IN || '7d';

// ─── SIGN ─────────────────────────────────────────────────────────────────────
function signAccessToken(user, provider = 'email') {
  console.log(`[Tokens] Signing access token for user ${user.email} (Provider: ${provider})`);
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role, provider: provider },
    ACCESS_SECRET,
    { expiresIn: ACCESS_TTL }
  );
}

function signRefreshToken(user, provider = 'email') {
  console.log(`[Tokens] Signing refresh token for user ${user.email} (Provider: ${provider})`);
  const token = jwt.sign(
    { sub: user.id, type: 'refresh', provider: provider },
    REFRESH_SECRET,
    { expiresIn: REFRESH_TTL }
  );
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  const exp  = new Date(Date.now() + parseTTLms(REFRESH_TTL)).toISOString();

  db.run(
    `INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)`,
    [uuidv4().replace(/-/g,''), user.id, hash, exp]
  );
  return token;
}

// ─── VERIFY ───────────────────────────────────────────────────────────────────
function verifyAccessToken(token) {
  return jwt.verify(token, ACCESS_SECRET);
}

function verifyRefreshToken(token) {
  const payload = jwt.verify(token, REFRESH_SECRET);
  const hash    = crypto.createHash('sha256').update(token).digest('hex');
  const row     = db.get(
    `SELECT * FROM refresh_tokens
     WHERE token_hash = ? AND revoked = 0 AND expires_at > datetime('now')`,
    [hash]
  );
  if (!row) throw new Error('Refresh token revoked or expired');
  return { payload, row };
}

// ─── REVOKE ───────────────────────────────────────────────────────────────────
function revokeRefreshToken(token) {
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  db.run(`UPDATE refresh_tokens SET revoked = 1 WHERE token_hash = ?`, [hash]);
}

function revokeAllRefreshTokens(userId) {
  db.run(`UPDATE refresh_tokens SET revoked = 1 WHERE user_id = ?`, [userId]);
}

// ─── COOKIE HELPERS ───────────────────────────────────────────────────────────
const COOKIE_OPTS = {
  httpOnly: true,
  sameSite: process.env.COOKIE_SAME_SITE || 'lax',
  secure:   process.env.COOKIE_SECURE === 'true',
  path:     '/',
};

function setAuthCookies(res, { accessToken, refreshToken }) {
  res.cookie('ltk_access',  accessToken,  { ...COOKIE_OPTS, maxAge: 15 * 60 * 1000 });
  res.cookie('ltk_refresh', refreshToken, { ...COOKIE_OPTS, maxAge: 7 * 24 * 60 * 60 * 1000 });
}

function clearAuthCookies(res) {
  res.clearCookie('ltk_access',  COOKIE_OPTS);
  res.clearCookie('ltk_refresh', COOKIE_OPTS);
}

// ─── UTILS ────────────────────────────────────────────────────────────────────
function parseTTLms(ttl) {
  const m = ttl.match(/^(\d+)([smhd])$/);
  if (!m) return 7 * 24 * 3600 * 1000;
  const n    = parseInt(m[1]);
  const mult = { s: 1000, m: 60e3, h: 3600e3, d: 86400e3 }[m[2]];
  return n * mult;
}

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  revokeRefreshToken,
  revokeAllRefreshTokens,
  setAuthCookies,
  clearAuthCookies,
};
