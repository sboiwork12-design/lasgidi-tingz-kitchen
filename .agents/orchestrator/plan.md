# Plan: Homepage Restoration & Button Validation Sequence

This plan outlines the scope, milestones, and verification procedures for restoring the corrupted middle sections of `index.html` and implementing the interactive sign-up sequence for the "Join the Movement 🚀" button.

## Architecture & Scope
- **Target File**: `c:\Users\sboiworks\Downloads\New folder\index.html`
- **Source of Truth for Restoration**: `c:\Users\sboiworks\Downloads\New folder\scratch\step_4729_replacement.html`
- **Goal**: Cleanly restore `#showcase`, `#testimonials`, and `#experience` (including the form), validate input fields, generate a specific text message, copy to clipboard, show success/warning toast notifications, and redirect to Instagram DMs.

## Milestones

| # | Milestone Name | Scope | Dependencies | Status |
|---|----------------|-------|--------------|--------|
| M1 | Exploration & Code Mapping | Check `index.html` for any differences from `scratch/step_4729_replacement.html` and map current JS handlers/CSS files. | None | DONE |
| M2 | Restore Homepage Sections | Merge sections from `scratch/step_4729_replacement.html` into `index.html`. Ensure syntactically valid markup (nesting, closing tags). | M1 | IN_PROGRESS |
| M3 | Implement Form & Button Logic | Implement JS sequence: field validation, message generation, clipboard copy, custom toast notification (success/fail), and delayed Instagram DM redirect. | M2 | PLANNED |
| M4 | Accessibility Hardening | Add keyboard event triggers (Enter/Space), proper `aria-required`/`aria-invalid` properties, associated labels, and `role="alert"` or `aria-live` for the toast. | M3 | PLANNED |
| M5 | E2E Testing & Audit Verification | End-to-end functionality checks, style/design preservation validation, and Forensic Audit verification. | M4 | PLANNED |

## Verification Plan

### 1. Section Restoration Verification
- Verify that `#showcase`, `#testimonials`, and `#experience` sections render completely on the homepage.
- Check that there are no syntax errors or stray HTML tags like `</select>` remaining in the markup.

### 2. Form & Button Sequence Verification
- Clicking "Join the Movement 🚀" with missing required fields highlights the fields, shows a validation error message, and blocks submission/Instagram redirection.
- Filling the form correctly:
  - Disables the button, updates cursor to `wait`, shows loading spinner, and changes text to "Preparing Instagram...".
  - Copies the formatted message to the clipboard:
    ```
    LASGIDI COMMUNITY SIGN-UP

    Name: {firstName} {lastName}
    Email: {email}
    City: {city}
    Vibe: {vibe}

    I'm joining the movement 🚀
    ```
  - If copy succeeds, displays a custom dark/gold toast for 4 seconds:
    - Title: `✓ Details Copied`
    - Message: `Your details have been copied.\nPaste them into the Instagram chat that is about to open.`
  - If copy fails, displays a warning toast for 4 seconds:
    - Title: `Clipboard Access Denied`
    - Message: `Instagram has opened.\nPlease manually provide your details in the chat.`
  - Opens `https://ig.me/m/lasgiditingzkitchen` in a new tab 300ms after showing the toast using `window.open` with `_blank` and `noopener,noreferrer`.

### 3. Accessibility Verification
- Ensure form fields have appropriate `<label>` connections and `aria-required` and `aria-invalid` attributes.
- Ensure the button is triggerable by keyboard (Space and Enter keys).
- Verify the toast utilizes `role="alert"` or `aria-live` for screen reader readability.
