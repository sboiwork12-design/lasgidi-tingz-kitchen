# Original User Request

## Initial Request — 2026-06-17T15:22:27+01:00

A high-end, polished React dashboard for Lasgidi Tingz Kitchen featuring an admin view (managing users, orders, and editing menus) and a user view (viewing cart and purchased orders). This will be built as bundled React widgets integrated directly into the existing Vanilla HTML codebase, interacting with a real backend/database. The interface will strictly adhere to Emil Kowalski's design engineering principles.

Working directory: `C:\Users\sboiworks\Downloads\New folder`
Integrity mode: demo

## Requirements

### R1. Admin Dashboard Features
Admin view must include a Users section (listing emails and counts of old/new users), an Orders section, and a Menu editing section. It must connect to the real backend.

### R2. User Dashboard Features
User view must include a Cart section and a Purchased Orders section.

### R3. Vanilla HTML Integration
Because the existing site is Vanilla HTML, the dashboard must be built using React/Tailwind/Shadcn but bundled (e.g., via Vite library mode or esbuild) so it can be mounted into specific DOM nodes within new or existing HTML pages (like `admin.html` and `user.html`).

### R4. High-End Design Engineering
The UI must feel extremely polished, leveraging smooth transitions, physics-based springs where appropriate, and sub-300ms interactions, avoiding any generic templates or clunky "out-of-the-box" aesthetics.

## Acceptance Criteria

### Admin Dashboard
- [ ] Admin can view a list of users and a count of old/new users.
- [ ] Admin can view a list of orders.
- [ ] Admin can edit menu items and changes reflect on the frontend.
- [ ] Uses real backend data.

### User Dashboard
- [ ] User can view their cart.
- [ ] User can view a history of their purchased orders.

### Technical & Aesthetic
- [ ] Dashboard is rendered via a bundled React script injected into the Vanilla HTML project.
- [ ] All interactive elements (buttons, modals) feature smooth, sub-300ms transitions and `:active` scale states.

## Verification Resources
The user wants to use a real backend. Please ensure you ask the user for backend connection details or API endpoints during implementation.
Note: The user explicitly stated "don't edit anything aside what i gave you to do", so please restrict your modifications to creating the dashboard features and integrating them without altering the core existing layout.

## Follow-up — 2026-06-17T14:26:51Z

The user has explicitly asked to use a specific `MotionButton` component instead of the previous `SlideButton`, and requested we apply the `stitch-design-taste` guidelines to our project. 

Please incorporate the following `DESIGN.md` semantic design rules into the dashboard you are building. Additionally, use the `MotionButton` component below for primary actions instead of default Shadcn buttons if applicable.

**DESIGN.md rules:**
## 2. Color Palette & Roles
- **Canvas Night** (`#0A0D0A`) — Primary background surface
- **Pure Surface** (`#151915`) — Card and container fill for subtle elevation
- **Gold Accent** (`#D4A520`) — Single accent for CTAs
- **Foreground Bright** (`#F3F4F6`) — Primary text and headers
- **Muted Sage** (`#9CA3AF`) — Secondary text

## 3. Typography Rules
- **Display:** `Outfit`
- **Body:** `Satoshi`
- **Mono:** `JetBrains Mono`

## 4. Component Stylings
- **Buttons:** Flat, pill-shaped. Tactile push feedback on active state with spring physics. No neon outer glows. Accent fill for primary (Gold).
- **Cards:** Generously rounded corners. Diffused whisper shadow matching the background hue. 
- **Inputs:** Label above, error below. Focus ring in Gold accent color.

## 6. Motion & Interaction
- **Spring Physics Default:** `stiffness: 100, damping: 20`
- **Perpetual Micro-Interactions:** Active components utilize infinite loop states.
- **Performance:** Animate exclusively via `transform` and `opacity`.

