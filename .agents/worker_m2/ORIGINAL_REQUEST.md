## 2026-06-21T21:15:02Z

You are a worker agent (teamwork_preview_worker).
Your working directory is: c:\Users\sboiworks\Downloads\New folder\.agents\worker_m2

Task:
Implement M2 (Restoring index.html), M3 (Interactive Form Sequence), and M4 (Accessibility Hardening) on the homepage.

Requirements:
1. Restore the showcase, testimonials, and experience sections of `c:\Users\sboiworks\Downloads\New folder\index.html` using the content of `c:\Users\sboiworks\Downloads\New folder\scratch\step_4729_replacement.html` (lines 1-125). Ensure the HTML is nested properly, there are no unclosed tags, and no stray syntax errors.
2. In `index.html`'s Javascript section (around lines 2031-2120), replace the existing "Become a Lasgidian" form listener with the new interactive sequence:
   - Form Validation: Verify First Name, Last Name, Email, City, and Vibe selection are not empty. If any is empty, add class `field-invalid` (visual highlight/shake) to the wrapper `.fi`/`.fs` and set `aria-invalid="true"`. Display a clear warning toast message. Trigger no redirection. Focus the first invalid field.
   - Message Generation: Generate exactly this text:
     LASGIDI COMMUNITY SIGN-UP

     Name: {firstName} {lastName}
     Email: {email}
     City: {city}
     Vibe: {vibe}

     I'm joining the movement 🚀
   - Clipboard Copy: Copy the message to the clipboard using `navigator.clipboard.writeText(msgText)`. Wait for it to complete. Have a fallback copy method using offscreen textarea and `document.execCommand('copy')` if Clipboard API fails or is denied.
   - Success/Failure feedback:
     - If copy succeeds, show a custom premium toast (WAI-ARIA compliant, styled using the `.premium-toast` styles already defined) with:
       Title: `✓ Details Copied`
       Message: `Your details have been copied.\nPaste them into the Instagram chat that is about to open.`
       Duration: 4 seconds.
     - If copy fails: show a warning toast with:
       Title: `Clipboard Access Denied`
       Message: `Instagram has opened.\nPlease manually provide your details in the chat.`
       Duration: 4 seconds.
   - Delayed Redirect: Wait 300ms, then open:
     `window.open("https://ig.me/m/lasgiditingzkitchen", "_blank", "noopener,noreferrer")`
   - Exact Button Loading Behavior during validation/copy/redirect:
     - Disable the button (`lgJoinBtn.disabled = true`).
     - Set cursor to `wait` on both button and body.
     - Change text to: `Preparing Instagram...`
     - Keep the loading spinner (preserving design).
3. Accessibility:
   - Form fields must have proper `aria-required`, dynamic `aria-invalid` attributes.
   - Button must trigger on keyboard events `Enter` and `Space` when focused.
   - Dynamic toasts must have `role="alert"` (for warnings/errors) or `role="status"` (for success) with `aria-live="assertive"/"polite"`.
   - Add focus ring CSS on `lgJoinBtn:focus-visible` to ensure visibility when tabbed.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A Forensic Auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Run the project build script `node build.js` (or npm run build, if applicable) and verify the page works correctly.
Include a list of files modified and the test verification outcomes in your handoff report at `c:\Users\sboiworks\Downloads\New folder\.agents\worker_m2\handoff.md`.
Please write to `.agents/worker_m2/progress.md` with your status checkpoints. When finished, send a message back to the orchestrator (conversation ID: 82652d60-cf36-4a99-ab6f-0e68718825e5).
