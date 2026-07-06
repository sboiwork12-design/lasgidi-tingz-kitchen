/**
 * Lasgidi Tingz Kitchen — Auth Widget (Supabase Production Integration)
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
      object-fit: cover; background: #222;
      border: 1.5px solid rgba(212,165,32,.3);
    }
    .ltk-avatar-placeholder {
      width: 32px; height: 32px; border-radius: 10px;
      background: rgba(212,165,32,.12); color: var(--gold, #D4A520);
      display: flex; align-items: center; justify-content: center;
      font-weight: 800; font-size: .75rem;
      border: 1.5px solid rgba(212,165,32,.3);
    }

    /* Modal Styling */
    .ltk-modal-overlay {
      position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
      background: rgba(4, 5, 4, 0.85); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
      z-index: 9999; display: flex; align-items: center; justify-content: center;
      opacity: 0; pointer-events: none; transition: opacity 0.35s ease;
    }
    .ltk-modal-overlay.open { opacity: 1; pointer-events: auto; }
    
    .ltk-modal-box {
      width: 100%; max-width: 440px; padding: 42px 36px;
      background: #090B09; border: 1px solid rgba(255,255,255,0.06);
      border-radius: 24px; box-shadow: 0 24px 64px rgba(0,0,0,0.85);
      position: relative; transform: scale(0.92) translateY(10px);
      transition: transform 0.4s cubic-bezier(0.25, 1, 0.5, 1);
      display: flex; flex-direction: column; align-items: stretch;
      font-family: 'Inter', sans-serif;
    }
    .ltk-modal-overlay.open .ltk-modal-box { transform: scale(1) translateY(0); }
    
    .ltk-modal-close {
      position: absolute; top: 24px; right: 24px; background: none; border: none;
      color: rgba(255,255,255,0.4); cursor: none; transition: color 0.2s;
    }
    .ltk-modal-close:hover { color: #fff; }
    
    .ltk-modal-header { margin-bottom: 28px; }
    .ltk-modal-title { font-family: 'Unbounded', sans-serif; font-size: 1.25rem; font-weight: 700; color: #fff; text-transform: uppercase; letter-spacing: 0.05em; }
    .ltk-modal-desc { font-size: 0.8rem; color: rgba(255,255,255,0.48); margin-top: 6px; }

    /* Form Fields */
    .ltk-input-group { margin-bottom: 18px; display: flex; flex-direction: column; gap: 6px; }
    .ltk-label { font-size: 0.68rem; font-weight: 700; text-transform: uppercase; color: var(--gold, #D4A520); letter-spacing: 0.08em; }
    .ltk-input {
      height: 48px; border-radius: 12px; background: rgba(255,255,255,0.03);
      border: 1px solid rgba(255,255,255,0.08); padding: 0 16px; color: #fff;
      font-family: inherit; font-size: 0.88rem; outline: none;
      transition: all 0.25s ease;
    }
    .ltk-input:focus { border-color: rgba(212,165,32,0.5); background: rgba(255,255,255,0.05); }

    /* OTP Code inputs */
    .ltk-otp-row { display: flex; gap: 10px; justify-content: space-between; margin: 12px 0 20px; }
    .ltk-otp-box {
      width: 52px; height: 52px; border-radius: 12px; text-align: center;
      font-size: 1.25rem; font-weight: 700; color: #fff; background: rgba(255,255,255,0.03);
      border: 1px solid rgba(255,255,255,0.08); outline: none; transition: all 0.2s;
    }
    .ltk-otp-box:focus { border-color: var(--gold, #D4A520); background: rgba(255,255,255,0.05); }

    /* Divider */
    .ltk-divider { display: flex; align-items: center; text-align: center; margin: 24px 0; color: rgba(255,255,255,0.22); font-size: 0.68rem; text-transform: uppercase; letter-spacing: 0.08em; }
    .ltk-divider::before, .ltk-divider::after { content: ''; flex: 1; border-bottom: 1px solid rgba(255,255,255,0.06); }
    .ltk-divider::before { margin-right: .75em; }
    .ltk-divider::after { margin-left: .75em; }

    /* OAuth */
    .ltk-oauth-row { display: flex; gap: 12px; margin-bottom: 14px; }
    .ltk-oauth-btn {
      flex: 1; height: 48px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.08);
      background: rgba(255,255,255,0.02); color: #fff; font-family: inherit; font-size: 0.8rem;
      font-weight: 700; display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      cursor: none; transition: all 0.2s;
    }
    .ltk-oauth-btn:hover { background: rgba(255,255,255,0.05); border-color: rgba(255,255,255,0.18); }
    .ltk-oauth-btn svg { width: 18px; height: 18px; }

    /* Buttons */
    .ltk-btn-primary {
      height: 48px; border-radius: 12px; border: none; background: var(--gold, #D4A520);
      color: #000; font-family: inherit; font-size: 0.82rem; font-weight: 800;
      text-transform: uppercase; letter-spacing: 0.06em; cursor: none;
      transition: all 0.25s cubic-bezier(0.25, 1, 0.5, 1);
      display: flex; align-items: center; justify-content: center; gap: 8px;
    }
    .ltk-btn-primary:hover { background: var(--gold-lt, #F5E060); transform: translateY(-1px); }
    .ltk-btn-primary:active { transform: translateY(0); }
    .ltk-btn-primary:disabled { opacity: 0.4; cursor: not-allowed; }

    /* Feedback messages */
    .ltk-msg { font-size: 0.76rem; border-radius: 10px; padding: 12px 14px; margin-bottom: 20px; display: none; line-height: 1.35; }
    .ltk-msg-err { display: block; background: rgba(255,50,50,0.06); border: 1px solid rgba(255,50,50,0.22); color: #ff5252; }
    .ltk-msg-ok { display: block; background: rgba(50,255,100,0.06); border: 1px solid rgba(50,255,100,0.22); color: #32ff64; }

    /* Modal Footer Links */
    .ltk-modal-footer { margin-top: 24px; text-align: center; font-size: 0.72rem; color: rgba(255,255,255,0.32); line-height: 1.4; }
    .ltk-link { color: var(--gold, #D4A520); text-decoration: none; cursor: none; transition: color 0.2s; }
    .ltk-link:hover { color: var(--gold-lt, #F5E060); text-decoration: underline; }

    /* Particle Burst styles */
    .ltk-particle {
      position: absolute; width: 6px; height: 6px; border-radius: 50%;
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
  let pendingEmail = '';
  let isLoading = false;

  // ─── SUPABASE RESOLUTION ───────────────────────────────────────────────────
  let supabase = null;
  function getSupabase() {
    if (!supabase && window.supabase && window.SUPABASE_URL && window.SUPABASE_ANON_KEY) {
      supabase = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
    }
    return supabase;
  }

  function mapUser(supabaseUser, profile) {
    const finalProfile = profile || {};
    const u = {
      id: supabaseUser.id,
      email: supabaseUser.email,
      name: finalProfile.first_name ? `${finalProfile.first_name} ${finalProfile.last_name || ''}`.trim() : supabaseUser.email.split('@')[0],
      firstName: finalProfile.first_name || '',
      lastName: finalProfile.last_name || '',
      avatarUrl: finalProfile.avatar_url || '',
      role: finalProfile.role || 'customer',
      disabled: finalProfile.status === 'disabled' ? 1 : 0,
      status: finalProfile.status || 'active',
      created_at: finalProfile.created_at || supabaseUser.created_at
    };
    // Make self-referencing to satisfy both data.user and flat structures
    u.user = u;
    return u;
  }

  // ─── API HELPER ────────────────────────────────────────────────────────────
  async function api(method, path, body = null) {
    const client = getSupabase();
    if (!client) {
      throw new Error('Supabase configuration missing on client.');
    }

    if (path === '/auth/session/me') {
      const { data: { session }, error: sessionError } = await client.auth.getSession();
      if (sessionError || !session) {
        throw new Error('No active session');
      }
      const { data: profile, error: profileError } = await client
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();
      
      if (profileError && profileError.code !== 'PGRST116') {
        throw new Error(profileError.message);
      }
      
      if (profile && profile.status === 'disabled') {
        await client.auth.signOut();
        throw new Error('Your account has been disabled. Please contact support.');
      }
      
      return mapUser(session.user, profile);
    }

    if (path === '/auth/login') {
      const { data, error } = await client.auth.signInWithPassword({
        email: body.email,
        password: body.password
      });
      if (error) throw new Error(error.message);
      
      const { data: profile } = await client
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single();
        
      if (profile && profile.status === 'disabled') {
        await client.auth.signOut();
        throw new Error('Your account has been disabled. Please contact support.');
      }

      await client.from('profiles').update({ last_login: new Date().toISOString() }).eq('id', data.user.id);
      
      return { user: mapUser(data.user, profile) };
    }

    if (path === '/auth/register') {
      const { data, error } = await client.auth.signUp({
        email: body.email,
        password: body.password,
        options: {
          data: {
            first_name: body.firstName || '',
            last_name: body.lastName || ''
          }
        }
      });
      if (error) throw new Error(error.message);
      return { message: 'Verification OTP sent', user: data.user };
    }

    if (path === '/auth/verify-email') {
      const { data, error } = await client.auth.verifyOtp({
        email: body.email,
        token: body.otp,
        type: 'signup'
      });
      if (error) throw new Error(error.message);
      
      const { data: profile } = await client
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single();
        
      return { user: mapUser(data.user, profile) };
    }

    if (path === '/auth/forgot-password') {
      const { error } = await client.auth.resetPasswordForEmail(body.email, {
        redirectTo: window.location.origin + window.location.pathname
      });
      if (error) throw new Error(error.message);
      return { message: 'Reset email sent' };
    }

    if (path === '/auth/reset-password') {
      const { data, error } = await client.auth.verifyOtp({
        email: body.email,
        token: body.otp,
        type: 'recovery'
      });
      if (error) throw new Error(error.message);
      
      const { error: updateError } = await client.auth.updateUser({
        password: body.newPassword
      });
      if (updateError) throw new Error(updateError.message);
      
      return { success: true };
    }

    if (path === '/auth/session/logout') {
      const { error } = await client.auth.signOut();
      if (error) throw new Error(error.message);
      return { success: true };
    }

    if (path === '/auth/guest') {
      const { data, error } = await client.auth.signInAnonymously();
      if (error) throw new Error(error.message);
      return { user: mapUser(data.user, null) };
    }

    throw new Error(`Unsupported auth-widget endpoint: ${path}`);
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
    const container = document.getElementById(WIDGET_ID);
    if (!container) return;

    if (currentUser) {
      const displayEmail = currentUser.email || 'Guest';
      const displayName = currentUser.firstName ? `${currentUser.firstName} ${currentUser.lastName || ''}`.trim() : displayEmail.split('@')[0];
      const avatarHTML = currentUser.avatarUrl 
        ? `<img src="${currentUser.avatarUrl}" class="ltk-avatar" alt="Avatar"/>`
        : `<div class="ltk-avatar-placeholder">${displayName.charAt(0).toUpperCase()}</div>`;
        
      container.innerHTML = `
        <div class="ltk-user-chip" id="ltkUserTrigger">
          ${avatarHTML}
          <span>Welcome, ${displayName} 👋</span>
        </div>
      `;
      document.getElementById('ltkUserTrigger').addEventListener('click', () => {
        window.dispatchEvent(new CustomEvent('ltk-sidebar-open'));
      });
    } else {
      container.innerHTML = `
        <button class="ltk-auth-btn" id="ltkAuthBtn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          <span>Sign In</span>
        </button>
      `;
      document.getElementById('ltkAuthBtn').addEventListener('click', () => {
        burstAuthParticles(document.getElementById('ltkAuthBtn'));
        openModal('login');
      });
    }
  }

  // ─── MODAL CONTROLS ────────────────────────────────────────────────────────
  function openModal(view = 'login') {
    currentView = view;
    let overlay = document.getElementById('ltkAuthModal');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'ltkAuthModal';
      overlay.className = 'ltk-modal-overlay';
      document.body.appendChild(overlay);
    }
    overlay.classList.add('open');
    renderModalView();
  }

  function closeModal() {
    const overlay = document.getElementById('ltkAuthModal');
    if (overlay) overlay.classList.remove('open');
    clearMessages();
  }

  function renderModalView() {
    const overlay = document.getElementById('ltkAuthModal');
    if (!overlay) return;

    const isLogin = currentView === 'login';
    const isRegister = currentView === 'register';
    const isVerify = currentView === 'verify';
    const isForgot = currentView === 'forgot';
    const isReset = currentView === 'reset';

    let html = '';
    if (isLogin || isRegister) {
      html = `
        <div class="ltk-modal-box">
          <button class="ltk-modal-close" id="ltkModalClose">
            <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
          <div class="ltk-modal-header">
            <div class="ltk-modal-title">${isLogin ? 'Sign_In' : 'Register'}</div>
            <div class="ltk-modal-desc">${isLogin ? 'Provide your credentials to access your account' : 'Create an account to track orders and save addresses'}</div>
          </div>
          
          <div id="ltkMsg" class="ltk-msg"></div>

          ${!isLogin ? `
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
              <div class="ltk-input-group">
                <label class="ltk-label">First Name</label>
                <input class="ltk-input" type="text" id="ltkFName" placeholder="e.g. Tunde" required />
              </div>
              <div class="ltk-input-group">
                <label class="ltk-label">Last Name</label>
                <input class="ltk-input" type="text" id="ltkLName" placeholder="e.g. Cole" required />
              </div>
            </div>
          ` : ''}

          <div class="ltk-input-group">
            <label class="ltk-label">Email Address</label>
            <input class="ltk-input" type="email" id="ltkEmail" placeholder="tunde@lasgidi.com" required />
          </div>

          <div class="ltk-input-group">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <label class="ltk-label">Password</label>
              ${isLogin ? `<a class="ltk-link" href="#" id="ltkForgotLink" style="font-size:0.68rem; text-transform:none; letter-spacing:0;">Forgot password?</a>` : ''}
            </div>
            <input class="ltk-input" type="password" id="ltkPass" placeholder="••••••••" required />
          </div>

          <button class="ltk-btn-primary" id="ltkSubmitBtn" ${isLoading ? 'disabled' : ''}>
            ${isLoading ? 'Processing...' : (isLogin ? 'Continue with Email' : 'Sign up with Email')}
          </button>

          <div class="ltk-divider"><span>or continue with</span></div>
          
          <div class="ltk-oauth-row" style="display: flex; gap: 12px;">
            <button class="ltk-oauth-btn" style="flex: 1; justify-content: center;" id="ltkGoogleBtn">
              <svg viewBox="0 0 24 24" style="margin-right: 6px;"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
              Google
            </button>
            <button class="ltk-oauth-btn" style="flex: 1; justify-content: center;" id="ltkAppleBtn">
              <svg viewBox="0 0 24 24" style="margin-right: 6px;"><path fill="#FFF" d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 4.17c.66-.81 1.11-1.93.99-3.06-.96.04-2.13.64-2.82 1.45-.6.69-1.12 1.83-.98 2.94 1.07.08 2.15-.52 2.81-1.33"/></svg>
              Apple
            </button>
          </div>

          <button class="ltk-oauth-btn" id="ltkGuestBtn" style="margin-top: 4px; width: 100%; justify-content: center; background: rgba(212,165,32,0.06); border-color: rgba(212,165,32,0.22); color: #D4A520;">
            Continue as Guest
          </button>

          <div style="margin-top: 24px; text-align: center; font-size: 0.78rem;">
            ${isLogin ? `Don't have an account? <a class="ltk-link" href="#" id="ltkSwitchView">Register</a>` : `Already registered? <a class="ltk-link" href="#" id="ltkSwitchView">Sign In</a>`}
          </div>

          <div class="ltk-modal-footer">By continuing, you agree to our <a class="ltk-link" href="#">Terms</a> and <a class="ltk-link" href="#">Privacy Policy</a>.</div>
        </div>
      `;
    } else if (isVerify) {
      html = `
        <div class="ltk-modal-box">
          <button class="ltk-modal-close" id="ltkModalClose">
            <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
          <div class="ltk-modal-header">
            <div class="ltk-modal-title">Verify_Account</div>
            <div class="ltk-modal-desc">Enter the 6-digit OTP code sent to your email address: <b>${pendingEmail}</b></div>
          </div>
          
          <div id="ltkMsg" class="ltk-msg"></div>

          <div class="ltk-otp-row">
            <input class="ltk-otp-box" type="text" maxlength="1" id="ltkOtp0" autocomplete="off"/>
            <input class="ltk-otp-box" type="text" maxlength="1" id="ltkOtp1" autocomplete="off"/>
            <input class="ltk-otp-box" type="text" maxlength="1" id="ltkOtp2" autocomplete="off"/>
            <input class="ltk-otp-box" type="text" maxlength="1" id="ltkOtp3" autocomplete="off"/>
            <input class="ltk-otp-box" type="text" maxlength="1" id="ltkOtp4" autocomplete="off"/>
            <input class="ltk-otp-box" type="text" maxlength="1" id="ltkOtp5" autocomplete="off"/>
          </div>

          <button class="ltk-btn-primary" id="ltkSubmitBtn" ${isLoading ? 'disabled' : ''}>
            ${isLoading ? 'Verifying...' : 'Verify OTP'}
          </button>

          <div style="margin-top: 24px; text-align: center; font-size: 0.78rem;">
            Didn't receive code? <a class="ltk-link" href="#" id="ltkResendOtp">Resend Code</a>
          </div>
        </div>
      `;
    } else if (isForgot) {
      html = `
        <div class="ltk-modal-box">
          <button class="ltk-modal-close" id="ltkModalClose">
            <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
          <div class="ltk-modal-header">
            <div class="ltk-modal-title">Recover_Password</div>
            <div class="ltk-modal-desc">We will send a security OTP reset code to your registered email address.</div>
          </div>

          <div id="ltkMsg" class="ltk-msg"></div>

          <div class="ltk-input-group">
            <label class="ltk-label">Email Address</label>
            <input class="ltk-input" type="email" id="ltkEmail" placeholder="tunde@lasgidi.com" required />
          </div>

          <button class="ltk-btn-primary" id="ltkSubmitBtn" ${isLoading ? 'disabled' : ''}>
            ${isLoading ? 'Sending...' : 'Request Reset OTP'}
          </button>

          <div style="margin-top: 24px; text-align: center; font-size: 0.78rem;">
            Remember password? <a class="ltk-link" href="#" id="ltkSwitchLogin">Sign In</a>
          </div>
        </div>
      `;
    } else if (isReset) {
      html = `
        <div class="ltk-modal-box">
          <button class="ltk-modal-close" id="ltkModalClose">
            <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
          <div class="ltk-modal-header">
            <div class="ltk-modal-title">Reset_Password</div>
            <div class="ltk-modal-desc">Enter the OTP recovery code sent to your email and your new password.</div>
          </div>

          <div id="ltkMsg" class="ltk-msg"></div>

          <div class="ltk-otp-row">
            <input class="ltk-otp-box" type="text" maxlength="1" id="ltkOtp0" autocomplete="off"/>
            <input class="ltk-otp-box" type="text" maxlength="1" id="ltkOtp1" autocomplete="off"/>
            <input class="ltk-otp-box" type="text" maxlength="1" id="ltkOtp2" autocomplete="off"/>
            <input class="ltk-otp-box" type="text" maxlength="1" id="ltkOtp3" autocomplete="off"/>
            <input class="ltk-otp-box" type="text" maxlength="1" id="ltkOtp4" autocomplete="off"/>
            <input class="ltk-otp-box" type="text" maxlength="1" id="ltkOtp5" autocomplete="off"/>
          </div>

          <div class="ltk-input-group">
            <label class="ltk-label">New Password</label>
            <input class="ltk-input" type="password" id="ltkPass" placeholder="••••••••" required />
          </div>

          <button class="ltk-btn-primary" id="ltkSubmitBtn" ${isLoading ? 'disabled' : ''}>
            ${isLoading ? 'Resetting...' : 'Submit New Password'}
          </button>
        </div>
      `;
    }

    overlay.innerHTML = html;
    bindModalEvents();
  }

  function bindModalEvents() {
    // Close
    document.getElementById('ltkModalClose')?.addEventListener('click', closeModal);
    
    // Switch views
    document.getElementById('ltkSwitchView')?.addEventListener('click', (e) => {
      e.preventDefault();
      currentView = currentView === 'login' ? 'register' : 'login';
      renderModalView();
    });
    
    document.getElementById('ltkForgotLink')?.addEventListener('click', (e) => {
      e.preventDefault();
      currentView = 'forgot';
      renderModalView();
    });

    document.getElementById('ltkSwitchLogin')?.addEventListener('click', (e) => {
      e.preventDefault();
      currentView = 'login';
      renderModalView();
    });

    // Form submit button click
    document.getElementById('ltkSubmitBtn')?.addEventListener('click', handleSubmit);

    // OTP Navigation support
    const otpBoxes = [0,1,2,3,4,5].map(idx => document.getElementById(`ltkOtp${idx}`));
    otpBoxes.forEach((box, idx) => {
      if (!box) return;
      box.addEventListener('input', (e) => {
        if (box.value.length === 1 && idx < 5) {
          otpBoxes[idx + 1]?.focus();
        }
      });
      box.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && box.value.length === 0 && idx > 0) {
          otpBoxes[idx - 1].value = '';
          otpBoxes[idx - 1]?.focus();
        }
      });
    });

    // Resend OTP
    document.getElementById('ltkResendOtp')?.addEventListener('click', async (e) => {
      e.preventDefault();
      clearMessages();
      try {
        const client = getSupabase();
        const { error } = await client.auth.resend({
          type: 'signup',
          email: pendingEmail
        });
        if (error) throw new Error(error.message);
        showOk('A new code has been sent.');
      } catch (e) { showErr(e.message); }
    });

    // OAuth buttons (redirects directly to server endpoints)
    document.getElementById('ltkGoogleBtn')?.addEventListener('click', () => {
      console.log('[AuthWidget] Google Sign-In initiated.');
      const client = getSupabase();
      client?.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin + window.location.pathname }
      });
    });

    document.getElementById('ltkAppleBtn')?.addEventListener('click', () => {
      console.log('[AuthWidget] Apple Sign-In initiated.');
      const client = getSupabase();
      client?.auth.signInWithOAuth({
        provider: 'apple',
        options: { redirectTo: window.location.origin + window.location.pathname }
      });
    });

    // Guest Authentication button
    document.getElementById('ltkGuestBtn')?.addEventListener('click', async () => {
      console.log('[AuthWidget] Guest session creation initiated.');
      clearMessages();
      setLoading(true);
      try {
        const data = await api('POST', '/auth/guest');
        currentUser = data.user;
        localStorage.setItem('ltk-user', JSON.stringify({ email: currentUser.email }));
        window.dispatchEvent(new CustomEvent('ltk-auth-change', { detail: { user: currentUser } }));
        closeModal();
        renderWidget();
      } catch (e) {
        showErr(e.message);
      } finally {
        setLoading(false);
      }
    });
  }

  function getOtpValue() {
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += document.getElementById(`ltkOtp${i}`)?.value || '';
    }
    return code;
  }

  // ─── NOTIFICATION UTILITIES ────────────────────────────────────────────────
  function clearMessages() {
    const el = document.getElementById('ltkMsg');
    if (el) {
      el.textContent = '';
      el.className = 'ltk-msg';
    }
  }

  function showErr(txt) {
    const el = document.getElementById('ltkMsg');
    if (el) {
      el.textContent = txt;
      el.className = 'ltk-msg ltk-msg-err';
    }
  }

  function showOk(txt) {
    const el = document.getElementById('ltkMsg');
    if (el) {
      el.textContent = txt;
      el.className = 'ltk-msg ltk-msg-ok';
    }
  }

  function setLoading(l) {
    isLoading = l;
    const btn = document.getElementById('ltkSubmitBtn');
    if (btn) {
      btn.disabled = l;
    }
  }

  async function handleSubmit() {
    clearMessages();
    setLoading(true);
    try {
      if (currentView === 'login') {
        const email = document.getElementById('ltkEmail')?.value?.trim();
        const pass  = document.getElementById('ltkPass')?.value;
        if (!email || !pass) throw new Error('Please fill in all credentials.');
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
        if (!email || !pass || !firstName || !lastName) throw new Error('Please fill in all details.');
        await api('POST', '/auth/register', { email, password: pass, firstName, lastName });
        pendingEmail = email;
        showOk('Account created! Check your email for a verification code.');
        setTimeout(() => { currentView = 'verify'; renderModalView(); }, 1400);
      } else if (currentView === 'verify') {
        const otp = getOtpValue();
        if (otp.length < 6) throw new Error('Please enter complete 6-digit code.');
        const data = await api('POST', '/auth/verify-email', { email: pendingEmail, otp });
        currentUser = data.user;
        localStorage.setItem('ltk-user', JSON.stringify({ email: currentUser.email }));
        window.dispatchEvent(new CustomEvent('ltk-auth-change', { detail: { user: currentUser } }));
        closeModal();
        renderWidget();
      } else if (currentView === 'forgot') {
        const email = document.getElementById('ltkEmail')?.value?.trim();
        if (!email) throw new Error('Please enter email address.');
        pendingEmail = email;
        await api('POST', '/auth/forgot-password', { email });
        showOk('If an account exists, a reset code has been sent.');
        setTimeout(() => { currentView = 'reset'; renderModalView(); }, 1600);
      } else if (currentView === 'reset') {
        const otp = getOtpValue();
        const newPassword = document.getElementById('ltkPass')?.value;
        if (otp.length < 6 || !newPassword) throw new Error('Please enter verification code and new password.');
        await api('POST', '/auth/reset-password', { email: pendingEmail, otp, newPassword });
        showOk('Password reset! You can now sign in.');
        setTimeout(() => { currentView = 'login'; renderModalView(); }, 1600);
      }
    } catch (e) {
      showErr(e.message);
      if (e.message?.includes('verify your email')) {
        setTimeout(() => { currentView = 'verify'; renderModalView(); }, 1600);
      }
    } finally {
      setLoading(false);
    }
  }

  // ─── USER MENU ─────────────────────────────────────────────────────────────
  function openUserMenu() {
    const trigger = document.getElementById('ltkUserTrigger');
    if (!trigger) return;

    const menu = document.createElement('div');
    menu.id = 'ltkUserMenu';
    menu.style.cssText = `
      position:fixed; top:70px; right:48px; z-index:9001;
      background:#0d110e; border:1px solid rgba(212,165,32,.2);
      border-radius:14px; padding:8px; min-width:180px;
      box-shadow:0 16px 48px rgba(0,0,0,.55);
    `;
    const displayEmail = currentUser.email || 'Guest';
    const displayName = currentUser.firstName ? `${currentUser.firstName} ${currentUser.lastName || ''}`.trim() : displayEmail.split('@')[0];
    
    // Direct link to user.html / admin.html based on role
    const isAdmin = ['admin', 'manager', 'super_admin'].includes(currentUser.role);
    const dashboardURL = isAdmin ? 'admin.html' : 'user.html';
    
    menu.innerHTML = `
      <div style="padding:12px 14px 10px; border-bottom:1px solid rgba(255,255,255,.07); margin-bottom:6px;">
        <div style="font-size:.78rem; font-weight:700; color:#fff">${displayName}</div>
        <div style="font-size:.68rem; color:rgba(255,255,255,.4); margin-top:2px; word-break: break-all;">${displayEmail}</div>
      </div>
      <a href="${dashboardURL}" style="display:block; text-decoration:none; width:100%;padding:9px 14px;border-radius:8px;background:none;border:none;color:rgba(255,255,255,0.7);font-size:.78rem;font-weight:700;text-align:left;cursor:none;transition:background .2s;font-family:inherit;">Go to Dashboard</a>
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
  document.addEventListener('DOMContentLoaded', () => {
    fetchCurrentUser();

    // Check for trigger_login in URL
    const params = new URLSearchParams(window.location.search);
    if (params.get('trigger_login')) {
      // Clear query param
      history.replaceState({}, '', window.location.pathname);
      setTimeout(() => openModal('login'), 300);
    }
  });

  // Setup Auth state restoration hook directly if Supabase is ready
  const client = getSupabase();
  if (client) {
    client.auth.onAuthStateChange(async (event, session) => {
      console.log(`[AuthWidget] onAuthStateChange event: ${event}`);
      if (session && session.user) {
        try {
          const { data: profile } = await client
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single();
            
          if (profile && profile.status === 'disabled') {
            await client.auth.signOut();
            currentUser = null;
            localStorage.removeItem('ltk-user');
            renderWidget();
            showErr('Your account has been disabled. Please contact support.');
            return;
          }
          
          currentUser = mapUser(session.user, profile);
          localStorage.setItem('ltk-user', JSON.stringify({ email: currentUser.email }));
        } catch (e) {
          currentUser = mapUser(session.user, null);
        }
      } else {
        currentUser = null;
        localStorage.removeItem('ltk-user');
      }
      renderWidget();
      window.dispatchEvent(new CustomEvent('ltk-auth-change', { detail: { user: currentUser } }));
    });
  } else {
    // If not ready, poll or attempt fetch
    setTimeout(fetchCurrentUser, 200);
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