**MotionButton Code:**
```tsx
'use client'

import { FC } from 'react'
import { ArrowRight } from 'lucide-react'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
function cn(...inputs: any[]) { return twMerge(clsx(inputs)) }

interface Props {
  label: string
  variant?: 'primary' | 'secondary'
  classes?: string
  animate?: boolean
  delay?: number
}

const MotionButton: FC<Props> = ({ label, classes }) => {
  return (
    <button
      className={cn(
        'bg-background group relative h-auto w-[200px] cursor-pointer rounded-full border-[none] p-1 outline-none',
        classes
      )}
    >
      <span
        className='circle bg-primary m-0 block h-12 w-12 overflow-hidden rounded-full duration-500 group-hover:w-full'
        aria-hidden='true'
      ></span>
      <div className='icon absolute top-1/2 left-4 translate-x-0 -translate-y-1/2 duration-500 group-hover:translate-x-[0.4rem]'>
        <ArrowRight className='text-background size-6' />
      </div>
      <span className='button-text text-foreground group-hover:text-background font-manrope absolute top-2/4 left-2/4 ml-4 -translate-x-2/4 -translate-y-2/4 text-center text-lg font-medium tracking-tight whitespace-nowrap duration-500'>
        {label}
      </span>
    </button>
  )
}

export default MotionButton
```
 
 
## Follow-up — 2026-06-21T19:16:18Z

Enhance the "Join the Movement 🚀" button on the Lasgidi Tingz Kitchen homepage with validation, clipboard copy, a premium toast, and an Instagram DM redirect. Additionally, restore the corrupted middle sections of the homepage.

Working directory: c:\Users\sboiworks\Downloads\New folder
Integrity mode: demo

## Requirements

### R1. Restoring index.html Content
Restore the corrupted/missing middle sections of `index.html` (specifically `#showcase`, `#testimonials`, and `#experience` containing the form block) back to their complete, authentic layouts.
Use `scratch/step_4729_replacement.html` (previously extracted from the conversation transcript logs) as the source of truth for these restored sections. Do not fabricate or generate generic replacement content. Ensure correct closing tags and nesting.

### R2. Button Sequence & Validation
Enhance the "Join the Movement 🚀" button in the form to perform the following sequence when clicked:
1. **Form Validation**: Validate that First Name, Last Name, Email, City, and Vibe selection are not empty. If any required field is empty:
   - Prevent submission.
   - Highlight the missing field(s).
   - Show a clear validation message.
   - Do not open Instagram.
2. **Message Generation**: Generate the following exact message:
   ```
   LASGIDI COMMUNITY SIGN-UP

   Name: {firstName} {lastName}
   Email: {email}
   City: {city}
   Vibe: {vibe}

   I'm joining the movement 🚀
   ```
3. **Copy to Clipboard**: Attempt to copy the generated message using `navigator.clipboard.writeText()`. Wait for the copy operation to complete.
4. **Success/Failure Feedback**:
   - *If copy succeeds*: Show a custom premium toast notification (fade-in, matches dark/gold theme) for 4 seconds with:
     - Title: `✓ Details Copied`
     - Message: `Your details have been copied.\nPaste them into the Instagram chat that is about to open.`
   - *If copy fails*: Show a warning toast notification for 4 seconds with:
     - Title: `Clipboard Access Denied`
     - Message: `Instagram has opened.\nPlease manually provide your details in the chat.`
5. **Open Instagram DM**: Wait 300ms after showing the toast to avoid browser race conditions, then open the Instagram DM link in a new tab:
   ```javascript
   window.open("https://ig.me/m/lasgiditingzkitchen", "_blank", "noopener,noreferrer")
   ```

### R3. Exact Button Loading Behavior
While processing (during validation, copy, and before opening the DM):
- Disable the button.
- Change cursor to `wait`.
- Show a loading spinner (preserving design).
- Change button text to: `Preparing Instagram...`

### R4. Preserve Button Design
Only the functionality should change. The "Join the Movement 🚀" button must retain its exact:
- Dimensions
- Gradients
- Typography
- Animations
- Hover effects
- Shadows
- Border styling
Do not rebuild or stylize the button differently.

### R5. Accessibility
Ensure the form is keyboard accessible:
- Button triggers on `Enter` and `Space` keys when focused.
- Form fields have correct `aria-required`, `aria-invalid`, and associated `<label>` tags.
- The toast notification and status messages use `aria-live` or `role="alert"` for screen readers.

