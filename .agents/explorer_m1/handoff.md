# Handoff Report — Exploration & Schema Design (M1)

## 1. Observation
We observed the following details in the codebase files:
- **`PROJECT.md`**: Defines architecture, code layout, milestones, and API contracts (Lines 29-42):
  - Session Info: `GET /auth/session/me` -> Returns `{ user: { id, email, first_name, last_name, role } }`
  - Users List (Admin Only): `GET /api/users`
  - Menu Management: `GET /api/menu`, `POST /api/menu`, `PUT /api/menu/:id`, `DELETE /api/menu/:id`
  - Order Management: `GET /api/orders`, `GET /api/orders/me`, `POST /api/orders`
- **`index.html`** & **`menu.html`**:
  - Contains User Auth Widget container: `<div id="authWidget" class="auth-widget"></div>` (e.g., `index.html` line 1163, `menu.html` line 1427) loaded with `<script src="auth-widget.js"></script>`.
  - Shopping Cart Drawer container: `<div class="cart-drawer" id="cartDrawer">` (e.g., `index.html` line 1266, `menu.html` line 375).
  - Floating menubar containing cart badge: `<span id="cartCountBadge" class="count-badge">0</span>` (e.g., `index.html` line 1251, `menu.html` line 269).
  - Dish items are static `.dcard` items in `menu.html` (e.g., Lines 1538-1700+) and use `.add-slide` slider buttons to prompt quantity selection modals (`.qty-modal` on lines 1121-1160 in `menu.html`) before adding items to `localStorage.getItem('ltk-cart')` (e.g., line 3150).
- **`mount.tsx`**:
  - Entry point for Esbuild compilation (`build.js` -> `react-bundle.js`). It currently iterates over `.react-slide-button` elements and renders `<MotionButton label="Add to Cart" />` (Lines 5-9).
- **`auth-server/db/index.js`**:
  - Configures an in-memory SQLite (`sql.js`) which exports to disk (`lasgidi.db`) synchronously.
  - Declares the `users` schema (Lines 35-46) containing `role TEXT NOT NULL DEFAULT 'customer'`.
  - Exposes database wrapper helpers `get(sql, params)`, `all(sql, params)`, and `run(sql, params)` which automatically call the `persist()` synchronization mechanism (Lines 85-120).
- **`auth-server/middleware/auth.js`**:
  - Extracts JWT token from cookie `ltk_access` or `Authorization: Bearer <token>` header, verifies it, and attaches the payload as `req.user = { id: payload.sub, email: payload.email, role: payload.role }` (Lines 10-31).
- **`auth-server/lib/tokens.js`**:
  - Sets cookies `ltk_access` and `ltk_refresh` in `setAuthCookies(res, { accessToken, refreshToken })` (Lines 73-76).
  - Encodes the user's ID, email, and role inside the access token JWT (Lines 14-20).

---

## 2. Logic Chain
- **Observation**: Both `index.html` and `menu.html` contain `#authWidget` and load `auth-widget.js` which dynamically queries the `/auth/session/me` API endpoint.
- **Inference**: A consolidated React Auth Widget can be mounted in `#authWidget` using `mount.tsx`, removing the necessity of separate static scripts.
- **Observation**: Shopping cart data is currently stored locally in `localStorage` (`ltk-cart`) and rendered via vanilla JS inside `#cartDrawer`.
- **Inference**: By creating a React Cart Widget, we can render the cart inside `#cartDrawer` dynamically, syncing the state directly with the database via `POST /api/orders` when the checkout slider is activated.
- **Observation**: `menu.html` has static `.dcard` markups for dishes.
- **Inference**: A React Menu Widget can replace `#dishGrid` entirely, loading data dynamically from `GET /api/menu` and providing filterable category tabs.
- **Observation**: Access tokens contain `role` in the JWT payload, and the authentication middleware attaches this payload to `req.user`.
- **Inference**: We can validate administrative privileges in route handlers by verifying `req.user.role === 'admin'` and returning a `403 Forbidden` error if invalid.
- **Observation**: SQLite schema needs tables for menus, orders, and order items.
- **Inference**: We can write explicit SQLite tables with strict foreign key constraints (referencing the existing `users` table) and checks.

