'use strict';

// ─── ENVIRONMENT ─────────────────────────────────────────────────────────────
require('dotenv').config();

const express      = require('express');
const cors         = require('cors');
const cookieParser = require('cookie-parser');
const rateLimit    = require('express-rate-limit');
const { passport, setupPassport } = require('./lib/passport'); // registers strategies

// ─── DATABASE ─────────────────────────────────────────────────────────────────
const db = require('./db');

// ─── APP ─────────────────────────────────────────────────────────────────────
const app  = express();
const PORT = process.env.PORT || 3001;

const APP_ORIGINS = [
  process.env.APP_URL || 'http://localhost:3000',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:8080',
  'http://127.0.0.1:8080',
  'http://localhost:5500',  // VS Code Live Server
  'http://127.0.0.1:5500',
];

// ─── SECURITY MIDDLEWARE ──────────────────────────────────────────────────────

// CORS — only allow the app origin or tunnel origins
app.use(cors({
  origin(origin, cb) {
    // Allow server-to-server (no origin) or whitelisted origins
    if (!origin) return cb(null, true);
    if (APP_ORIGINS.includes(origin)) return cb(null, true);
    if (origin.endsWith('.ngrok.app') || origin.endsWith('.trycloudflare.com') || origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
      return cb(null, true);
    }
    cb(new Error(`CORS: origin ${origin} not allowed`));
  },
  credentials: true, // required for cookies
}));

// Parse JSON + cookies
app.use(express.json({ limit: '16kb' }));
app.use(express.urlencoded({ extended: false, limit: '16kb' }));
app.use(cookieParser(process.env.COOKIE_SECRET));

// Initialise passport (no sessions — we use JWT)
app.use(passport.initialize());

// ─── RATE LIMITING ────────────────────────────────────────────────────────────

// Global: 100 req / 15 min per IP
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
}));

// Auth endpoints: tighter — 10 req / 15 min per IP
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100, // relaxed for active developers testing features
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts, please try again in 15 minutes.' },
  skip: (req) => req.method === 'GET', // Don't rate-limit GET /auth/session/me
});

// ─── ROUTES ───────────────────────────────────────────────────────────────────
const authRoutes    = require('./routes/auth');
const oauthRoutes   = require('./routes/oauth');
const sessionRoutes = require('./routes/session');
const apiRoutes     = require('./routes/api');

app.use('/auth',         authLimiter, authRoutes);
app.use('/auth',         oauthRoutes);       // no extra rate limit — OAuth has its own
app.use('/auth/session', sessionRoutes);
app.use('/api',          apiRoutes);

