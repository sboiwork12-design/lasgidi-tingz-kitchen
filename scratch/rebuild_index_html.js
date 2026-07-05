const fs = require('fs');
const path = require('path');

// 1. Read the original HTML header from index.html (before the main scripts section)
const indexHtml = fs.readFileSync('index.html', 'utf8');
const htmlMarker = '  <!-- ════════════════════════════════ SCRIPTS ════ -->';
const htmlParts = indexHtml.split(htmlMarker);

if (htmlParts.length < 2) {
  console.error("Could not find the scripts section marker in index.html!");
  process.exit(1);
}

const headerHtml = htmlParts[0] + htmlMarker + '\n';

// 2. Read the original JS from index_extracted_js.js
const originalJs = fs.readFileSync('C:\\Users\\sboiworks\\.gemini\\antigravity\\brain\\e9dd163f-eb79-4022-869e-c63003793e6e\\scratch\\index_extracted_js.js', 'utf8');

// 3. Define the replacement for simulated social login handlers
const targetSocial = `    // Social login handlers
    document.querySelectorAll('.google-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (navigator.vibrate) navigator.vibrate(100);
        btn.innerHTML = \`<svg class="status-spinner animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" style="margin-right:8px; display:inline-block;"><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="4.93" y1="4.93" x2="7.76" y2="7.76"/><line x1="16.24" y1="16.24" x2="19.07" y2="19.07"/><line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/><line x1="4.93" y1="19.07" x2="7.76" y2="16.24"/><line x1="16.24" y1="7.76" x2="19.07" y2="4.93"/></svg> Connecting...\`;
        setTimeout(() => {
          btn.innerHTML = btn.classList.contains('signup-google') ? 'Sign up with Google' : 'Sign in with Google';
          startVerification('demo.user@gmail.com', 'google');
        }, 1200);
      });
    });

    document.querySelectorAll('.apple-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (navigator.vibrate) navigator.vibrate(100);
        btn.innerHTML = \`<svg class="status-spinner animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" style="margin-right:8px; display:inline-block;"><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="4.93" y1="4.93" x2="7.76" y2="7.76"/><line x1="16.24" y1="16.24" x2="19.07" y2="19.07"/><line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/><line x1="4.93" y1="19.07" x2="7.76" y2="16.24"/><line x1="16.24" y1="7.76" x2="19.07" y2="4.93"/></svg> Connecting...\`;
        setTimeout(() => {
          btn.innerHTML = btn.classList.contains('signup-apple') ? 'Sign up with Apple' : 'Sign in with Apple';
          startVerification('demo.user@icloud.com', 'apple');
        }, 1200);
      });
    });`;

const replacementSocial = `    // Social login handlers (pointing to transparent proxy on port 3000)
    document.querySelectorAll('.google-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (navigator.vibrate) navigator.vibrate(100);
        console.log('[Page] Redirecting to Google OAuth flow...');
        window.location.href = 'http://localhost:3000/auth/google';
      });
    });

    document.querySelectorAll('.apple-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (navigator.vibrate) navigator.vibrate(100);
        console.log('[Page] Redirecting to Apple OAuth flow...');
        window.location.href = 'http://localhost:3000/auth/apple';
      });
    });

    // Guest login handler
    document.querySelectorAll('.guest-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (navigator.vibrate) navigator.vibrate(100);
        console.log('[Page] Initiating guest checkout login session...');
        try {
          const res = await fetch('http://localhost:3000/auth/guest', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include'
          });
          if (!res.ok) throw new Error('Guest session creation failed');
          const data = await res.json();
          
          localStorage.setItem('ltk-user', JSON.stringify({ email: data.user.email }));
          closeAuthModal();
          updateAuthWidget();
          
          // Dispatch auth change so all widgets synchronize
          window.dispatchEvent(new CustomEvent('ltk-auth-change', { detail: { user: data.user } }));
          
          if (onAuthSuccessCallback) {
            const cb = onAuthSuccessCallback;
            onAuthSuccessCallback = null;
            cb();
          }
        } catch (err) {
          console.error('[Guest Login Error]', err);
          alert(err.message);
        }
      });
    });

    // Listen for widget state updates to keep inline layout fully synchronized
    window.addEventListener('ltk-auth-change', () => {
      updateAuthWidget();
    });`;

