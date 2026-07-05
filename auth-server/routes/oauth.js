'use strict';

const express  = require('express');
const { passport } = require('../lib/passport');
const { v4: uuidv4 } = require('uuid');
const db       = require('../db');
const { signAccessToken, signRefreshToken, setAuthCookies } = require('../lib/tokens');

const router   = express.Router();
const APP_BASE = process.env.APP_URL || 'http://localhost:3000';

function handleOAuthCallback(provider) {
  return (req, res, next) => {
    console.log(`[OAuth Callback - ${provider}] Callback request received. Query:`, req.query, "Body:", req.body);

    // 1. Check for incoming OAuth errors from the provider
    const incomingError = req.query.error || req.body?.error;
    if (incomingError) {
      console.warn(`[OAuth Callback - ${provider}] Received error from provider: ${incomingError}`);
      let errCode = 'oauth_failed';
      if (incomingError.includes('access_denied') || incomingError.includes('consent_required')) {
        errCode = 'access_denied';
      } else if (incomingError.includes('user_cancelled') || incomingError.includes('cancel') || incomingError.includes('cancelled') || incomingError.includes('cancelled_login')) {
        errCode = 'cancelled_login';
      } else if (incomingError.includes('invalid_redirect_uri') || incomingError.includes('redirect_uri_mismatch')) {
        errCode = 'invalid_redirect_uri';
      } else if (incomingError.includes('invalid_client')) {
        errCode = 'invalid_client';
      }
      console.log(`[OAuth Callback - ${provider}] Redirecting with mapped error: ${errCode}`);
      return res.redirect(`${APP_BASE}/?auth_error=${errCode}`);
    }

    // 2. Validate state parameter (CSRF protection)
    const stateParam = req.query.state || req.body?.state;
    const stateCookie = req.cookies?.[`oauth_state_${provider}`];
    console.log(`[OAuth Callback - ${provider}] CSRF State validation: Param="${stateParam}", Cookie="${stateCookie}"`);
    
    if (!stateParam || !stateCookie || stateParam !== stateCookie) {
      console.error(`[OAuth Callback - ${provider}] State mismatch or missing. CSRF protection blocked callback.`);
      return res.redirect(`${APP_BASE}/?auth_error=csrf_validation_failed`);
    }

    // Clear state cookie after successful verification
    res.clearCookie(`oauth_state_${provider}`);

    passport.authenticate(provider, { session: false }, async (err, profile) => {
      if (err || !profile) {
        console.error(`[OAuth Callback - ${provider}] Passport authenticate failure:`, err);
        return res.redirect(`${APP_BASE}/?auth_error=oauth_failed`);
      }

      try {
        console.log(`[OAuth Callback - ${provider}] Authenticated user profile:`, profile);
        const { id: providerId, emails, displayName, photos } = profile;
        const email = emails?.[0]?.value?.toLowerCase().trim();
        if (!email) {
          console.error(`[OAuth Callback - ${provider}] No email returned in profile.`);
          return res.redirect(`${APP_BASE}/?auth_error=no_email`);
        }

        // Upsert user
        console.log(`[OAuth Callback - ${provider}] Upserting user record in database: ${email}`);
        let user = db.get('SELECT * FROM users WHERE email = ?', [email]);
        if (!user) {
          const nameParts = (displayName || '').split(' ');
          const id = uuidv4().replace(/-/g, '');
          db.run(
            `INSERT INTO users (id, email, first_name, last_name, avatar_url, is_verified)
             VALUES (?, ?, ?, ?, ?, 1)`,
            [
              id,
              email,
              nameParts[0] || '',
              nameParts.slice(1).join(' ') || '',
              photos?.[0]?.value || null,
            ]
          );
          user = db.get('SELECT * FROM users WHERE email = ?', [email]);
          console.log(`[OAuth Callback - ${provider}] Created new user with ID: ${user.id}`);
        } else {
          console.log(`[OAuth Callback - ${provider}] Existing user found. Logging in: ${user.id}`);
        }

        // Link provider if not already linked
        const linked = db.get(
          'SELECT id FROM auth_providers WHERE provider = ? AND provider_id = ?',
          [provider, providerId]
        );
        if (!linked) {
          console.log(`[OAuth Callback - ${provider}] Linking auth provider connection record...`);
          const lid = uuidv4().replace(/-/g, '');
          db.run(
            'INSERT OR IGNORE INTO auth_providers (id, user_id, provider, provider_id) VALUES (?, ?, ?, ?)',
            [lid, user.id, provider, providerId]
          );
        }

        const access  = signAccessToken(user, provider);
        const refresh = signRefreshToken(user, provider);
        setAuthCookies(res, { accessToken: access, refreshToken: refresh });

        console.log(`[OAuth Callback - ${provider}] Session successfully generated. Redirecting to frontend.`);
        return res.redirect(`${APP_BASE}/?auth_success=1`);
      } catch (e) {
        console.error(`[OAuth Callback - ${provider}] Internal upsert/signing failure:`, e);
        return res.redirect(`${APP_BASE}/?auth_error=server_error`);
      }
    })(req, res, next);
  };
}

// ─── GOOGLE ROUTING ───────────────────────────────────────────────────────────
// Google Initiation routes (supports standard and api-alias endpoints)
router.get('/google', (req, res, next) => {
  console.log(`[OAuth] Google initiation requested.`);
  const state = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  res.cookie('oauth_state_google', state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: req.secure || req.headers['x-forwarded-proto'] === 'https',
    maxAge: 300000 // 5 minutes
  });
  passport.authenticate('google', { scope: ['profile', 'email'], state: state, session: false })(req, res, next);
});
router.get('/api/auth/google', (req, res, next) => {
  console.log(`[OAuth] Google initiation requested (via NextAuth alias).`);
  const state = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  res.cookie('oauth_state_google', state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: req.secure || req.headers['x-forwarded-proto'] === 'https',
    maxAge: 300000 // 5 minutes
  });
  passport.authenticate('google', { scope: ['profile', 'email'], state: state, session: false })(req, res, next);
});

// Google Callback routes
router.get('/google/callback', handleOAuthCallback('google'));
router.get('/api/auth/callback/google', handleOAuthCallback('google'));

// ─── APPLE ROUTING ────────────────────────────────────────────────────────────
// Apple Initiation routes (supports GET, POST, and NextAuth paths)
const handleAppleInitiation = (req, res, next) => {
  console.log(`[OAuth] Apple initiation requested.`);
  const state = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  res.cookie('oauth_state_apple', state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: req.secure || req.headers['x-forwarded-proto'] === 'https',
    maxAge: 300000 // 5 minutes
  });
  passport.authenticate('apple', { state: state, session: false })(req, res, next);
};

router.get('/apple', handleAppleInitiation);
router.post('/apple', handleAppleInitiation);
router.get('/api/auth/apple', handleAppleInitiation);
router.post('/api/auth/apple', handleAppleInitiation);

// Apple Callback routes (Apple redirects back via POST)
router.post('/apple/callback', handleOAuthCallback('apple'));
router.post('/api/auth/callback/apple', handleOAuthCallback('apple'));

module.exports = router;