---

## 3. Caveats
- Since the database uses `sql.js`, all database writes must call the `persist()` function or use the wrapper functions (`db.run`, `db.exec`) defined in `auth-server/db/index.js` to ensure the database exports successfully to disk. Calling raw queries directly on the DB object without exporting will result in lost state after server restart.
- SQLite foreign key checks are disabled by default in SQLite. During backend initialization, we must run `PRAGMA foreign_keys = ON;` on the database connection.
- The `is_verified` column in the existing `users` table is stored as an integer (`0` or `1`). Boolean values must be cast appropriately in JSON payloads.

---

## 4. Conclusion

### A. HTML Layout Analysis
The HTML files are structured as vanilla layouts with specific containers designated for component mounting:
1. **User Authentication Container**:
   - Selector: `#authWidget` (found in both `index.html` and `menu.html` headers).
   - Current State: Manipulated by `auth-widget.js` to display profile info or trigger the `#authOverlay` modal.
   - Mounting Strategy: Replace the vanilla script with a React mount in `mount.tsx` targeting `#authWidget`.
2. **Shopping Cart Container**:
   - Selector: `#cartDrawer` (drawer) and `#cartOverlay` (backdrop).
   - Trigger: `#navCartBtn` (floating menu item) toggles the `open` class on both elements.
   - Current State: Managed by vanilla JS functions `openCartDrawer()` / `closeCartDrawer()` and `localStorage` syncing.
   - Mounting Strategy: Mount a React Cart Widget in `#cartDrawer` that replaces the static drawer contents.
3. **Menu Grid Container**:
   - Selector: `#dishGrid` (inside `.menu-section-container` on `menu.html`).
   - Current State: Hardcoded `.dcard` grids for Starters, Mains, and Drinks.
   - Mounting Strategy: Mount a React Menu Grid in `#dishGrid` that reads from the database.
4. **Admin Dashboard Placeholders**:
   - Selector: Not yet present in HTML.
   - Strategy: Create a new HTML file `admin.html` with a dashboard container `#adminDashboard` where the React Admin widget will mount.

### B. Backend Auth & Role Analysis
1. **Cookie Session Strategy**:
   - Access Token: `ltk_access` HttpOnly cookie containing a JWT (TTL: 15m). Signed with `process.env.JWT_SECRET`.
   - Refresh Token: `ltk_refresh` HttpOnly cookie containing a JWT (TTL: 7d). Signed with `process.env.JWT_REFRESH_SECRET` and hashed/stored in database table `refresh_tokens`.
2. **Role Validation**:
   - The user's role is stored as `role` (`TEXT NOT NULL DEFAULT 'customer'`) in the `users` table.
   - The verified token properties are attached to `req.user` by the `requireAuth` middleware inside `auth-server/middleware/auth.js`.
   - Admin access can be enforced using a custom middleware:
     ```javascript
     function requireAdmin(req, res, next) {
       if (!req.user || req.user.role !== 'admin') {
         return res.status(403).json({ error: 'Access denied. Administrator privileges required.' });
       }
       next();
     }
     ```

### C. Database Schema Design (SQLite DDL)
We will expand the database initialization in `auth-server/db/index.js` with three new tables:

```sql
-- Enable foreign keys at connection setup
PRAGMA foreign_keys = ON;

-- 1. MENUS TABLE
CREATE TABLE IF NOT EXISTS menus (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  description   TEXT,
  price         REAL NOT NULL CHECK (price >= 0),
  category      TEXT NOT NULL, -- 'starters' | 'mains' | 'grills' | 'local' | 'noodles' | 'drinks' | 'specials' | 'takeaway'
  image_url     TEXT,
  is_available  INTEGER NOT NULL DEFAULT 1 CHECK (is_available IN (0, 1)),
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 2. ORDERS TABLE
CREATE TABLE IF NOT EXISTS orders (
  id            TEXT PRIMARY KEY,
  user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'cancelled')),
  total_amount  REAL NOT NULL CHECK (total_amount >= 0),
  notes         TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);

-- 3. ORDER ITEMS TABLE (Stores snapshot prices to protect against updates)
CREATE TABLE IF NOT EXISTS order_items (
  id            TEXT PRIMARY KEY,
  order_id      TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_id       TEXT NOT NULL REFERENCES menus(id) ON DELETE RESTRICT,
  quantity      INTEGER NOT NULL CHECK (quantity > 0),
  price_at_sale REAL NOT NULL CHECK (price_at_sale >= 0),
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
```