## Acceptance Criteria

### Restored Layout
- [ ] The food showcase grid, testimonials, and experience sections render completely on the homepage matching `scratch/step_4729_replacement.html`.
- [ ] No syntax errors or stray HTML tags like `</select>` remain in the markup.

### Button Sequence & Validation
- [ ] Button disables, cursor changes to `wait`, shows loading spinner, and changes text to "Preparing Instagram..." on click.
- [ ] If required fields are empty, shows validation message and prevents navigation.
- [ ] Form details are generated in the exact requested format and copied to the clipboard.
- [ ] If copy succeeds, the success toast appears. If it fails, the warning toast appears.
- [ ] The tab to `https://ig.me/m/lasgiditingzkitchen` is opened 300ms later using `window.open` with `_blank`, `noopener,noreferrer`.

### Accessibility
- [ ] Form fields have proper `aria-required`, `aria-invalid`, and labels.
- [ ] Button has keyboard interaction (Enter and Space key triggers).

## Verification Plan

### Manual Verification
1. Start the server using `node serve.js` and open `http://localhost:3000`.
2. Scroll to the "Become a Lasgidian" form and check if showcase, testimonials, and experience sections are rendering correctly.
3. Attempt to submit with missing fields and verify the validation errors.
4. Fill in all fields, click the button, and check that:
   - The button enters the specified loading state (disabled, wait cursor, spinner, text: "Preparing Instagram...").
   - The details are copied to the clipboard.
   - The custom toast notification appears for 4 seconds.
   - After a 300ms delay, the Instagram DM opens in a new tab.
   - The clipboard content has the exact requested format when pasted.

## Follow-up — 2026-06-24T18:03:51+01:00

Replace the menu card images in the project with the five uploaded images in the exact sequence they were uploaded, matching them respectively to Asun Pasta, Asun Party Tray, Tropical Zobo 2L, Asun Tray - Small, and Tropical Zobo 4L.

Working directory: `C:\Users\sboiworks\Downloads\New folder`
Integrity mode: demo

## Requirements

### R1. Image Assets Placement
Copy and rename the uploaded images from the artifacts folder to the project root with the following names:
* `media__1782320256451.jpg` → `asun-pasta.jpg`
* `media__1782320256483.png` → `asun-party-tray.png`
* `media__1782320256491.jpg` → `tropical-zobo-2l.jpg`
* `media__1782320256497.jpg` → `asun-tray-small.jpg`
* `media__1782320256509.jpg` → `tropical-zobo-4l.jpg`

### R2. Menu Card Image Replacements
Update the image source paths for the menu items in `menu.html`:
* **Asun Pasta** → `asun-pasta.jpg`
* **Asun Party Tray** (Asun Tray - Party) → `asun-party-tray.png`
* **Tropical Zobo 2L** → `tropical-zobo-2l.jpg`
* **Asun Tray - Small** → `asun-tray-small.jpg`
* **Tropical Zobo 4L** → `tropical-zobo-4l.jpg`

### R3. FocusRail Component Sync
Update the image source paths for matching display items in the `focusRailItems` array in `mount.tsx`:
* **Asun Pasta** → `asun-pasta.jpg`
* **Asun Tray - Small** → `asun-tray-small.jpg`
* **Asun Tray - Party** (Asun Tray - Party) → `asun-party-tray.png`
* Recompile the frontend bundle by running `node build.js`.

### R4. UI Preservation
Ensure that existing card dimensions, styles, shadows, borders, spacing, hover states, animations, descriptions, pricing, typography, and responsive layouts remain completely identical. Apply `object-fit: cover` and `object-position: center` to all images to prevent stretching or distortion.

## Acceptance Criteria

### Image Assignments
- [ ] `menu.html` contains the updated image sources for the five specified dishes.
- [ ] `mount.tsx` contains synchronized image sources for matching `focusRailItems`.
- [ ] `react-bundle.js` is rebuilt successfully.
- [ ] No placeholder or incorrect images are displayed for the modified dishes.
- [ ] All card layouts, sizing, hover animations, and typography styles are preserved.
