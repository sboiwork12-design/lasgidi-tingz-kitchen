const fs = require('fs');

let indexHtml = fs.readFileSync('index.html', 'utf8');

// 1. Inject CSS stylesheet before </style> tag
const targetStyle = `    .btn-liquid:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }`;

const replacementStyle = `    .btn-liquid:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    .btn-liquid:disabled.loading {
      opacity: 0.85;
      cursor: wait;
    }

    /* ═══ PREMIUM TOAST SYSTEM ═══════════════════ */
    #toast-container {
      position: fixed;
      bottom: 32px;
      right: 32px;
      z-index: 10000;
      display: flex;
      flex-direction: column;
      gap: 12px;
      pointer-events: none;
    }
    .toast-card {
      pointer-events: auto;
      background: rgba(13, 17, 14, 0.85);
      backdrop-filter: blur(20px) saturate(140%);
      -webkit-backdrop-filter: blur(20px) saturate(140%);
      border: 1px solid rgba(212, 165, 32, 0.3);
      border-radius: 12px;
      padding: 16px 20px;
      box-shadow: 0 16px 36px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05);
      min-width: 300px;
      max-width: 380px;
      opacity: 0;
      transform: translateY(20px) scale(0.98);
      transition: opacity 0.4s cubic-bezier(0.23,1,0.32,1), transform 0.4s cubic-bezier(0.23,1,0.32,1);
    }
    .toast-card.show {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
    .toast-title {
      font-family: 'Cinzel', serif;
      font-size: 0.9rem;
      font-weight: 700;
      color: var(--gold);
      margin-bottom: 6px;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .toast-msg {
      font-family: 'Inter', sans-serif;
      font-size: 0.8rem;
      color: rgba(255,255,255,0.85);
      line-height: 1.4;
      white-space: pre-line;
    }
    .toast-card.toast-warning {
      border-color: rgba(234, 67, 53, 0.4);
      background: rgba(20, 10, 10, 0.85);
    }
    .toast-card.toast-warning .toast-title {
      color: #EA4335;
    }

    html[data-theme="light"] .toast-card {
      background: rgba(240, 235, 226, 0.9);
      border-color: rgba(212, 165, 32, 0.4);
      box-shadow: 0 16px 36px rgba(0,0,0,0.15), inset 0 1px 0 rgba(255,255,255,0.6);
    }
    html[data-theme="light"] .toast-card .toast-msg {
      color: rgba(17,17,17,0.85);
    }
    html[data-theme="light"] .toast-card.toast-warning {
      background: rgba(247, 230, 230, 0.9);
      border-color: rgba(234, 67, 53, 0.5);
    }

    .fi.field-invalid, .fs.field-invalid {
      background: rgba(234, 67, 53, 0.05) !important;
      outline: 1.5px solid rgba(234, 67, 53, 0.8) !important;
      animation: shake-field 0.4s ease-in-out;
    }
`;

indexHtml = indexHtml.replace(targetStyle, replacementStyle);

// 2. Locate the Become a Lasgidian Form JS and replace it
const targetJsStart = '    /* ── BECOME A LASGIDIAN FORM ── */';
const targetJsEnd = '    /* ── SLIDE BUTTON — exact logic from user\'s SlideButton React component ── */';

const jsStartIdx = indexHtml.indexOf(targetJsStart);
const jsEndIdx = indexHtml.indexOf(targetJsEnd);

if (jsStartIdx === -1 || jsEndIdx === -1) {
  console.error("Could not find the Javascript target markers in index.html!");
  process.exit(1);
}

