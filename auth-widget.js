/**
 * Lasgidi Tingz Kitchen — Auth Widget
 * Drop this script into any page. It:
 *  - Renders a login/register button in #authWidget
 *  - Shows a modal with email/password, Google, and Apple sign-in
 *  - Handles OTP verification flow inline
 *  - Updates the UI on authentication state change
 *
 * Usage: <script src="auth-widget.js"></script>
 * Requires: <div id="authWidget"></div> somewhere in the header.
 */

(function () {
  'use strict';

  const AUTH_URL = window.LTK_AUTH_URL || 'http://localhost:3000'; // point to frontend proxy/port 3000 directly to resolve CORS
  const WIDGET_ID = 'authWidget';

  // ─── CSS ───────────────────────────────────────────────────────────────────
  const css = `
    /* Auth Widget Button */
    .ltk-auth-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      height: 40px; padding: 0 20px; border-radius: 14px;
      background: var(--glass); backdrop-filter: blur(24px) saturate(160%); -webkit-backdrop-filter: blur(24px) saturate(160%);
      border: 1px solid var(--glass-bdr); color: var(--txt, #fff); font-size: .72rem; font-weight: 700;
      letter-spacing: .06em; text-transform: uppercase;
      box-shadow: 0 8px 32px rgba(0,0,0,.22), inset 0 1px 0 rgba(255,255,255,.06);
      cursor: none; transition: all .3s cubic-bezier(0.34,1.56,0.64,1);
      white-space: nowrap; flex-shrink: 0;
    }
    .ltk-auth-btn:hover {
      background: rgba(255,255,255,.08); border-color: rgba(212,165,32,.45); transform: scale(1.05);
      box-shadow: 0 8px 32px rgba(212,165,32,.2), inset 0 1px 0 rgba(255,255,255,.08);
    }
    .ltk-auth-btn svg { width: 14px; height: 14px; stroke-width: 2.5; }
    .ltk-user-chip {
      display: inline-flex; align-items: center; gap: 8px;
      height: 40px; padding: 3px 14px 3px 3px; border-radius: 14px;
      background: var(--glass); backdrop-filter: blur(24px) saturate(160%); -webkit-backdrop-filter: blur(24px) saturate(160%);
      border: 1px solid var(--glass-bdr); color: var(--txt, #fff); font-size: .72rem; font-weight: 600;
      box-shadow: 0 8px 32px rgba(0,0,0,.22), inset 0 1px 0 rgba(255,255,255,.06);
      cursor: none; transition: all .3s cubic-bezier(0.34,1.56,0.64,1);
      white-space: nowrap; flex-shrink: 0;
    }
    .ltk-user-chip:hover {
      background: rgba(255,255,255,.08); border-color: rgba(212,165,32,.45); transform: scale(1.05);
    }
    .ltk-avatar {
      width: 32px; height: 32px; border-radius: 10px;
      background: linear-gradient(135deg,var(--gold),var(--terra));
      display: flex; align-items: center; justify-content: center;
      font-size: .75rem; font-weight: 800; color: #000; flex-shrink: 0;
      overflow: hidden;
    }
    .ltk-avatar img { width: 100%; height: 100%; object-fit: cover; }

    /* Modal Overlay */
    .ltk-modal-bg {
      position: fixed; inset: 0; z-index: 9000;
      background: rgba(0,0,0,.72); backdrop-filter: blur(12px);
      display: flex; align-items: center; justify-content: center;
      opacity: 0; pointer-events: none; transition: opacity .3s;
    }
    .ltk-modal-bg.open { opacity: 1; pointer-events: all; }
    .ltk-modal {
      background: #0d110e; border: 1px solid rgba(212,165,32,.2);
      border-radius: 20px; padding: 40px; width: 90%; max-width: 420px;
      box-shadow: 0 32px 80px rgba(0,0,0,.6);
      transform: translateY(12px) scale(0.98); transition: transform .35s cubic-bezier(0.34,1.56,0.64,1);
    }
    .ltk-modal-bg.open .ltk-modal { transform: translateY(0) scale(1); }
    .ltk-modal-close {
      position: absolute; top: 16px; right: 16px;
      width: 30px; height: 30px; border-radius: 50%;
      background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.12);
      display: flex; align-items: center; justify-content: center;
      cursor: none; color: rgba(255,255,255,.6); transition: all .2s;
    }
    .ltk-modal-close:hover { background: rgba(255,255,255,.15); color: #fff; }
    .ltk-modal-wrap { position: relative; }
    .ltk-modal-logo { text-align: center; margin-bottom: 24px; }
    .ltk-modal-logo span { font-family: Georgia,serif; font-size: .9rem; font-weight: 700; letter-spacing: .1em; color: #D4A520; text-transform: uppercase; }
    .ltk-modal-logo span em { color: #C85A32; font-style: normal; }
    .ltk-modal h2 { font-family: Georgia,serif; font-size: 1.35rem; color: #fff; margin: 0 0 6px; text-align: center; }
    .ltk-modal-sub { font-size: .8rem; color: rgba(255,255,255,.5); text-align: center; margin-bottom: 28px; }
    .ltk-tabs { display: flex; gap: 4px; background: rgba(255,255,255,.06); border-radius: 10px; padding: 3px; margin-bottom: 24px; }
    .ltk-tab { flex: 1; padding: 8px; border-radius: 8px; text-align: center; font-size: .72rem; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: rgba(255,255,255,.4); cursor: none; transition: all .2s; }
    .ltk-tab.active { background: rgba(212,165,32,.15); color: #D4A520; border: 1px solid rgba(212,165,32,.25); }
    .ltk-field { margin-bottom: 14px; }
    .ltk-field label { display: block; font-size: .62rem; letter-spacing: .1em; text-transform: uppercase; font-weight: 700; color: rgba(255,255,255,.4); margin-bottom: 6px; }
    .ltk-field input {
      width: 100%; padding: 12px 14px; border-radius: 10px;
      background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.12);
      color: #fff; font-size: .88rem; font-family: inherit; outline: none;
      transition: border-color .2s, background .2s;
      box-sizing: border-box;
    }
    .ltk-field input:focus { border-color: rgba(212,165,32,.5); background: rgba(255,255,255,.09); }
    .ltk-field input::placeholder { color: rgba(255,255,255,.25); }
    .ltk-btn-primary {
      width: 100%; padding: 13px; border-radius: 10px;
      background: linear-gradient(135deg, #D4A520, #C85A32);
      color: #000; font-weight: 800; font-size: .82rem; letter-spacing: .07em;
      text-transform: uppercase; cursor: none; transition: opacity .2s, transform .15s;
      border: none; font-family: inherit;
    }
    .ltk-btn-primary:hover { opacity: .88; transform: scale(1.01); }
    .ltk-btn-primary:disabled { opacity: .4; cursor: not-allowed; }
    .ltk-divider { display: flex; align-items: center; gap: 12px; margin: 20px 0; }
    .ltk-divider::before, .ltk-divider::after { content:''; flex:1; height:1px; background:rgba(255,255,255,.1); }
    .ltk-divider span { font-size:.7rem; color:rgba(255,255,255,.35); white-space:nowrap; }
    .ltk-oauth-row { display: flex; gap: 10px; }
    .ltk-oauth-btn {
      flex: 1; padding: 11px 8px; border-radius: 10px; cursor: none;
      background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.12);
      color: rgba(255,255,255,.8); font-size: .72rem; font-weight: 700;
      letter-spacing: .06em; text-transform: uppercase; display: flex; align-items: center;
      justify-content: center; gap: 7px; transition: background .2s, border-color .2s; font-family: inherit;
    }
    .ltk-oauth-btn:hover { background: rgba(255,255,255,.12); border-color: rgba(255,255,255,.25); }
    .ltk-oauth-btn svg { width: 16px; height: 16px; flex-shrink: 0; }
    .ltk-error { background: rgba(255,80,80,.12); border: 1px solid rgba(255,80,80,.3); border-radius: 8px; padding: 10px 14px; font-size: .78rem; color: #ff8080; margin-bottom: 14px; display: none; }
    .ltk-error.show { display: block; }
    .ltk-success { background: rgba(34,197,94,.1); border: 1px solid rgba(34,197,94,.3); border-radius: 8px; padding: 10px 14px; font-size: .78rem; color: #86efac; margin-bottom: 14px; display: none; }
    .ltk-success.show { display: block; }
    .ltk-link { color: #D4A520; cursor: none; text-decoration: underline; font-size: .78rem; }
    .ltk-modal-footer { text-align: center; margin-top: 18px; font-size: .75rem; color: rgba(255,255,255,.35); }
    /* OTP input row */
    .ltk-otp-row { display: flex; gap: 8px; justify-content: center; margin-bottom: 20px; }
    .ltk-otp-digit {
      width: 44px; height: 52px; text-align: center; border-radius: 10px;
      background: rgba(255,255,255,.07); border: 1.5px solid rgba(255,255,255,.14);
      color: #fff; font-size: 1.4rem; font-weight: 700; outline: none;
      transition: border-color .2s;
    }
    .ltk-otp-digit:focus { border-color: rgba(212,165,32,.6); background: rgba(255,255,255,.1); }
    /* Premium burst particles matching theme toggle */
    .ltk-particle {
      position: absolute; width: 4px; height: 4px; border-radius: 50%;
      pointer-events: none; z-index: 10000;
    }
    @keyframes ltk-burst {
      0% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
      100% { transform: translate(calc(-50% + var(--px)), calc(-50% + var(--py))) scale(0); opacity: 0; }
    }
  `;

  // Inject styles once
  if (!document.getElementById('ltk-auth-css')) {
    const s = document.createElement('style');
    s.id = 'ltk-auth-css';
    s.textContent = css;
    document.head.appendChild(s);
  }

  // ─── STATE ─────────────────────────────────────────────────────────────────
  let currentUser = null;
  let currentView = 'login'; // login | register | verify | forgot | reset

  // ─── API HELPERS ───────────────────────────────────────────────────────────
  async function api(method, path, body) {
    console.log(`[AuthWidget API] Request: ${method} ${path}`, body || '');
    const res = await fetch(`${AUTH_URL}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json();
    if (!res.ok) {
      console.warn(`[AuthWidget API] Error details:`, data);
      throw new Error(data.error || 'Request failed');
    }
    console.log(`[AuthWidget API] Success response:`, data);
    return data;
  }

  // ─── FETCH CURRENT USER ────────────────────────────────────────────────────
  async function fetchCurrentUser() {
    try {
      const data = await api('GET', '/auth/session/me');
      currentUser = data;
      console.log(`[AuthWidget] User session active:`, currentUser.email);
      localStorage.setItem('ltk-user', JSON.stringify({ email: currentUser.email }));
    } catch (err) {
      console.log(`[AuthWidget] No active user session.`);
      currentUser = null;
      localStorage.removeItem('ltk-user');
    }
    renderWidget();
    window.dispatchEvent(new CustomEvent('ltk-auth-change', { detail: { user: currentUser } }));
  }

  // ─── HELPER TO TRIGGER PARTICLE BURST ──────────────────────────────────────
  function burstAuthParticles(btn) {
    const rect = btn.getBoundingClientRect();
    const count = 10;
    const body = document.body;
    for (let i = 0; i < count; i++) {
      const p = document.createElement('div');
      p.className = 'ltk-particle';
      const angle = (i / count) * Math.PI * 2;
      const dist = 24 + Math.random() * 18;
      
      const x = rect.left + rect.width / 2 + window.scrollX;
      const y = rect.top + rect.height / 2 + window.scrollY;
      
      p.style.left = x + 'px';
      p.style.top = y + 'px';
      p.style.setProperty('--px', (Math.cos(angle) * dist) + 'px');
      p.style.setProperty('--py', (Math.sin(angle) * dist) + 'px');
      p.style.background = i % 2 === 0 ? 'var(--gold, #D4A520)' : 'var(--terra, #C85A32)';
      p.style.animation = `ltk-burst ${0.45 + Math.random() * 0.2}s cubic-bezier(0.22,1,0.36,1) forwards`;
      body.appendChild(p);
      setTimeout(() => p.remove(), 700);
    }
  }

  // ─── RENDER WIDGET ─────────────────────────────────────────────────────────
  function renderWidget() {
    const el = document.getElementById(WIDGET_ID);
    if (!el) return;

    if (currentUser) {
      const displayEmail = currentUser.email || 'Guest';
      const initials = (currentUser.name ? currentUser.name[0] : displayEmail[0]).toUpperCase();
      const displayName = currentUser.name || displayEmail.split('@')[0];
      
      el.innerHTML = `
        <button class="ltk-user-chip" id="ltkUserChip" title="Account">
          <div class="ltk-avatar">${currentUser.avatar
            ? `<img src="${currentUser.avatar}" alt="avatar">`
            : initials
          }</div>
          <span>${displayName}</span>
        </button>`;
      const chip = document.getElementById('ltkUserChip');
      chip.addEventListener('click', (e) => {
        burstAuthParticles(chip);
        openUserMenu();
      });
    } else {
      el.innerHTML = `
        <button class="ltk-auth-btn" id="ltkSignInBtn">
          <svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
          </svg>
          Sign In
        </button>`;
      const btn = document.getElementById('ltkSignInBtn');
      btn.addEventListener('click', (e) => {
        burstAuthParticles(btn);
        openModal('login');
      });
    }
  }

  // ─── MODAL ─────────────────────────────────────────────────────────────────
  let modalEl = null;
  let pendingEmail = null;

  function openModal(view = 'login') {
    currentView = view;
    if (!modalEl) createModal();
    renderModalView();
    modalEl.classList.add('open');
    document.body.style.overflow = 'hidden';
    setTimeout(() => modalEl.querySelector('input')?.focus(), 100);
  }

  function closeModal() {
    modalEl?.classList.remove('open');
    document.body.style.overflow = '';
  }

  function createModal() {
    modalEl = document.createElement('div');
    modalEl.className = 'ltk-modal-bg';
    modalEl.innerHTML = `<div class="ltk-modal-wrap"><div class="ltk-modal" id="ltkModalInner"></div></div>`;
    modalEl.addEventListener('click', e => { if (e.target === modalEl) closeModal(); });
    document.body.appendChild(modalEl);
  }

  function renderModalView() {
    const inner = modalEl.querySelector('#ltkModalInner');

    const logoHtml = `<div class="ltk-modal-logo"><span>LASGIDI TINGZ <em>KITCHEN</em></span></div>`;
    const closeBtn = `<button class="ltk-modal-close" id="ltkModalClose" title="Close">✕</button>`;

    let html = '';

    if (currentView === 'login' || currentView === 'register') {
      const isLogin = currentView === 'login';
      html = `
        ${closeBtn}
        ${logoHtml}
        <h2>${isLogin ? 'Welcome back' : 'Create account'}</h2>
        <p class="ltk-modal-sub">${isLogin ? 'Sign in to access your orders and reservations.' : 'Join the Lasgidi inner circle.'}</p>
        <div class="ltk-tabs">
          <div class="ltk-tab ${isLogin ? 'active' : ''}" data-tab="login">Sign In</div>
          <div class="ltk-tab ${!isLogin ? 'active' : ''}" data-tab="register">Register</div>
        </div>
        <div class="ltk-error" id="ltkErr"></div>
        <div class="ltk-success" id="ltkOk"></div>
        ${!isLogin ? `
          <div style="display:flex;gap:10px">
            <div class="ltk-field" style="flex:1"><label>First Name</label><input id="ltkFName" type="text" placeholder="Lagos" autocomplete="given-name"/></div>
            <div class="ltk-field" style="flex:1"><label>Last Name</label><input id="ltkLName" type="text" placeholder="Obi" autocomplete="family-name"/></div>
          </div>
        ` : ''}
        <div class="ltk-field"><label>Email</label><input id="ltkEmail" type="email" placeholder="you@example.com" autocomplete="email"/></div>
        <div class="ltk-field"><label>Password</label><input id="ltkPass" type="password" placeholder="Min. 8 characters" autocomplete="${isLogin ? 'current-password' : 'new-password'}"/></div>
        ${isLogin ? `<div style="text-align:right;margin-bottom:14px"><a class="ltk-link" id="ltkForgotLink">Forgot password?</a></div>` : ''}
        
        <button class="ltk-btn-primary" id="ltkSubmitBtn">
          ${isLogin ? 'Continue with Email' : 'Sign up with Email'}
        </button>

        <div class="ltk-divider"><span>or continue with</span></div>
        <div class="ltk-oauth-row">
          <button class="ltk-oauth-btn" id="ltkGoogleBtn">
            <svg viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
            ${isLogin ? 'Continue with Google' : 'Sign up with Google'}
          </button>
          <button class="ltk-oauth-btn" id="ltkAppleBtn">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/></svg>
            ${isLogin ? 'Continue with Apple' : 'Sign up with Apple'}
          </button>
        </div>

        <button class="ltk-oauth-btn" id="ltkGuestBtn" style="margin-top: 12px; width: 100%; justify-content: center; background: rgba(212,165,32,0.06); border-color: rgba(212,165,32,0.22); color: #D4A520;">
          Continue as Guest
        </button>

        <div class="ltk-modal-footer">By continuing, you agree to our <a class="ltk-link" href="#">Terms</a> and <a class="ltk-link" href="#">Privacy Policy</a>.</div>
      `;
    } else if (currentView === 'verify') {
      html = `
        ${closeBtn}
        ${logoHtml}
        <h2>Verify your email</h2>
        <p class="ltk-modal-sub">Enter the 6-digit code sent to <strong style="color:#fff">${pendingEmail || 'your email'}</strong>.</p>
        <div class="ltk-error" id="ltkErr"></div>
        <div class="ltk-success" id="ltkOk"></div>
        <div class="ltk-otp-row" id="ltkOtpRow">
          ${[...Array(6)].map((_, i) => `<input class="ltk-otp-digit" maxlength="1" inputmode="numeric" pattern="[0-9]" id="ltkOtp${i}" />`).join('')}
        </div>
        <button class="ltk-btn-primary" id="ltkSubmitBtn">Verify Email</button>
        <div class="ltk-modal-footer"><a class="ltk-link" id="ltkResendOtp">Resend code</a></div>
      `;
    } else if (currentView === 'forgot') {
      html = `
        ${closeBtn}
        ${logoHtml}
        <h2>Reset Password</h2>
        <p class="ltk-modal-sub">Enter your email and we'll send you a reset code.</p>
        <div class="ltk-error" id="ltkErr"></div>
        <div class="ltk-success" id="ltkOk"></div>
        <div class="ltk-field"><label>Email</label><input id="ltkEmail" type="email" placeholder="you@example.com" autocomplete="email"/></div>
        <button class="ltk-btn-primary" id="ltkSubmitBtn">Send Reset Code</button>
        <div class="ltk-modal-footer"><a class="ltk-link" id="ltkBackToLogin">← Back to Sign In</a></div>
      `;
    } else if (currentView === 'reset') {
      html = `
        ${closeBtn}
        ${logoHtml}
        <h2>Create New Password</h2>
        <p class="ltk-modal-sub">Enter the code sent to <strong style="color:#fff">${pendingEmail}</strong> and your new password.</p>
        <div class="ltk-error" id="ltkErr"></div>
        <div class="ltk-success" id="ltkOk"></div>
        <div class="ltk-otp-row" id="ltkOtpRow">
          ${[...Array(6)].map((_, i) => `<input class="ltk-otp-digit" maxlength="1" inputmode="numeric" pattern="[0-9]" id="ltkOtp${i}" />`).join('')}
        </div>
        <div class="ltk-field"><label>New Password</label><input id="ltkPass" type="password" placeholder="Min. 8 characters" autocomplete="new-password"/></div>
        <button class="ltk-btn-primary" id="ltkSubmitBtn">Reset Password</button>
      `;
    }

    inner.innerHTML = html;
    attachModalListeners();
  }

  function showErr(msg)  { const e=document.getElementById('ltkErr');   if(e){e.textContent=msg; e.className='ltk-error show';} }
  function showOk(msg)   { const e=document.getElementById('ltkOk');    if(e){e.textContent=msg; e.className='ltk-success show';} }
  function clearMessages() {
    ['ltkErr','ltkOk'].forEach(id => { const e=document.getElementById(id); if(e) e.className=e.className.replace(' show',''); });
  }
  function setLoading(loading) {
    const btn = document.getElementById('ltkSubmitBtn');
    if (btn) { btn.disabled = loading; btn.textContent = loading ? '…' : btn.dataset.label || btn.textContent; }
  }

  function getOtpValue() {
    return [...Array(6)].map((_,i)=>document.getElementById(`ltkOtp${i}`)?.value||'').join('');
  }

  function attachModalListeners() {
    // Close button
    document.getElementById('ltkModalClose')?.addEventListener('click', closeModal);

    // Tab switching
    document.querySelectorAll('.ltk-tab').forEach(t => {
      t.addEventListener('click', () => { clearMessages(); currentView = t.dataset.tab; renderModalView(); });
    });

    // Forgot password link
    document.getElementById('ltkForgotLink')?.addEventListener('click', () => {
      pendingEmail = document.getElementById('ltkEmail')?.value || '';
      currentView = 'forgot'; renderModalView();
    });
    document.getElementById('ltkBackToLogin')?.addEventListener('click', () => {
      currentView = 'login'; renderModalView();
    });

    // OTP digit wiring — auto-advance on input
    for (let i = 0; i < 6; i++) {
      const inp = document.getElementById(`ltkOtp${i}`);
      if (!inp) continue;
      inp.addEventListener('input', e => {
        inp.value = inp.value.replace(/\D/g, '').slice(-1);
        if (inp.value && i < 5) document.getElementById(`ltkOtp${i + 1}`)?.focus();
      });
      inp.addEventListener('keydown', e => {
        if (e.key === 'Backspace' && !inp.value && i > 0) document.getElementById(`ltkOtp${i - 1}`)?.focus();
      });
      inp.addEventListener('paste', e => {
        const text = (e.clipboardData.getData('text') || '').replace(/\D/g, '');
        if (text.length >= 6) {
          e.preventDefault();
          for (let j = 0; j < 6; j++) {
            const d = document.getElementById(`ltkOtp${j}`);
            if (d) d.value = text[j] || '';
          }
          document.getElementById(`ltkOtp5`)?.focus();
        }
      });
    }

    // Resend OTP
    document.getElementById('ltkResendOtp')?.addEventListener('click', async () => {
      clearMessages();
      try {
        await api('POST', '/auth/resend-otp', { email: pendingEmail, purpose: 'verify_email' });
        showOk('A new code has been sent.');
      } catch (e) { showErr(e.message); }
    });

    // OAuth buttons (redirects directly to server endpoints)
    document.getElementById('ltkGoogleBtn')?.addEventListener('click', () => {
      console.log('[AuthWidget] Google Sign-In initiated.');
      window.location.href = `${AUTH_URL}/auth/google`;
    });
    document.getElementById('ltkAppleBtn')?.addEventListener('click', () => {
      console.log('[AuthWidget] Apple Sign-In initiated.');
      window.location.href = `${AUTH_URL}/auth/apple`;
    });

    // Guest Authentication button
    document.getElementById('ltkGuestBtn')?.addEventListener('click', async () => {
      console.log('[AuthWidget] Guest session creation initiated.');
      clearMessages();
      try {
        const data = await api('POST', '/auth/guest');
        currentUser = data.user;
        localStorage.setItem('ltk-user', JSON.stringify({ email: currentUser.email }));
        window.dispatchEvent(new CustomEvent('ltk-auth-change', { detail: { user: currentUser } }));
        closeModal();
        renderWidget();
      } catch (e) {
        showErr(e.message);
      }
    });

    // Main submit
    const submitBtn = document.getElementById('ltkSubmitBtn');
    if (submitBtn) {
      submitBtn.dataset.label = submitBtn.textContent;
      submitBtn.addEventListener('click', handleSubmit);
    }

    // Enter key submits
    document.querySelectorAll('#ltkModalInner input').forEach(inp => {
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') handleSubmit(); });
    });
  }

  async function handleSubmit() {
    clearMessages();
    setLoading(true);
    try {
      if (currentView === 'login') {
        const email = document.getElementById('ltkEmail')?.value?.trim();
        const pass  = document.getElementById('ltkPass')?.value;
        const data  = await api('POST', '/auth/login', { email, password: pass });
        currentUser = data.user;
        localStorage.setItem('ltk-user', JSON.stringify({ email: currentUser.email }));
        window.dispatchEvent(new CustomEvent('ltk-auth-change', { detail: { user: currentUser } }));
        closeModal();
        renderWidget();
      } else if (currentView === 'register') {
        const email = document.getElementById('ltkEmail')?.value?.trim();
        const pass  = document.getElementById('ltkPass')?.value;
        const firstName = document.getElementById('ltkFName')?.value?.trim();
        const lastName  = document.getElementById('ltkLName')?.value?.trim();
        await api('POST', '/auth/register', { email, password: pass, firstName, lastName });
        pendingEmail = email;
        showOk('Account created! Check your email for a verification code.');
        setTimeout(() => { currentView = 'verify'; renderModalView(); }, 1400);
      } else if (currentView === 'verify') {
        const otp = getOtpValue();
        const data = await api('POST', '/auth/verify-email', { email: pendingEmail, otp });
        currentUser = data.user;
        localStorage.setItem('ltk-user', JSON.stringify({ email: currentUser.email }));
        window.dispatchEvent(new CustomEvent('ltk-auth-change', { detail: { user: currentUser } }));
        closeModal();
        renderWidget();
      } else if (currentView === 'forgot') {
        const email = document.getElementById('ltkEmail')?.value?.trim();
        pendingEmail = email;
        await api('POST', '/auth/forgot-password', { email });
        showOk('If an account exists, a reset code has been sent.');
        setTimeout(() => { currentView = 'reset'; renderModalView(); }, 1600);
      } else if (currentView === 'reset') {
        const otp = getOtpValue();
        const newPassword = document.getElementById('ltkPass')?.value;
        await api('POST', '/auth/reset-password', { email: pendingEmail, otp, newPassword });
        showOk('Password reset! You can now sign in.');
        setTimeout(() => { currentView = 'login'; renderModalView(); }, 1600);
      }
    } catch (e) {
      showErr(e.message);
      // Handle unverified email redirect
      if (e.message?.includes('verify your email')) {
        setTimeout(() => { currentView = 'verify'; renderModalView(); }, 1600);
      }
    } finally {
      setLoading(false);
    }
  }

  // ─── USER MENU ─────────────────────────────────────────────────────────────
  function openUserMenu() {
    const menu = document.createElement('div');
    menu.id = 'ltkUserMenu';
    menu.style.cssText = `
      position:fixed; top:70px; right:48px; z-index:9001;
      background:#0d110e; border:1px solid rgba(212,165,32,.2);
      border-radius:14px; padding:8px; min-width:180px;
      box-shadow:0 16px 48px rgba(0,0,0,.55);
    `;
    const displayEmail = currentUser.email || 'Guest';
    const displayName = currentUser.name || displayEmail.split('@')[0];
    
    menu.innerHTML = `
      <div style="padding:12px 14px 10px; border-bottom:1px solid rgba(255,255,255,.07); margin-bottom:6px;">
        <div style="font-size:.78rem; font-weight:700; color:#fff">${displayName}</div>
        <div style="font-size:.68rem; color:rgba(255,255,255,.4); margin-top:2px; word-break: break-all;">${displayEmail}</div>
      </div>
      <button id="ltkLogoutBtn" style="width:100%;padding:9px 14px;border-radius:8px;background:none;border:none;color:rgba(255,80,80,.85);font-size:.78rem;font-weight:700;text-align:left;cursor:none;transition:background .2s;font-family:inherit;">Sign Out</button>
    `;
    document.body.appendChild(menu);
    const remove = () => menu.remove();
    setTimeout(() => document.addEventListener('click', remove, { once: true }), 10);
    document.getElementById('ltkLogoutBtn').addEventListener('click', async e => {
      e.stopPropagation();
      try { await api('POST', '/auth/session/logout'); } catch {}
      currentUser = null;
      localStorage.removeItem('ltk-user');
      window.dispatchEvent(new CustomEvent('ltk-auth-change', { detail: { user: currentUser } }));
      renderWidget();
      remove();
    });
  }

  // ─── INIT ──────────────────────────────────────────────────────────────────
  // Check for OAuth success/error from redirect
  const params = new URLSearchParams(window.location.search);
  if (params.get('auth_success')) {
    history.replaceState({}, '', window.location.pathname);
    fetchCurrentUser();
  } else if (params.get('auth_error')) {
    const err = params.get('auth_error');
    history.replaceState({}, '', window.location.pathname);
    console.warn(`[AuthWidget] OAuth sign-in error returned: ${err}`);
    
    // Convert OAuth technical error codes to user-friendly messages
    let friendlyMessage = 'Sign-in failed. Please try again.';
    if (err === 'access_denied') {
      friendlyMessage = 'Sign-in was denied. Please grant permission to authenticate.';
    } else if (err === 'cancelled_login') {
      friendlyMessage = 'Sign-in process was cancelled.';
    } else if (err === 'invalid_redirect_uri') {
      friendlyMessage = 'Configuration mismatch: Invalid redirect URI.';
    } else if (err === 'invalid_client') {
      friendlyMessage = 'Configuration mismatch: Invalid client credentials.';
    } else if (err === 'csrf_validation_failed') {
      friendlyMessage = 'Security validation failed (CSRF check mismatch). Please reload and try again.';
    }
    
    // Open modal to display error
    openModal('login');
    setTimeout(() => showErr(friendlyMessage), 200);
  } else {
    fetchCurrentUser();
  }

  // Expose global API for easy integration
  window.LTKAuth = {
    openModal,
    closeModal,
    getUser: () => currentUser,
    logout: async () => {
      try { await api('POST', '/auth/session/logout'); } catch {}
      currentUser = null;
      localStorage.removeItem('ltk-user');
      window.dispatchEvent(new CustomEvent('ltk-auth-change', { detail: { user: currentUser } }));
      renderWidget();
    },
  };

})();
