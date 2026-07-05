'use strict';

const express = require('express');
const db      = require('../db');
const {
  verifyRefreshToken,
  signAccessToken,
  signRefreshToken,
  revokeRefreshToken,
  revokeAllRefreshTokens,
  setAuthCookies,
  clearAuthCookies,
} = require('../lib/tokens');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// ─── REFRESH ──────────────────────────────────────────────────────────────────
router.post('/refresh', (req, res) => {
  const token = req.cookies?.ltk_refresh;
  if (!token) return res.status(401).json({ error: 'No refresh token.' });

  try {
    const { payload } = verifyRefreshToken(token);
    const user = db.get('SELECT * FROM users WHERE id = ?', [payload.sub]);
    if (!user) return res.status(401).json({ error: 'User not found.' });

    revokeRefreshToken(token);
    const provider = payload.provider || 'email';
    const access  = signAccessToken(user, provider);
    const refresh = signRefreshToken(user, provider);
    setAuthCookies(res, { accessToken: access, refreshToken: refresh });

    return res.json({ accessToken: access });
  } catch (err) {
    clearAuthCookies(res);
    return res.status(401).json({ error: 'Invalid or expired refresh token.' });
  }
});

// ─── LOGOUT ───────────────────────────────────────────────────────────────────
router.post('/logout', (req, res) => {
  const token = req.cookies?.ltk_refresh;
  if (token) { try { revokeRefreshToken(token); } catch (_) {} }
  clearAuthCookies(res);
  return res.json({ message: 'Logged out successfully.' });
});

// ─── LOGOUT ALL ───────────────────────────────────────────────────────────────
router.post('/logout-all', requireAuth, (req, res) => {
  revokeAllRefreshTokens(req.user.id);
  clearAuthCookies(res);
  return res.json({ message: 'Logged out from all devices.' });
});

// ─── ME ───────────────────────────────────────────────────────────────────────
router.get('/me', requireAuth, (req, res) => {
  const user = db.get('SELECT * FROM users WHERE id = ?', [req.user.id]);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  
  const provider = req.user.provider || 'email';
  const name = (user.first_name || user.last_name) 
    ? `${user.first_name} ${user.last_name}`.trim() 
    : (user.email.startsWith('guest_') ? 'Guest User' : user.email.split('@')[0]);

  return res.json({
    id:        user.id,
    email:     user.email,
    name:      name,
    avatar:    user.avatar_url,
    provider:  provider,
    createdAt: user.created_at,
    firstName: user.first_name,
    lastName:  user.last_name,
    avatarUrl: user.avatar_url,
    isVerified: !!user.is_verified,
    role:      user.role,
    user: {
      id:         user.id,
      email:      user.email,
      name:       name,
      avatar:     user.avatar_url,
      provider:   provider,
      first_name: user.first_name,
      last_name:  user.last_name,
      role:       user.role
    }
  });
});

module.exports = router;
