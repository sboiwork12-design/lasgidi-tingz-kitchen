'use strict';

const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const db     = require('../db');
const { sendOTPEmail } = require('./mailer');

const OTP_EXPIRES_MIN = parseInt(process.env.OTP_EXPIRES_MIN || '10', 10);

function generateOTP() {
  return String(crypto.randomInt(100000, 999999));
}

async function createAndSendOTP(email, purpose) {
  const otp     = generateOTP();
  const expires = new Date(Date.now() + OTP_EXPIRES_MIN * 60_000).toISOString();

  // Invalidate previous unused OTPs
  db.run(
    `UPDATE otp_codes SET used = 1 WHERE email = ? AND purpose = ? AND used = 0`,
    [email, purpose]
  );

  db.run(
    `INSERT INTO otp_codes (id, email, code, purpose, expires_at) VALUES (?, ?, ?, ?, ?)`,
    [uuidv4().replace(/-/g,''), email, otp, purpose, expires]
  );

  await sendOTPEmail({ to: email, otp, purpose });
}

function verifyOTP(email, code, purpose) {
  const row = db.get(
    `SELECT * FROM otp_codes
     WHERE email = ? AND purpose = ? AND used = 0
     ORDER BY created_at DESC LIMIT 1`,
    [email, purpose]
  );

  if (!row)                               return { ok: false, error: 'No OTP found for this email.' };
  if (new Date(row.expires_at) < new Date()) return { ok: false, error: 'OTP has expired.' };
  if (row.code !== String(code))          return { ok: false, error: 'Incorrect OTP.' };

  db.run(`UPDATE otp_codes SET used = 1 WHERE id = ?`, [row.id]);
  return { ok: true };
}

module.exports = { createAndSendOTP, verifyOTP };
