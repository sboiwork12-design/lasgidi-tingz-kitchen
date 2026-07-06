# Walkthrough: Production Supabase Integration

We have completed the migration of **Lasgidi Tingz Kitchen** to a serverless production backend powered by **Supabase**. The frontend is fully integrated directly with the database and authentication layers, utilizing client-side SDK bindings to preserve all existing layouts, responsiveness, transitions, and glassmorphic designs.

---

## 1. Database Relational Schema ([schema.sql](file:///C:/Users/sboiworks/Downloads/New%20folder/schema.sql))
A clean, normalized database schema was designed and exported into `schema.sql`. It includes the following tables:
- **`profiles`**: Linked to `auth.users` with automated trigger creation on new sign-ups. Manages role roles (`customer`, `staff`, `manager`, `admin`, `super_admin`) and statuses (`active`, `disabled`).
- **`menu`**: Stores available dishes, prices, and categories, supporting real-time management.
- **`orders` & `order_items`**: Tracks customer orders, subtotals, notes, and payment methods.
- **`reservations`**: Supports table bookings with guest counts and scheduling constraints.
- **`messages`**: Captures contact form submissions with subjects and reading statuses.
- **`addresses`**: Enables customers to save and select multiple delivery addresses.
- **`favourites`**: Connects users to saved menu items.
- **`audit_logs` & `notifications`**: Prepares logging and alerting pipelines.

### Automated Profile Creation Trigger
A PL/pgSQL trigger automatically duplicates metadata (such as `first_name` and `last_name` provided during registration) from `auth.users` into `public.profiles`.

### Row Level Security (RLS) Policies
- All tables have Row Level Security enabled.
- Customers can only read and modify their own records.
- Guests have public write access to book tables (`reservations`) and submit messages (`messages`).
- Admins and managers have global read access, with admins holding write control.
- An recursion-safe helper function `public.get_user_role(user_id)` was created to evaluate roles within policies without triggering table lookup loops.

---

## 2. Configuration & Build System ([build.js](file:///C:/Users/sboiworks/Downloads/New%20folder/build.js))
- Created `.env` and `.env.example` templates to document required variables (`SUPABASE_URL` and `SUPABASE_ANON_KEY`).
- Refactored `build.js` to parse `.env` locally, automatically generate a public `supabase-config.js` script block at compile time, and inject environment definitions into the esbuild React bundle.
- Configured `.gitignore` to exclude local `.env` and generated `supabase-config.js` to prevent secret leaks.

---

## 3. Reusable Supabase Client ([lib/supabase.ts](file:///C:/Users/sboiworks/Downloads/New%20folder/lib/supabase.ts))
- Created a single instance configuration module exporting `supabase` initialized with public anonymous credentials.

---

## 4. Frontend & Dashboards Integration
- **Auth Widget ([auth-widget.js](file:///C:/Users/sboiworks/Downloads/New%20folder/auth-widget.js)):**
  - Swapped local Express authentication fetch requests with direct Supabase SDK calls (email signup, email signin, OTP signup confirmation, OTP recovery confirmation, forgot password, logout, and anonymous guest login).
  - Integrated Google and Apple OAuth redirect flows side-by-side using unified flex layouts.
  - Linked `supabase.auth.onAuthStateChange` to automatically restore active sessions on page load and trigger immediate user state updates across page headers.
- **Admin Dashboard ([admin-dashboard.tsx](file:///C:/Users/sboiworks/Downloads/New%20folder/components/admin-dashboard.tsx)):**
  - Updated all reading states to fetch telemetry directly from Supabase.
  - Bound actions to modify user roles, disable/enable accounts (by toggling status), delete profiles, transition order preparation pipelines, confirm table reservations, check message lists, and edit menu overrides.
- **Customer Dashboard ([user-dashboard.tsx](file:///C:/Users/sboiworks/Downloads/New%20folder/components/user-dashboard.tsx)):**
  - Integrated cart checkout to create order headers and items transactionally.
  - Bound profile settings to update name/avatar details in `profiles` and change passwords.
  - Added Address list editing and default selection management.
  - **Saved Favourites Tab (NEW):** Integrated a new Favourites panel listing the menu, letting authenticated customers toggle dishes into their saved profile list using direct Supabase queries.
- **Security Check Guards ([admin.html](file:///C:/Users/sboiworks/Downloads/New%20folder/admin.html) / [user.html](file:///C:/Users/sboiworks/Downloads/New%20folder/user.html)):**
  - Modified early redirect script blocks to utilize Supabase Auth session fetches, blocking guest users and non-administrative accounts instantly before bundling React assets to prevent visual flashes.

---

## 5. Verification & GitHub Synchronization
- Compiled the codebase successfully with zero typescript, linter, or bundler errors.
- Committed and pushed all integration files to the remote repository.
- **Sync Status:**
  - **Origin URL:** `https://github.com/sboiwork12-design/lasgidi-tingz-kitchen.git`
  - **Branch:** `main`
  - **Latest Commit Hash:** `a47b33a2cae06180a3a4c52fb58f7009cb9f3ef0`