#### Seed Data for `menus` Table
```sql
INSERT OR IGNORE INTO menus (id, name, description, price, category, image_url, is_available) VALUES 
('f8a42b109e7c4f82875b2e8d7a1c9e83', 'Akara & Maple Dipping', 'Crispy black-eyed pea fritters served with our signature maple-chilli dipping sauce bridging Lagos and Toronto.', 22.00, 'starters', 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=700&q=80', 1),
('c8d19e023f8b4a769e5d1c2b3a4f8902', 'Moin Moin Terrine', 'Street-market steamed bean cake elevated as a fine terrine. Puréed black-eyed peas with smoked fish and egg yolk, set cold.', 26.00, 'starters', 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=700&q=80', 1),
('e1f82b73a9484b8d8c2e1f0b9a8d7c6b', 'Gidi Honey Suya Wings', 'Crispy golden jumbo chicken wings tossed in our signature honey-suya pepper glaze. Served with spiced yogurt dip.', 24.00, 'starters', 'https://images.unsplash.com/photo-1544025162-d76538b2a526?w=700&q=80', 1),
('b9e82c73f4d84a7e9d1c2b3f4a5e6f7a', 'Smoky Jollof & Boreal Oil', 'Party-style smoky jollof rice cooked over charcoal with a signature crispy bottom, drizzled with cold-pressed Canadian boreal oil.', 28.00, 'mains', 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=700&q=80', 1),
('a8b7c6d5e4f32a1b0c9d8e7f6a5b4c3d', 'Oxtail Efo Riro Braise', 'Fall-off-the-bone beef oxtail, slow-braised for 12 hours in a rich Lagos-style efo riro with heritage Niagara tomatoes.', 42.00, 'mains', 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=700&q=80', 1),
('d9c8b7a6f5e4d3c2b1a0e9d8c7b6a5b4', 'Egusi & Wild Chanterelles', 'Hand-ground egusi melon seeds cooked with local Ontario chanterelle mushrooms, red palm oil, and dried prawns.', 32.00, 'mains', 'https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?w=700&q=80', 1);
```

### D. API Endpoint Designs

#### 1. Users List & Stats (Admin Only)
- **Path**: `GET /api/users`
- **Auth**: Required (`requireAuth` + `requireAdmin`)
- **Response**: `200 OK`
  ```json
  {
    "users": [
      {
        "id": "user_id_hex",
        "email": "customer@domain.com",
        "role": "customer",
        "createdAt": "2026-06-17T12:00:00Z",
        "ordersCount": 5
      }
    ],
    "stats": {
      "total": 120,
      "active": 90,
      "new": 10
    }
  }
  ```

#### 2. Get Menu (Public)
- **Path**: `GET /api/menu`
- **Auth**: Public (or `optionalAuth`)
- **Response**: `200 OK`
  ```json
  [
    {
      "id": "f8a42b109e7c4f82875b2e8d7a1c9e83",
      "name": "Akara & Maple Dipping",
      "description": "Crispy black-eyed pea fritters...",
      "price": 22.0,
      "category": "starters",
      "imageUrl": "https://...",
      "isAvailable": true
    }
  ]
  ```

#### 3. Create Menu Item (Admin Only)
- **Path**: `POST /api/menu`
- **Auth**: Required (`requireAuth` + `requireAdmin`)
- **Request Body**:
  ```json
  {
    "name": "Peppered Gizzard",
    "description": "Spicy chicken gizzard slow-cooked...",
    "price": 18.0,
    "category": "starters",
    "imageUrl": "https://...",
    "isAvailable": true
  }
  ```
- **Response**: `201 Created`
  ```json
  {
    "message": "Menu item created successfully.",
    "menuItem": {
      "id": "new_menu_id_hex",
      "name": "Peppered Gizzard",
      "description": "Spicy chicken gizzard slow-cooked...",
      "price": 18.0,
      "category": "starters",
      "imageUrl": "https://...",
      "isAvailable": true
    }
  }
  ```

