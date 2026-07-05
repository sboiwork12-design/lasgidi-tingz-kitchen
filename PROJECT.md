# Project: Lasgidi Tingz Kitchen React Dashboard Integration

## Architecture
- **Frontend**: Vanilla HTML and CSS serving as the core layout wrapper. React widgets are bundled into a single `react-bundle.js` and mounted dynamically into specified DOM container elements. Tailwind CSS is used for styling. Framer Motion is used for high-end micro-interactions and animations.
- **Backend**: An Express.js + SQLite authentication and session management server (`auth-server`) running on port 3001. We will extend it with custom tables and APIs to manage Users, Menus, and Orders.
- **Data Flow**: React widgets fetch database items and submit updates to the `auth-server` using cookie-based session headers (`ltk_access` token).

## Code Layout
- `auth-server/`: Node.js backend.
  - `db/`: SQLite initialization and query helpers.
  - `routes/`: Express routers for authentication, Google/Apple OAuth, and session info.
- `components/`: React component source files.
  - `ui/`: Reusable Tailwind/Framer-Motion styled UI primitives (e.g. `slide-button.tsx`, `apple-tahoe-liquid-glass-button.tsx`).
- `index.html`: Main customer home page.
- `menu.html`: Customer menu ordering page.
- `mount.tsx`: Main React entry point that queries DOM container selectors and renders components.
- `build.js`: Compiles `mount.tsx` into `react-bundle.js`.

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| M1 | Exploration & Schema Design | Analyze vanilla HTML files, design SQLite tables and APIs | None | DONE |
| M2 | SQLite Backend API Extension | Implement users, menus, and orders API endpoints | M1 | PLANNED |
| M3 | Bundling & Mount Setup | Setup mounting pages/DOM nodes and bundle pipeline | M2 | PLANNED |
| M4 | Admin Dashboard Widget | Build React dashboard for orders, users, and menu edits | M3 | PLANNED |
| M5 | User Dashboard Widget | Build React widget for Cart and purchased orders | M3 | PLANNED |
| M6 | System Verification & Audit | End-to-end integration tests and audit verification | M4, M5 | PLANNED |

## Interface Contracts
### React Frontend ↔ Auth Server API
- **Session Info**: `GET /auth/session/me` -> Returns `{ user: { id, email, first_name, last_name, role } }`
- **Users List (Admin Only)**: `GET /api/users` -> Returns `{ users: [ { id, email, role, created_at, orders_count } ], stats: { total, old, new } }`
- **Menu Management**:
  - `GET /api/menu` -> Returns `[ { id, name, description, price, category, image_url, is_available } ]`
  - `POST /api/menu` -> Create menu item (Admin only)
  - `PUT /api/menu/:id` -> Update menu item (Admin only)
  - `DELETE /api/menu/:id` -> Delete menu item (Admin only)
- **Order Management**:
  - `GET /api/orders` -> List all orders (Admin only)
  - `GET /api/orders/me` -> List logged-in user's orders
  - `POST /api/orders` -> Submit new order from cart (body: `{ items: [ { menu_id, quantity } ], total_amount }`)
