'use strict';

const passport       = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const MockStrategy   = require('./mock-strategy');

function setupPassport(appUrl, appleCallbackUrl) {
  // Clean URLs
  const cleanAppUrl = appUrl.replace(/\/$/, '');

  console.log(`[Passport] Initializing OAuth configurations:`);
  console.log(`  - App URL base: ${cleanAppUrl}`);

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
}

module.exports = {
  passport,
  setupPassport
};