#### 4. Update Menu Item (Admin Only)
- **Path**: `PUT /api/menu/:id`
- **Auth**: Required (`requireAuth` + `requireAdmin`)
- **Request Body**: (Partial parameters allowed)
  ```json
  {
    "price": 19.5,
    "isAvailable": false
  }
  ```
- **Response**: `200 OK`
  ```json
  {
    "message": "Menu item updated successfully.",
    "menuItem": {
      "id": "f8a42b10...",
      "name": "Akara & Maple Dipping",
      "price": 19.5,
      "isAvailable": false
    }
  }
  ```

#### 5. Delete Menu Item (Admin Only)
- **Path**: `DELETE /api/menu/:id`
- **Auth**: Required (`requireAuth` + `requireAdmin`)
- **Response**: `200 OK`
  ```json
  {
    "message": "Menu item deleted successfully."
  }
  ```

#### 6. List All Orders (Admin Only)
- **Path**: `GET /api/orders`
- **Auth**: Required (`requireAuth` + `requireAdmin`)
- **Response**: `200 OK`
  ```json
  [
    {
      "id": "order_id_hex",
      "userId": "user_id_hex",
      "userEmail": "customer@domain.com",
      "status": "pending",
      "totalAmount": 54.0,
      "notes": "Extra spicy please",
      "createdAt": "2026-06-17T12:00:00Z",
      "items": [
        {
          "menuId": "f8a42b109e7c4f82875b2e8d7a1c9e83",
          "name": "Akara & Maple Dipping",
          "quantity": 1,
          "priceAtSale": 22.0
        }
      ]
    }
  ]
  ```

#### 7. List My Orders
- **Path**: `GET /api/orders/me`
- **Auth**: Required (`requireAuth`)
- **Response**: `200 OK`
  (Same structure as above, filtered for requesting user)

#### 8. Submit Order
- **Path**: `POST /api/orders`
- **Auth**: Required (`requireAuth`)
- **Request Body**:
  ```json
  {
    "items": [
      {
        "menuId": "f8a42b109e7c4f82875b2e8d7a1c9e83",
        "quantity": 2
      }
    ],
    "totalAmount": 44.0,
    "notes": "Please deliver quickly"
  }
  ```
- **Response**: `201 Created`
  ```json
  {
    "message": "Order placed successfully.",
    "orderId": "placed_order_id_hex"
  }
  ```

#### 9. Update Order Status (Admin Only)
- **Path**: `PUT /api/orders/:id/status`
- **Auth**: Required (`requireAuth` + `requireAdmin`)
- **Request Body**:
  ```json
  {
    "status": "processing"
  }
  ```
- **Response**: `200 OK`
  ```json
  {
    "message": "Order status updated successfully.",
    "status": "processing"
  }
  ```

### E. Implementation Recommendations for Milestone M2
1. **Migration Hook**: Put the DDL queries directly inside the database initialization routine in `auth-server/db/index.js` or write a dedicated script `auth-server/db/migrate.js` to create the tables.
2. **Transaction Handling**: In order placement (`POST /api/orders`), use a database transaction or ensure atomic execution so that if inserting `order_items` fails, the parent `orders` insertion is rolled back.
3. **Route Module**: Define a new router `auth-server/routes/api.js` to handle all the `/api/*` endpoints. Register it in `server.js`:
   ```javascript
   const apiRoutes = require('./routes/api');
   app.use('/api', apiRoutes);
   ```

---

## 5. Verification Method
1. **Database Schema Verification**:
   - Run the migrate script `npm run migrate` (once implemented in M2) and inspect the created schema using a SQLite viewer or run:
     ```bash
     sqlite3 auth-server/data/lasgidi.db ".schema"
     ```
2. **API Endpoint Verification**:
   - Using Postman, curl, or standard integration tests, make sure:
     - Unauthenticated requests to `/api/menu` succeed.
     - Unauthenticated requests to `/api/orders` or `/api/users` fail with `401 Unauthorized`.
     - Non-admin authenticated requests (role = `customer`) to `/api/users` or `POST /api/menu` fail with `403 Forbidden`.