// ─── MOCK PROVIDER CONSENT PAGE ──────────────────────────────────────────────
app.get('/auth/mock-provider', (req, res) => {
  const { provider, callbackURL, state } = req.query;
  const isGoogle = provider === 'google';
  const brandColor = isGoogle ? '#4285F4' : '#000000';
  const providerName = isGoogle ? 'Google' : 'Apple';

  console.log(`[Mock Provider Consent] Serving mock consent screen for: ${providerName}. State: ${state}`);

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Sandbox Sign-In with ${providerName}</title>
  <style>
    :root {
      --bg: #0b0f19;
      --card-bg: #111827;
      --text: #f3f4f6;
      --text-muted: #9ca3af;
      --border: rgba(255, 255, 255, 0.08);
      --primary: ${brandColor};
    }
    body {
      margin: 0;
      padding: 0;
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
    }
    .card {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 32px;
      width: 100%;
      max-width: 440px;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.3), 0 10px 10px -5px rgba(0, 0, 0, 0.3);
      box-sizing: border-box;
    }
    .header {
      text-align: center;
      margin-bottom: 24px;
    }
    .logo {
      width: 48px;
      height: 48px;
      margin-bottom: 12px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    h1 {
      font-size: 1.5rem;
      margin: 0;
      font-weight: 700;
    }
    .subtitle {
      font-size: 0.875rem;
      color: var(--text-muted);
      margin-top: 8px;
    }
    .details {
      background: rgba(0, 0, 0, 0.2);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 16px;
      margin-bottom: 24px;
      font-size: 0.8rem;
    }
    .detail-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 8px;
    }
    .detail-row:last-child {
      margin-bottom: 0;
    }
    .detail-label {
      color: var(--text-muted);
      font-weight: 500;
    }
    .detail-value {
      color: var(--text);
      font-family: monospace;
      word-break: break-all;
    }
    .actions {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .btn {
      padding: 12px;
      border-radius: 8px;
      font-size: 0.875rem;
      font-weight: 600;
      text-align: center;
      cursor: pointer;
      text-decoration: none;
      transition: opacity 0.2s;
      border: none;
      box-sizing: border-box;
    }
    .btn:hover {
      opacity: 0.9;
    }
    .btn-approve {
      background: var(--primary);
      color: #ffffff;
      width: 100%;
    }
    .btn-cancel {
      background: transparent;
      border: 1px solid var(--border);
      color: var(--text-muted);
      width: 100%;
    }
    .warning {
      color: #fbbf24;
      background: rgba(251, 191, 36, 0.1);
      border: 1px solid rgba(251, 191, 36, 0.2);
      padding: 12px;
      border-radius: 8px;
      font-size: 0.75rem;
      margin-bottom: 20px;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo">
        ${isGoogle 
          ? `<svg viewBox="0 0 24 24" width="32" height="32"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>`
          : `<svg viewBox="0 0 24 24" width="32" height="32" fill="#ffffff"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/></svg>`
        }
      </div>
      <h1>Sign in with ${providerName}</h1>
      <p class="subtitle">Local Sandbox Environment</p>
    </div>

    <div class="warning">
      <strong>Developer Note:</strong> Real client credentials are not configured. You are using the Local Sandbox.
    </div>

    <div class="details">
      <div class="detail-row">
        <span class="detail-label">Provider:</span>
        <span class="detail-value">${providerName}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Callback URL:</span>
        <span class="detail-value">${callbackURL}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">State Token:</span>
        <span class="detail-value">${state}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Client ID:</span>
        <span class="detail-value">${isGoogle ? (process.env.GOOGLE_CLIENT_ID || 'sandbox-google-client-id') : (process.env.APPLE_CLIENT_ID || 'sandbox-apple-client-id')}</span>
      </div>
    </div>

    <div class="actions">
      <a href="${callbackURL}?code=mock_code_token&state=${state}" class="btn btn-approve">Authorize & Continue</a>
      <a href="${callbackURL}?error=access_denied&state=${state}" class="btn btn-cancel">Cancel Sign-In</a>
    </div>
  </div>
</body>
</html>
  `;
  res.send(html);
});

// ─── HEALTH CHECK ─────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

// ─── ERROR HANDLER ────────────────────────────────────────────────────────────
app.use((err, req, res, _next) => {
  const status = err.status || 500;
  const message = process.env.NODE_ENV === 'production'
    ? 'Internal server error.'
    : err.message;
  console.error('[ERROR]', err);
  res.status(status).json({ error: message });
});

// Helper to query ngrok local API for tunnel discovery
async function detectNgrokTunnel() {
  try {
    const response = await globalThis.fetch('http://127.0.0.1:4040/api/tunnels');
    if (response.ok) {
      const data = await response.json();
      const httpsTunnel = data.tunnels?.find(t => t.public_url && t.public_url.startsWith('https'));
      if (httpsTunnel) {
        return httpsTunnel.public_url;
      }
    }
  } catch (err) {
    // ngrok is not running or port 4040 is inactive
  }
  return null;
}

// ─── START ────────────────────────────────────────────────────────────────────
(async () => {
  try {
    await db.init();

    // Dynamically detect local environment and active tunnel settings
    const defaultAppUrl = process.env.APP_URL || 'http://localhost:3000';
    let appUrl = defaultAppUrl;
    let appleCallbackUrl = defaultAppUrl;
    let tunnelAvailable = false;

    // Detect if defaultAppUrl itself is a tunnel/HTTPS URL
    if (defaultAppUrl.startsWith('https://') && !defaultAppUrl.includes('localhost') && !defaultAppUrl.includes('127.0.0.1')) {
      tunnelAvailable = true;
    }

    const detectedTunnel = await detectNgrokTunnel();
    if (detectedTunnel) {
      console.log(`[Startup] Active HTTPS tunnel detected: ${detectedTunnel}`);
      appleCallbackUrl = detectedTunnel;
      tunnelAvailable = true;
      // If running on default localhost in env, bind the app base URL to the tunnel as well
      if (defaultAppUrl.includes('localhost') || defaultAppUrl.includes('127.0.0.1')) {
        appUrl = detectedTunnel;
      }
    }

    // Set up passport strategy registrations
    setupPassport(appUrl, appleCallbackUrl);

    app.listen(PORT, () => {
      const isGoogleConfigured = process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_ID.trim() !== '' && process.env.GOOGLE_CLIENT_ID !== 'REPLACE_WITH_GOOGLE_CLIENT_ID';
      const isAppleConfigured = process.env.APPLE_CLIENT_ID && process.env.APPLE_CLIENT_ID.trim() !== '' && process.env.APPLE_CLIENT_ID !== 'REPLACE_WITH_APPLE_SERVICE_ID';

      console.log(`
  ╔═══════════════════════════════════════════════════╗
  ║    LASGIDI TINGZ KITCHEN — AUTH SERVER            ║
  ╠═══════════════════════════════════════════════════╣
  ║  Running on:  http://localhost:${PORT}               ║
  ║  Environment: ${(process.env.NODE_ENV || 'development').padEnd(35)}║
  ║  Database:    ${(process.env.DB_PATH || './data/lasgidi.db').padEnd(35)}║
  ╚═══════════════════════════════════════════════════╝

  Auth Provider Status

  Google:
  ${isGoogleConfigured ? '✓ Enabled' : '⚠ Misconfigured (Missing credentials - Sandbox fallback active)'}
  Callback: ${appUrl.replace(/\/$/, '')}/api/auth/callback/google

  Apple:
  ${isAppleConfigured && tunnelAvailable ? '✓ Enabled' : (isAppleConfigured ? '⚠ Warning (No active HTTPS tunnel detected for localhost, using Sandbox mode)' : '⚠ Misconfigured (Missing credentials - Sandbox fallback active)')}
  Callback: ${appleCallbackUrl.replace(/\/$/, '')}/api/auth/callback/apple

  Email:
  ✓ Enabled

  Guest:
  ✓ Enabled
      `);
    });
  } catch (err) {
    console.error('[STARTUP ERROR]', err);
    process.exit(1);
  }
})();

module.exports = app;
