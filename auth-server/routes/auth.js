'use strict';

const express  = require('express');
const bcrypt   = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db       = require('../db');
const { createAndSendOTP, verifyOTP } = require('../lib/otp');
const { signAccessToken, signRefreshToken, setAuthCookies } = require('../lib/tokens');

const router = express.Router();

function safeUser(u) {
  return {
    id:         u.id,
    email:      u.email,
    firstName:  u.first_name,
    lastName:   u.last_name,
    avatarUrl:  u.avatar_url,
    isVerified: !!u.is_verified,
    role:       u.role,
  };
}

// ─── REGISTER ─────────────────────────────────────────────────────────────────
router.post('/register', async (req, res) => {
  try {
    const { email, password, firstName = '', lastName = '' } = req.body;
    if (!email || !password)        return res.status(400).json({ error: 'Email and password are required.' });
    if (password.length < 8)        return res.status(400).json({ error: 'Password must be at least 8 characters.' });

    const normalEmail = email.toLowerCase().trim();
    const existing    = db.get('SELECT id FROM users WHERE email = ?', [normalEmail]);
    if (existing) return res.status(409).json({ error: 'An account with this email already exists.' });

    const hash = await bcrypt.hash(password, 12);
    const id   = uuidv4().replace(/-/g, '');

    db.run(
      `INSERT INTO users (id, email, password_hash, first_name, last_name)
       VALUES (?, ?, ?, ?, ?)`,
      [id, normalEmail, hash, firstName.trim(), lastName.trim()]
    );

    await createAndSendOTP(normalEmail, 'verify_email');

    return res.status(201).json({
      message: 'Account created. Check your email for a verification code.',
      userId:  id,
    });
  } catch (err) {
    console.error('[register]', err);
    return res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

// ─── VERIFY EMAIL ─────────────────────────────────────────────────────────────
router.post('/verify-email', async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ error: 'Email and OTP are required.' });

    const normalEmail = email.toLowerCase().trim();
    const result      = verifyOTP(normalEmail, otp, 'verify_email');
    if (!result.ok) return res.status(400).json({ error: result.error });

    db.run(
      `UPDATE users SET is_verified = 1, updated_at = datetime('now') WHERE email = ?`,
      [normalEmail]
    );

    const user    = db.get('SELECT * FROM users WHERE email = ?', [normalEmail]);
    const access  = signAccessToken(user);
    const refresh = signRefreshToken(user);
    setAuthCookies(res, { accessToken: access, refreshToken: refresh });

    return res.json({ user: safeUser(user), accessToken: access });
  } catch (err) {
    console.error('[verify-email]', err);
    return res.status(500).json({ error: 'Verification failed.' });
  }
});

// ─── RESEND OTP ───────────────────────────────────────────────────────────────
router.post('/resend-otp', async (req, res) => {
  try {
    const { email, purpose = 'verify_email' } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required.' });

    const normalEmail = email.toLowerCase().trim();
    const user        = db.get('SELECT id, is_verified FROM users WHERE email = ?', [normalEmail]);
    if (!user) return res.status(404).json({ error: 'No account found with this email.' });
    if (purpose === 'verify_email' && user.is_verified) {
      return res.status(400).json({ error: 'This email is already verified.' });
    }

    await createAndSendOTP(normalEmail, purpose);
    return res.json({ message: 'A new code has been sent to your email.' });
  } catch (err) {
    console.error('[resend-otp]', err);
    return res.status(500).json({ error: 'Failed to send OTP.' });
  }
});

// ─── LOGIN ────────────────────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required.' });

    const normalEmail = email.toLowerCase().trim();
    const user        = db.get('SELECT * FROM users WHERE email = ?', [normalEmail]);

    if (!user || !user.password_hash) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid email or password.' });

    if (user.disabled) {
      return res.status(403).json({ error: 'Your account has been disabled. Please contact support.' });
    }

    if (!user.is_verified) {
      await createAndSendOTP(normalEmail, 'verify_email');
      return res.status(403).json({
        error: 'Please verify your email first. A new code has been sent.',
        requiresVerification: true,
        email: normalEmail,
      });
    }

    const access  = signAccessToken(user);
    const refresh = signRefreshToken(user);
    setAuthCookies(res, { accessToken: access, refreshToken: refresh });

    return res.json({ user: safeUser(user), accessToken: access });
  } catch (err) {
    console.error('[login]', err);
    return res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

// ─── FORGOT PASSWORD ──────────────────────────────────────────────────────────
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required.' });

    const normalEmail = email.toLowerCase().trim();
    const user        = db.get('SELECT id FROM users WHERE email = ?', [normalEmail]);

    // Always return success to prevent email enumeration
    if (user) await createAndSendOTP(normalEmail, 'reset_password');

    return res.json({ message: 'If an account exists with that email, a reset code has been sent.' });
  } catch (err) {
    console.error('[forgot-password]', err);
    return res.status(500).json({ error: 'Failed to send reset email.' });
  }
});

// ─── RESET PASSWORD ───────────────────────────────────────────────────────────
router.post('/reset-password', async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) {
      return res.status(400).json({ error: 'Email, OTP, and new password are required.' });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }

    const normalEmail = email.toLowerCase().trim();
    const result      = verifyOTP(normalEmail, otp, 'reset_password');
    if (!result.ok) return res.status(400).json({ error: result.error });

    const hash = await bcrypt.hash(newPassword, 12);
    db.run(
      `UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE email = ?`,
      [hash, normalEmail]
    );

    return res.json({ message: 'Password reset successfully. You can now log in.' });
  } catch (err) {
    console.error('[reset-password]', err);
    return res.status(500).json({ error: 'Password reset failed.' });
  }
});

// ─── GUEST ACCESS ─────────────────────────────────────────────────────────────
router.post('/guest', async (req, res) => {
  try {
    const id = 'guest_' + uuidv4().replace(/-/g, '');
    const email = `guest_${id}@lasgidikitchen.local`;
    
    db.run(
      `INSERT INTO users (id, email, password_hash, first_name, last_name, is_verified, role)
       VALUES (?, ?, NULL, ?, ?, 1, 'customer')`,
      [id, email, 'Guest', 'User']
    );

    const user = db.get('SELECT * FROM users WHERE id = ?', [id]);
    
    // Sign tokens with 'guest' provider context
    const access  = signAccessToken(user, 'guest');
    const refresh = signRefreshToken(user, 'guest');
    setAuthCookies(res, { accessToken: access, refreshToken: refresh });

    console.log(`[Guest Access] Created guest user session: ${email}`);

    return res.status(201).json({
      user: {
        ...safeUser(user),
        provider: 'guest'
      },
      accessToken: access
    });
  } catch (err) {
    console.error('[guest]', err);
    return res.status(500).json({ error: 'Failed to create guest session.' });
  }
});

module.exports = router;