// Normalize carriage returns in string operations
const normalize = (str) => str.replace(/\r\n/g, '\n').trim();

const normalizedJs = originalJs.replace(/\r\n/g, '\n');
const target = normalize(targetSocial);
const replacement = replacementSocial;

let updatedJs = normalizedJs.replace(target, replacement);

if (updatedJs === normalizedJs) {
  // Try another approach to find and replace if exact match failed due to minor differences
  console.log("Exact match for social handlers failed. Trying fallback substring match.");
  const startMarker = '// Social login handlers';
  const endMarker = 'function updateAuthWidget()';
  const startIdx = normalizedJs.indexOf(startMarker);
  const endIdx = normalizedJs.indexOf(endMarker);
  
  if (startIdx !== -1 && endIdx !== -1) {
    updatedJs = normalizedJs.substring(0, startIdx) + replacement + '\n\n    ' + normalizedJs.substring(endIdx);
    console.log("Successfully replaced social handlers using indices!");
  } else {
    console.error("Could not find social handlers in original JS!");
    process.exit(1);
  }
}

// 3.B Fix the unclosed slide button self-invoking function block
updatedJs = updatedJs.replace('/* ── THEME TOGGLE', '})();\n\n    /* ── THEME TOGGLE');

// 4. Construct the complete index.html file
const authOverlayHtml = `
  <!-- ══ SIMULATED USER AUTH MODAL OVERLAY ══ -->
  <div class="auth-overlay" id="authOverlay">
    <div class="auth-modal">
      <button class="auth-close" id="authCloseBtn">&times;</button>
      
      <div class="auth-tabs">
        <button class="auth-tab active" id="tabSigninBtn">Sign In</button>
        <button class="auth-tab" id="tabSignupBtn">Sign Up</button>
      </div>
      
      <!-- Sign In Form -->
      <form class="auth-form active" id="signinForm" onsubmit="event.preventDefault();">
        <div class="social-btns">
          <button type="button" class="social-btn google-btn">
            <svg viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/></svg>
            <span>Continue with Google</span>
          </button>
          <button type="button" class="social-btn apple-btn">
            <svg viewBox="0 0 24 24"><path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C3.89 16.38 3.22 10.45 6.72 6.95c1.75-1.75 3.73-1.6 4.98-1.06.94.4 1.76.38 2.56 0 1.9-.93 4.14-1.2 5.64.44-3.8 2.22-3.15 7.42.44 8.94-1.07 2.67-2.24 4.06-3.29 5.01zm-3.59-15.93c1-.99 1.34-2.45.69-3.35-.91-.07-2.35.61-2.95 1.61-.75 1.25-.43 2.7.46 3.14.8.4 1.3-.06 1.8-.4z" fill="currentColor"/></svg>
            <span>Continue with Apple</span>
          </button>
        </div>
        <button type="button" class="social-btn guest-btn" style="margin-top: 10px; margin-bottom: 12px; width: 100%; border: 1px solid var(--bdr); background: rgba(212,165,32,0.06); color: #D4A520; border-radius: 8px; padding: 12px; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px;">Continue as Guest</button>
        <div class="auth-divider">or use email</div>
        <div class="auth-field">
          <label for="signin-email">Email Address</label>
          <input type="email" id="signin-email" placeholder="e.g. tunde@gmail.com" required/>
        </div>
        <div class="auth-field">
          <label for="signin-password">Password</label>
          <input type="password" id="signin-password" placeholder="••••••••" required/>
        </div>
        <button type="submit" class="btn-liquid size-default" id="signinSubmit" style="width: 100%;">
         <span class="btn-liquid-lens"></span>
         <span class="btn-liquid-text">Continue with Email</span>
       </button>
      </form>
      
      <!-- Sign Up Form -->
      <form class="auth-form" id="signupForm" onsubmit="event.preventDefault();">
        <div class="social-btns">
          <button type="button" class="social-btn google-btn signup-google">
            <svg viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/></svg>
            <span>Sign up with Google</span>
          </button>
          <button type="button" class="social-btn apple-btn signup-apple">
            <svg viewBox="0 0 24 24"><path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C3.89 16.38 3.22 10.45 6.72 6.95c1.75-1.75 3.73-1.6 4.98-1.06.94.4 1.76.38 2.56 0 1.9-.93 4.14-1.2 5.64.44-3.8 2.22-3.15 7.42.44 8.94-1.07 2.67-2.24 4.06-3.29 5.01zm-3.59-15.93c1-.99 1.34-2.45.69-3.35-.91-.07-2.35.61-2.95 1.61-.75 1.25-.43 2.7.46 3.14.8.4 1.3-.06 1.8-.4z" fill="currentColor"/></svg>
            <span>Sign up with Apple</span>
          </button>
        </div>
        <button type="button" class="social-btn guest-btn" style="margin-top: 10px; margin-bottom: 12px; width: 100%; border: 1px solid var(--bdr); background: rgba(212,165,32,0.06); color: #D4A520; border-radius: 8px; padding: 12px; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px;">Continue as Guest</button>
        <div class="auth-divider">or use email</div>
        <div class="auth-field">
          <label for="signup-email">Email Address</label>
          <input type="email" id="signup-email" placeholder="e.g. tunde@gmail.com" required/>
        </div>
        <div class="auth-field">
          <label for="signup-password">Password</label>
          <input type="password" id="signup-password" placeholder="••••••••" required/>
        </div>
        <button type="submit" class="btn-liquid size-default" id="signupSubmit" style="width: 100%;">
         <span class="btn-liquid-lens"></span>
         <span class="btn-liquid-text">Create Account</span>
       </button>
      </form>

      <!-- Verification Code View -->
      <div class="verification-view" id="verificationView">
        <h3 style="font-family: 'Cinzel', serif; font-size: 1.25rem; font-weight: 700; color: var(--txt); margin-bottom: 8px;">Enter Verification Code</h3>
        <p class="otp-desc" id="otpDesc">We've sent a 6-digit verification code to <strong id="otpEmail">your email</strong>.<br><span style="font-size: 0.72rem; color: var(--gold); opacity: 0.85; font-weight: normal;">Demo code: <strong id="demoCodeBox">123456</strong></span></p>
        
        <div class="otp-inputs">
          <input type="text" maxlength="1" class="otp-box" data-index="0" />
          <input type="text" maxlength="1" class="otp-box" data-index="1" />
          <input type="text" maxlength="1" class="otp-box" data-index="2" />
          <input type="text" maxlength="1" class="otp-box" data-index="3" />
          <input type="text" maxlength="1" class="otp-box" data-index="4" />
          <input type="text" maxlength="1" class="otp-box" data-index="5" />
        </div>
        
        <button type="button" class="btn-liquid size-default" id="otpSubmitBtn" style="width: 100%;">
         <span class="btn-liquid-lens"></span>
         <span class="btn-liquid-text">Verify &amp; Continue</span>
       </button>
        
        <p class="resend-text">Didn't receive the code? <span class="resend-link disabled" id="resendBtn">Resend Code (30s)</span></p>
      </div>
    </div>
  </div>
`;

const finalHtml = headerHtml + 
  '  <script>\n' + 
  updatedJs + 
  '\n  </script>\n' + 
  authOverlayHtml + 
  '\n  <script src="auth-widget.js"></script>\n' + 
  '  <script src="react-bundle.js"></script>\n' + 
  '</body>\n' + 
  '</html>\n';

fs.writeFileSync('index.html', finalHtml, 'utf8');
console.log("Successfully rebuilt index.html!");
