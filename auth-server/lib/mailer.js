'use strict';

const nodemailer = require('nodemailer');

// ─── TRANSPORT ───────────────────────────────────────────────────────────────
// In development, if SMTP_HOST is not configured, fall back to Ethereal
// (auto-generated test account so emails appear in the console)
let transport;

async function getTransport() {
  if (transport) return transport;

  if (!process.env.SMTP_HOST || process.env.SMTP_HOST === 'smtp.gmail.com' && !process.env.SMTP_USER) {
    // Development fallback — Ethereal email
    const testAccount = await nodemailer.createTestAccount();
    transport = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      auth: { user: testAccount.user, pass: testAccount.pass },
    });
    console.log('[Mailer] Using Ethereal test account:', testAccount.user);
  } else {
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_PORT === '465',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return transport;
}

// ─── SEND OTP EMAIL ──────────────────────────────────────────────────────────
async function sendOTPEmail({ to, otp, purpose }) {
  console.log(`[Mailer] OTP to ${to} (${purpose}): ${otp}`);
  if (process.env.NODE_ENV === 'test' || !process.env.SMTP_HOST || (process.env.SMTP_HOST === 'smtp.gmail.com' && !process.env.SMTP_USER)) {
    return { messageId: 'mock-otp-id', previewUrl: null };
  }
  const tp = await getTransport();
  const isReset = purpose === 'reset_password';
  const subject = isReset
    ? '🔑 Reset Your Lasgidi Tingz Kitchen Password'
    : '✅ Verify Your Lasgidi Tingz Kitchen Account';

  const info = await tp.sendMail({
    from: process.env.SMTP_FROM || '"Lasgidi Tingz Kitchen" <no-reply@lasgidi.com>',
    to,
    subject,
    html: `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8"/>
        <style>
          body { margin:0; padding:0; background:#090B09; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
          .wrap { max-width:520px; margin:40px auto; background:#0d110e; border:1px solid rgba(212,165,32,.2); border-radius:16px; overflow:hidden; }
          .header { background:linear-gradient(135deg,#1a0e00,#0d110e); padding:36px 40px; text-align:center; border-bottom:1px solid rgba(212,165,32,.15); }
          .logo { font-family:Georgia,serif; font-size:1.1rem; font-weight:700; color:#D4A520; letter-spacing:.1em; text-transform:uppercase; }
          .logo span { color:#C85A32; }
          .body { padding:40px; }
          h1 { font-family:Georgia,serif; font-size:1.4rem; color:#fff; margin:0 0 12px; }
          p { font-size:.9rem; line-height:1.65; color:rgba(255,255,255,.65); margin:0 0 24px; }
          .otp-box { background:rgba(212,165,32,.08); border:1.5px solid rgba(212,165,32,.3); border-radius:12px; padding:24px; text-align:center; margin-bottom:28px; }
          .otp { font-family:'Courier New',monospace; font-size:2.6rem; font-weight:700; letter-spacing:.35em; color:#D4A520; }
          .expiry { font-size:.78rem; color:rgba(255,255,255,.4); margin-top:10px; }
          .footer { padding:24px 40px; border-top:1px solid rgba(255,255,255,.06); text-align:center; font-size:.72rem; color:rgba(255,255,255,.3); }
        </style>
      </head>
      <body>
        <div class="wrap">
          <div class="header">
            <div class="logo">LASGIDI TINGZ <span>KITCHEN</span></div>
          </div>
          <div class="body">
            <h1>${isReset ? 'Password Reset Code' : 'Verify Your Email'}</h1>
            <p>${isReset
              ? 'Use the code below to reset your password. Do not share this code with anyone.'
              : 'Welcome to Lasgidi Tingz Kitchen! Enter the code below to verify your email address and activate your account.'
            }</p>
            <div class="otp-box">
              <div class="otp">${otp}</div>
              <div class="expiry">Expires in ${process.env.OTP_EXPIRES_MIN || 10} minutes</div>
            </div>
            <p style="font-size:.78rem; color:rgba(255,255,255,.35);">If you didn't request this, you can safely ignore this email. Your account is secure.</p>
          </div>
          <div class="footer">© ${new Date().getFullYear()} Lasgidi Tingz Kitchen — Lagos Flavour. Global Excellence.</div>
        </div>
      </body>
      </html>
    `,
  });

  // In dev, print the Ethereal preview URL
  if (process.env.NODE_ENV !== 'production') {
    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) console.log('[Mailer] Preview URL:', previewUrl);
  }
  return info;
}

module.exports = { sendOTPEmail };
