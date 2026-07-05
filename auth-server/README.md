# Lasgidi Tingz Kitchen — Auth Server

Production-grade authentication backend for the Lasgidi Tingz Kitchen web app.

## Features

| Feature | Method |
|---|---|
| Email + Password registration | `POST /auth/register` |
| Email + Password login | `POST /auth/login` |
| Email OTP verification on signup | `POST /auth/verify-email` |
| Password reset via email OTP | `POST /auth/forgot-password` + `POST /auth/reset-password` |
| Google OAuth | `GET /auth/google` |
| Apple Sign In | `POST /auth/apple` |
| JWT access tokens (15 min) | Cookie `ltk_access` |
| Refresh token rotation (7 days) | Cookie `ltk_refresh` |
| Logout / Logout-all-devices | `POST /auth/session/logout[-all]` |
| Current user profile | `GET /auth/session/me` |
| Rate limiting | 10 auth req / 15 min per IP |
| CORS locked to app origin | Configurable via `APP_BASE_URL` |

## Quick Start (Localhost)

```bash
cd auth-server

# 1. Create your .env file
cp .env.example .env

# 2. Fill in at minimum:
#    JWT_SECRET, JWT_REFRESH_SECRET, COOKIE_SECRET
#    (Generate with: node -e "console.log(require('crypto').randomBytes(64).toString('hex'))")

# 3. Install dependencies
npm install

# 4. Start the server
npm run dev
# → Running at http://localhost:3001
```

> **Email in dev:** Without SMTP credentials, the server auto-creates an [Ethereal](https://ethereal.email) test account and prints a preview URL in the console — no real emails are sent.

## OAuth Setup

### Google OAuth
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. APIs & Services → Credentials → Create OAuth 2.0 Client ID
3. Add authorized redirect URI: `http://localhost:3001/auth/google/callback`
4. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env`

### Apple Sign In
1. Go to [Apple Developer](https://developer.apple.com/)
2. Identifiers → Register a Services ID (Sign In with Apple)
3. Keys → Create a key with Sign In with Apple enabled → Download `.p8`
4. Set `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_CLIENT_ID` in `.env`
5. Place the `.p8` file at `./secrets/apple_auth_key.p8`

> Google and Apple are **optional** — the server starts cleanly without them and logs a warning.

## Production Deployment

Change these in your hosting environment (no code changes needed):

```
NODE_ENV=production
APP_BASE_URL=https://yourdomain.com
AUTH_BASE_URL=https://auth.yourdomain.com
COOKIE_SECURE=true
COOKIE_SAME_SITE=strict
```

## File Structure

```
auth-server/
├── server.js           # Express entry point
├── .env.example        # All env vars documented
├── db/
│   └── index.js        # SQLite schema (WAL, foreign keys)
├── lib/
│   ├── mailer.js       # Nodemailer + Ethereal fallback
│   ├── otp.js          # OTP generation & verification
│   ├── passport.js     # Google + Apple strategy config
│   └── tokens.js       # JWT sign/verify/revoke + cookies
├── middleware/
│   └── auth.js         # requireAuth / optionalAuth middlewares
└── routes/
    ├── auth.js         # register, login, verify-email, forgot/reset
    ├── oauth.js        # Google + Apple callbacks
    └── session.js      # refresh, logout, /me
```
