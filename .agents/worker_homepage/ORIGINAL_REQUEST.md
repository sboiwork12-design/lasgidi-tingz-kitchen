## 2026-06-21T21:16:10Z

You are a versatile worker with loadable domain expertise.
Your workspace is 'c:\Users\sboiworks\Downloads\New folder'.
Your working directory is 'c:\Users\sboiworks\Downloads\New folder\.agents\worker_homepage'.

Please implement the following changes in 'index.html':

1. **Restore Homepage Sections (Milestone M2)**:
   - Restore the corrupted/missing middle sections of 'index.html' (#showcase, #testimonials, and #experience containing the form block) back to their complete, authentic layouts.
   - Use 'scratch/step_4729_replacement.html' as the source of truth for these restored sections. Ensure correct closing tags, nesting, and that no syntax errors or stray HTML tags remain.

2. **Form & Button Logic (Milestone M3)**:
   - Enhance the "Join the Movement 🚀" button (#lgJoinBtn) in the form to perform the following sequence when clicked:
     a. **Form Validation**: Validate that First Name, Last Name, Email, City, and Vibe selection are not empty. If any required field is empty, prevent submission, highlight the missing field's wrapper container (closest '.fi, .fs') by adding the class 'field-invalid', and show a clear validation message/toast. Do not open Instagram.
     b. **Message Generation**: Generate the following exact message:
        ```
        LASGIDI COMMUNITY SIGN-UP

        Name: {firstName} {lastName}
        Email: {email}
        City: {city}
        Vibe: {vibe}

        I'm joining the movement 🚀
        ```
     c. **Copy to Clipboard**: Copy the generated message using `navigator.clipboard.writeText()` with a textarea fallback if it fails. Wait for the copy operation to complete.
     d. **Success/Failure Feedback**:
        - If copy succeeds: Show a custom premium toast (fade-in, dark/gold theme) for 4 seconds with Title: '✓ Details Copied' and Message: 'Your details have been copied.\nPaste them into the Instagram chat that is about to open.'.
        - If copy fails: Show a warning toast for 4 seconds with Title: 'Clipboard Access Denied' and Message: 'Instagram has opened.\nPlease manually provide your details in the chat.'.
     e. **Open Instagram DM**: Wait exactly 300ms after showing the toast to avoid browser race conditions, then open the Instagram DM link in a new tab:
        `window.open("https://ig.me/m/lasgiditingzkitchen", "_blank", "noopener,noreferrer")`
   - **Exact Button Loading Behavior**: While processing (during validation, copy, and before opening the DM), disable the button, change the body and button cursor to 'wait', show a loading spinner inside the button (preserving design), and change button text to 'Preparing Instagram...'.
   - **Preserve Button Design**: The "Join the Movement 🚀" button must retain its exact dimensions, gradients, typography, animations, hover effects, shadows, and border styling. Only the interactive functionality/states should change.

3. **Accessibility (Milestone M4)**:
   - Button triggers on 'Enter' and 'Space' keys when focused.
   - Form fields have correct `aria-required`, `aria-invalid`, and associated `<label>` tags.
   - Toast notifications and status messages use `aria-live="polite"` or `role="alert"` for screen readers.

Please refer to the analysis in 'c:\Users\sboiworks\Downloads\New folder\.agents\explorer_restore_2\handoff.md' for detailed code recommendations.

MANDATORY INTEGRITY WARNING — include this verbatim in the Worker's dispatch prompt:
> DO NOT CHEAT. All implementations must be genuine. DO NOT
> hardcode test results, create dummy/facade implementations, or
> circumvent the intended task. A Forensic Auditor will independently
> verify your work. Integrity violations WILL be detected and your
> work WILL be rejected.

Once you have completed the changes, verify them and write your handoff report to handoff.md in your working directory. Report back to the main agent when done.
