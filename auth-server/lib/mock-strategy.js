'use strict';

const Strategy = require('passport-strategy').Strategy;

class MockStrategy extends Strategy {
  constructor(name, callbackURL) {
    super();
    this.name = name;
    this.callbackURL = callbackURL;
  }

  authenticate(req, options) {
    // Audit log: OAuth initiation or callback stage
    console.log(`[Passport MockStrategy - ${this.name}] Authenticating request: ${req.method} ${req.url}`);

    // Check if we are handling callback
    if (req.query && (req.query.code || req.query.error)) {
      console.log(`[Passport MockStrategy - ${this.name}] Callback detected. Query params:`, req.query);

      // CSRF State validation
      const stateParam = req.query.state;
      const stateCookie = req.cookies?.[`oauth_state_${this.name}`];
      console.log(`[Passport MockStrategy - ${this.name}] Validating state. Param: "${stateParam}", Cookie: "${stateCookie}"`);

      if (!stateParam || !stateCookie || stateParam !== stateCookie) {
        console.error(`[Passport MockStrategy - ${this.name}] State validation failed (CSRF check mismatch).`);
        return this.error(new Error('State validation failed (CSRF check).'));
      }

      // Handle user rejection/cancel
      if (req.query.error) {
        console.warn(`[Passport MockStrategy - ${this.name}] Authentication rejected by user: ${req.query.error}`);
        return this.fail(req.query.error);
      }

      // Successful mock callback
      const email = this.name === 'google' ? 'mock.google.user@gmail.com' : 'mock.apple.user@icloud.com';
      const name = this.name === 'google' ? 'Mock Google User' : 'Mock Apple User';
      const profile = {
        id: `mock_${this.name}_id_123456`,
        displayName: name,
        emails: [{ value: email }],
        photos: [{ value: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80' }],
        provider: this.name
      };

      console.log(`[Passport MockStrategy - ${this.name}] Authentication successful. Returning mock profile for: ${email}`);
      this.success(profile);
    } else {
      // Initiation phase: generate state and redirect to mock consent screen
      const state = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      console.log(`[Passport MockStrategy - ${this.name}] Initiation triggered. Generating state: ${state}`);
      
      // Set state cookie
      req.res.cookie(`oauth_state_${this.name}`, state, {
        httpOnly: true,
        sameSite: 'lax',
        secure: false,
        maxAge: 300000 // 5 minutes
      });

      const redirectUrl = `/auth/mock-provider?provider=${this.name}&callbackURL=${encodeURIComponent(this.callbackURL)}&state=${state}`;
      console.log(`[Passport MockStrategy - ${this.name}] Redirecting browser to sandbox consent page: ${redirectUrl}`);
      this.redirect(redirectUrl);
    }
  }
}

module.exports = MockStrategy;
