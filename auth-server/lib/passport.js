'use strict';

const passport       = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const AppleStrategy  = require('passport-apple');
const MockStrategy   = require('./mock-strategy');
const fs             = require('fs');

function setupPassport(appUrl, appleCallbackUrl) {
  // Clean URLs
  const cleanAppUrl = appUrl.replace(/\/$/, '');
  const cleanAppleCallbackUrl = appleCallbackUrl.replace(/\/$/, '');

  console.log(`[Passport] Initializing OAuth configurations:`);
  console.log(`  - App URL base: ${cleanAppUrl}`);
  console.log(`  - Apple callback base: ${cleanAppleCallbackUrl}`);

  // ─── GOOGLE ──────────────────────────────────────────────────────────────────
  const googleCallback = `${cleanAppUrl}/api/auth/callback/google`;
  const isGoogleConfigured = 
    process.env.GOOGLE_CLIENT_ID &&
    process.env.GOOGLE_CLIENT_ID.trim() !== '' &&
    process.env.GOOGLE_CLIENT_ID !== 'REPLACE_WITH_GOOGLE_CLIENT_ID';

  if (isGoogleConfigured) {
    passport.use(new GoogleStrategy(
      {
        clientID:     process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL:  googleCallback,
        scope:        ['profile', 'email'],
      },
      (_accessToken, _refreshToken, profile, done) => done(null, profile)
    ));
    console.log('[Passport] Google OAuth strategy registered (Production Mode)');
  } else {
    passport.use('google', new MockStrategy('google', googleCallback));
    console.log('[Passport] Google OAuth strategy registered (Local Sandbox/Mock Mode)');
  }

  // ─── APPLE ───────────────────────────────────────────────────────────────────
  const appleCallback = `${cleanAppleCallbackUrl}/api/auth/callback/apple`;
  const isAppleConfigured = 
    process.env.APPLE_CLIENT_ID &&
    process.env.APPLE_CLIENT_ID.trim() !== '' &&
    process.env.APPLE_CLIENT_ID !== 'REPLACE_WITH_APPLE_SERVICE_ID' &&
    process.env.APPLE_TEAM_ID &&
    process.env.APPLE_KEY_ID &&
    (process.env.APPLE_PRIVATE_KEY || process.env.APPLE_PRIVATE_KEY_PATH);

  if (isAppleConfigured) {
    let privateKey = process.env.APPLE_PRIVATE_KEY;
    if (!privateKey && process.env.APPLE_PRIVATE_KEY_PATH) {
      const pKeyPath = process.env.APPLE_PRIVATE_KEY_PATH;
      if (fs.existsSync(pKeyPath)) {
        privateKey = fs.readFileSync(pKeyPath, 'utf8');
      }
    }

    if (privateKey) {
      passport.use(new AppleStrategy(
        {
          clientID:    process.env.APPLE_CLIENT_ID,
          teamID:      process.env.APPLE_TEAM_ID,
          keyID:       process.env.APPLE_KEY_ID,
          privateKeyString: privateKey,
          callbackURL: appleCallback,
          passReqToCallback: false,
        },
        (_accessToken, _refreshToken, _idToken, profile, done) => done(null, profile)
      ));
      console.log('[Passport] Apple Sign-In strategy registered (Production Mode)');
    } else {
      passport.use('apple', new MockStrategy('apple', appleCallback));
      console.log('[Passport] Apple Sign-In fallback registered (No key file found, using Local Sandbox/Mock Mode)');
    }
  } else {
    passport.use('apple', new MockStrategy('apple', appleCallback));
    console.log('[Passport] Apple Sign-In strategy registered (Local Sandbox/Mock Mode)');
  }
}

module.exports = {
  passport,
  setupPassport
};