const cleanJsCode = `    /* ── BECOME A LASGIDIAN FORM ── */
    const lgJoinBtn = document.getElementById('lgJoinBtn');
    if (lgJoinBtn) {
      const lgBtnText = lgJoinBtn.querySelector('.btn-liquid-text') || lgJoinBtn;
      let lgBusy = false;

      // Event listeners to clear validation errors when corrected
      const fnameEl = document.getElementById('lg-fname');
      const lnameEl = document.getElementById('lg-lname');
      const emailEl = document.getElementById('lg-email');
      const cityEl = document.getElementById('lg-city');
      const vibeEl = document.getElementById('lg-vibe');

      [fnameEl, lnameEl, emailEl, cityEl, vibeEl].forEach(el => {
        if (!el) return;
        const eventName = el.tagName === 'SELECT' ? 'change' : 'input';
        el.addEventListener(eventName, () => {
          const container = el.closest('.fi') || el.closest('.fs');
          if (el.value.trim()) {
            if (container) container.classList.remove('field-invalid');
            el.setAttribute('aria-invalid', 'false');
          }
        });
      });

      // Keyboard accessibility for Space and Enter key triggers
      lgJoinBtn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          lgJoinBtn.click();
        }
      });

      lgJoinBtn.addEventListener('click', async () => {
        if (lgBusy) return;
        lgBusy = true;

        const note = document.getElementById('lgJoinNote');

        const fname = fnameEl?.value?.trim() || '';
        const lname = lnameEl?.value?.trim() || '';
        const email = emailEl?.value?.trim() || '';
        const city  = cityEl?.value || '';
        const vibe  = vibeEl?.value || '';

        // Form Validation
        const invalidFields = [];
        if (!fname) invalidFields.push('First Name');
        if (!lname) invalidFields.push('Last Name');
        if (!email) invalidFields.push('Email Address');
        if (!city) invalidFields.push('City');
        if (!vibe) invalidFields.push('Lasgidi Vibe');

        if (invalidFields.length > 0) {
          [
            { el: fnameEl, select: '.fi' },
            { el: lnameEl, select: '.fi' },
            { el: emailEl, select: '.fs' },
            { el: cityEl, select: '.fs' },
            { el: vibeEl, select: '.fs' }
          ].forEach(item => {
            if (item.el && !item.el.value.trim()) {
              const container = item.el.closest(item.select);
              if (container) {
                container.classList.remove('field-invalid');
                container.offsetHeight; // force reflow for restart animation
                container.classList.add('field-invalid');
              }
              item.el.setAttribute('aria-invalid', 'true');
            }
          });

          const msg = \`Please fill out the following fields: \${invalidFields.join(', ')}.\`;
          showToast('Validation Error', msg, true);
          if (note) {
            note.textContent = '⚠️ ' + msg;
            note.style.color = 'rgba(234, 67, 53, 0.85)';
          }
          lgBusy = false;
          return;
        }

        // Set Loading State
        lgJoinBtn.disabled = true;
        lgJoinBtn.classList.add('loading');
        
        const originalBtnHtml = lgBtnText.innerHTML;
        lgBtnText.innerHTML = \`
          <svg class="status-spinner animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" style="margin-right: 8px; display: inline-block; vertical-align: middle;"><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="4.93" y1="4.93" x2="7.76" y2="7.76"/><line x1="16.24" y1="16.24" x2="19.07" y2="19.07"/><line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/><line x1="4.93" y1="19.07" x2="7.76" y2="16.24"/><line x1="16.24" y1="7.76" x2="19.07" y2="4.93"/></svg>
          Preparing Instagram...
        \`;

        const msgText = \`LASGIDI COMMUNITY SIGN-UP\\n\\nName: \${fname} \${lname}\\nEmail: \${email}\\nCity: \${city}\\nVibe: \${vibe}\\n\\nI'm joining the movement 🚀\`;

        // 1. Perform clipboard copy operation
        let copied = false;
        try {
          await navigator.clipboard.writeText(msgText);
          copied = true;
        } catch (err) {
          console.warn('Clipboard API failed, trying fallback:', err);
          try {
            const ta = document.createElement('textarea');
            ta.value = msgText;
            ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0;';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
            copied = true;
          } catch (e2) {
            console.warn('Fallback copy failed:', e2);
          }
        }

        // Show toast feedback
        if (copied) {
          showToast('✓ Details Copied', 'Your details have been copied.\\nPaste them into the Instagram chat that is about to open.');
          if (note) {
            note.textContent = '🎉 Details copied! Opening Instagram...';
            note.style.color = 'rgba(150, 255, 180, 0.8)';
          }
        } else {
          showToast('Clipboard Access Denied', 'Instagram has opened.\\nPlease manually provide your details in the chat.', true);
          if (note) {
            note.textContent = '⚠️ Instagram has opened. Please copy/paste details manually.';
            note.style.color = 'rgba(234, 67, 53, 0.85)';
          }
        }

        // Open Instagram after 300ms
        setTimeout(() => {
          window.open("https://ig.me/m/lasgiditingzkitchen", "_blank", "noopener,noreferrer");
        }, 300);

        // Reset button state and clear inputs after 4 seconds (matching toast duration)
        setTimeout(() => {
          lgJoinBtn.disabled = false;
          lgJoinBtn.classList.remove('loading');
          lgBtnText.innerHTML = originalBtnHtml;
          if (note) {
            note.textContent = 'No spam · Unsubscribe anytime · Strictly Lagos vibes only';
            note.style.color = '';
          }
          [fnameEl, lnameEl, emailEl].forEach(el => {
            if (el) el.value = '';
          });
          lgBusy = false;
        }, 4000);
      });
    }

    // Helper toast display function
    function showToast(title, message, isWarning = false) {
      let toastContainer = document.getElementById('toast-container');
      if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.id = 'toast-container';
        document.body.appendChild(toastContainer);
      }

      const toast = document.createElement('div');
      toast.className = 'toast-card' + (isWarning ? ' toast-warning' : '');
      toast.setAttribute('role', 'alert');
      toast.setAttribute('aria-live', 'assertive');

      const titleEl = document.createElement('div');
      titleEl.className = 'toast-title';
      titleEl.textContent = title;

      const msgEl = document.createElement('div');
      msgEl.className = 'toast-msg';
      msgEl.textContent = message;

      toast.appendChild(titleEl);
      toast.appendChild(msgEl);
      toastContainer.appendChild(toast);

      // Reflow for transition
      toast.offsetHeight;
      toast.classList.add('show');

      setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
          if (toast.parentNode) {
            toast.parentNode.removeChild(toast);
          }
        }, 400);
      }, 4000);
    }

\n`;

const finalHtml = indexHtml.substring(0, jsStartIdx) + cleanJsCode + indexHtml.substring(jsEndIdx);

fs.writeFileSync('index.html', finalHtml, 'utf8');
console.log("Successfully injected form logic and premium toast CSS/JS into index.html!");
