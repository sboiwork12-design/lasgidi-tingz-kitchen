# M2 Backend Review Handoff Report

## 1. Observation

During static code review of the `auth-server` backend codebase, the following specific code segments and contracts were analyzed:

### Observation A: Contract Mismatch in `POST /api/orders`
- **File**: `auth-server/routes/api.js` (Lines 203, 216)
  ```javascript
  203:     const { items, totalAmount, notes = '' } = req.body;
  ...
  216:       if (!item.menuId || item.quantity === undefined || typeof item.quantity !== 'number' || item.quantity <= 0) {
  ```
- **Contract**: `PROJECT.md` (Line 41)
  ```markdown
  - `POST /api/orders` -> Submit new order from cart (body: `{ items: [ { menu_id, quantity } ], total_amount }`)
  ```

### Observation B: Contract Mismatch in `GET /api/users`
- **File**: `auth-server/routes/api.js` (Lines 21-25)
  ```javascript
  21:     const users = db.all(`
  22:       SELECT email, created_at, role,
  23:              (SELECT COUNT(*) FROM orders WHERE orders.user_id = users.id) AS order_count
  24:       FROM users
  25:     `);
  ```
- **Contract**: `PROJECT.md` (Line 32)
  ```markdown
  - `GET /api/users` -> Returns `{ users: [ { id, email, role, created_at, orders_count } ], stats: { total, old, new } }`
  ```

### Observation C: Contract Mismatch in `GET /auth/session/me`
- **File**: `auth-server/routes/session.js` (Lines 59-68)
  ```javascript
  59:   return res.json({
  60:     id:        user.id,
  61:     email:     user.email,
  62:     firstName: user.first_name,
  63:     lastName:  user.last_name,
  64:     avatarUrl: user.avatar_url,
  65:     isVerified: !!user.is_verified,
  66:     role:      user.role,
  67:     createdAt: user.created_at,
  68:   });
  ```
- **Contract**: `PROJECT.md` (Line 31)
  ```markdown
  - `GET /auth/session/me` -> Returns `{ user: { id, email, first_name, last_name, role } }`
  ```

### Observation D: TypeError & Crash Vulnerability in `PUT /api/menu/:id`
- **File**: `auth-server/routes/api.js` (Lines 94-99, 111-116)
  ```javascript
  94:     const name = req.body.name !== undefined ? req.body.name : existing.name;
  95:     const description = req.body.description !== undefined ? req.body.description : existing.description;
  96:     const price = req.body.price !== undefined ? req.body.price : existing.price;
  97:     const category = req.body.category !== undefined ? req.body.category : existing.category;
  98:     const image_url = req.body.image_url !== undefined ? req.body.image_url : existing.image_url;
  ...
  111:     db.run(
  112:       `UPDATE menus
  113:        SET name = ?, description = ?, price = ?, category = ?, image_url = ?, is_available = ?, updated_at = datetime('now')
  114:        WHERE id = ?`,
  115:       [name.trim(), description.trim(), price, category.trim(), image_url.trim(), is_available ? 1 : 0, req.params.id]
  116:     );
  ```
- **Schema**: `auth-server/db/index.js` (Lines 81, 84)
  ```sql
  description TEXT,
  image_url TEXT,
  ```

### Observation E: Absence of Database Transactions in `POST /api/orders`
- **File**: `auth-server/routes/api.js` (Lines 243-256)
  ```javascript
  243:     db.run(
  244:       `INSERT INTO orders (id, user_id, status, total_amount, notes)
  245:        VALUES (?, ?, 'pending', ?, ?)`,
  246:       [orderId, req.user.id, calculatedTotal, notes.trim()]
  247:     );
  248: 
  249:     for (const verified of verifiedItems) {
  250:       const itemId = uuidv4().replace(/-/g, '');
  251:       db.run(
  252:         `INSERT INTO order_items (id, order_id, menu_id, quantity, price_at_sale)
  253:          VALUES (?, ?, ?, ?, ?)`,
  254:         [itemId, orderId, verified.menuItem.id, verified.quantity, verified.priceAtSale]
  255:       );
  256:     }
  ```

### Observation F: Dead Migration Script Configuration
- **File**: `auth-server/package.json` (Line 9)
  ```json
  "migrate": "node db/migrate.js"
  ```

---

## 2. Logic Chain

1. **Step 1 (Order Submission Mismatch)**: By comparing the implementation of `POST /api/orders` with the contract in `PROJECT.md` (Observation A), we see that the backend destructures `totalAmount` and checks `item.menuId` in camelCase, whereas the contract mandates `total_amount` and `item.menu_id` in snake_case. Therefore, any frontend widget following the contract will send snake_case properties, causing the backend to reject them with `400 Bad Request` errors.
2. **Step 2 (Users Endpoint Mismatch)**: Comparing the implementation of `GET /api/users` with the contract (Observation B) reveals that the user `id` field is entirely missing from the query select statement, and the count of orders is returned as `order_count` instead of `orders_count` (as defined in `PROJECT.md`). This will cause frontend UI widgets to break when trying to read user IDs or order counts.
3. **Step 3 (Session Endpoint Mismatch)**: Comparing `GET /auth/session/me` (Observation C) with `PROJECT.md` shows that the returned response is flat rather than nested under a `{ user: ... }` key, and names are returned as `firstName` and `lastName` (camelCase) instead of `first_name` and `last_name` (snake_case). Frontend integration relying on the session payload structure will fail to identify the authenticated user.
4. **Step 4 (Menu Update Null Pointer Exception)**: The database schema allows `description` and `image_url` to be NULL (Observation D). When seeding the DB, the default items do not have `image_url` set (resulting in `null`). If a `PUT /api/menu/:id` request is sent without an explicit `image_url` in the body, the implementation falls back to `existing.image_url` (which is `null`) and tries to evaluate `image_url.trim()`. Since `null.trim()` is invalid in JavaScript, the server throws a `TypeError` and crashes with a `500 Internal Server Error` on every partial update of a seeded menu item.
5. **Step 5 (Missing Transaction Consistency)**: The order submission route performs multiple independent database writes (Observation E), each causing the in-memory database to persist to the filesystem. If a database constraint fails or the server crashes mid-loop during `order_items` inserts, the parent `orders` record will have been committed to disk without its child `order_items` records. This leaves the database in an inconsistent state (orphaned orders).

---

## 3. Caveats

- **No Dynamic API Verification**: Command execution permissions timed out on the host system, so endpoints could not be verified via live local requests. Verification is based entirely on meticulous static analysis of the source code.
- **Assumed Scope**: The review is scoped strictly to the list of reviewed backend files (`auth-server/db/index.js`, `auth-server/routes/api.js`, `auth-server/server.js`, `auth-server/middleware/auth.js`) and immediate dependents.

---

## 4. Conclusion

**Verdict**: **REQUEST_CHANGES**

The backend implementation contains critical contract mismatches and crashes under common scenarios. It is not ready for frontend integration in its current state.

### Quality Review Report

#### Findings

##### [Critical] Finding 1: API Contract Deviation in `POST /api/orders`
- **What**: Casing discrepancy on fields `total_amount` / `menu_id` between implementation and contract.
- **Where**: `auth-server/routes/api.js` (Lines 203, 216)
- **Why**: Frontend requests using snake_case properties as defined in `PROJECT.md` will fail with validation errors.
- **Suggestion**: Change destructuring to use `total_amount` and inspect `item.menu_id` instead.

##### [Critical] Finding 2: API Contract Deviation in `GET /api/users`
- **What**: User `id` is not returned, and order count field alias is misspelled.
- **Where**: `auth-server/routes/api.js` (Lines 21-25)
- **Why**: Prevents admin dashboard widgets from identifying users or rendering order counts correctly.
- **Suggestion**: Update SQL query to `SELECT id, email, created_at, role...` and alias the subquery as `orders_count`.

##### [Critical] Finding 3: API Contract Deviation in `GET /auth/session/me`
- **What**: Returned payload is not wrapped in `{ user: ... }` and uses camelCase fields.
- **Where**: `auth-server/routes/session.js` (Lines 59-68)
- **Why**: Breaking change for session parsing on all frontend widgets.
- **Suggestion**: Format returned object as `{ user: { id: user.id, email: user.email, first_name: user.first_name, last_name: user.last_name, role: user.role } }`.

##### [Critical] Finding 4: TypeError Crash on Menu Updates (`PUT /api/menu/:id`)
- **What**: Attempting to call `.trim()` on nullable database fields (`description`, `image_url`) that hold `null` values.
- **Where**: `auth-server/routes/api.js` (Lines 94-99, 115)
- **Why**: Calling `null.trim()` throws a TypeError, causing a 500 error on partial updates of any item with null values (such as seeded menu items).
- **Suggestion**: Ensure properties are string-guarded before trimming: `const description = req.body.description !== undefined ? req.body.description : (existing.description || '');` and trim safely.

##### [Major] Finding 5: Lack of Transaction Control during Order Placement
- **What**: No database transaction wrapping `orders` and `order_items` insertions.
- **Where**: `auth-server/routes/api.js` (Lines 243-256)
- **Why**: If a crash or error occurs mid-execution, an order record is persisted without items, corrupting database consistency.
- **Suggestion**: Wrap insertions in a SQL transaction block (`BEGIN TRANSACTION` and `COMMIT`).

##### [Minor] Finding 6: Dead Migrate Script Configuration
- **What**: Non-existent migration file path referenced in `package.json`.
- **Where**: `auth-server/package.json` (Line 9)
- **Why**: running `npm run migrate` fails because `db/migrate.js` is missing.
- **Suggestion**: Remove script or implement a proper migration script.

#### Verified Claims
- **Database schemas for menus, orders, order_items match physical representation contracts** → Verified via inspecting `auth-server/db/index.js` → **PASS** (Physical columns exist)
- **SQL Injection Prevention** → Verified by inspecting query construction in `auth-server/routes/api.js` → **PASS** (All queries use parameterized placeholders)
- **Role Enforcement & Security Checks** → Verified by checking middleware registration order in `auth-server/routes/api.js` → **PASS** (Endpoints register `requireAuth` followed by `requireAdmin`/`requireCustomer`)

---

### Adversarial Review Report

**Overall risk assessment**: **HIGH**

#### Challenges

##### [Critical] Challenge 1: Crash Attack via PUT payload omission
- **Assumption challenged**: The codebase assumes `existing.description` and `existing.image_url` are always safe to trim because they are text fields.
- **Attack scenario**: A request to `PUT /api/menu/:seeded_id` is sent containing only `{ price: 30.00 }`. The backend reads `image_url = null` from the database and tries to call `null.trim()`.
- **Blast radius**: The request crashes with a TypeError, failing to update the resource and returning a `500 Internal Server Error`.
- **Mitigation**: Coalesce nullable values to empty strings before calling `.trim()`.

##### [High] Challenge 2: Inconsistent Database State from Incomplete Orders
- **Assumption challenged**: Order creation will always succeed for both the parent order and child items, or fail gracefully.
- **Attack scenario**: A customer submits an order. The order is inserted into the `orders` table. Then, during the loop to insert items, a database/process failure occurs.
- **Blast radius**: The `orders` record remains in the database with a non-zero `total_amount` but having zero items associated with it.
- **Mitigation**: Wrap the entire operation in a transaction, ensuring rollback on failure.

##### [Medium] Challenge 3: Unhandled Input Types for Trim Operations
- **Assumption challenged**: Inputs sent to the server for string fields (`name`, `description`, `category`, `image_url`, `notes`) will always be strings.
- **Attack scenario**: A malicious user sends `{ name: 12345, category: {} }` to `POST /api/menu`.
- **Blast radius**: The server crashes with `TypeError: name.trim is not a function`, producing a 500 error instead of a graceful validation error.
- **Mitigation**: Validate that these fields are strings before trimming, or cast them explicitly using `String(val)`.

---

### Before / After Code Comparison Table

| File & Line | Description | Before (Current Implementation) | After (Corrected Implementation) |
|---|---|---|---|
| `auth-server/routes/api.js` (L203, L216) | `POST /api/orders` body field names do not match contract. | `const { items, totalAmount, notes = '' } = req.body;`<br>`if (!item.menuId ...)` | `const { items, total_amount, notes = '' } = req.body;`<br>`if (!item.menu_id ...)` |
| `auth-server/routes/api.js` (L21-25) | `GET /api/users` missing `id` and uses wrong column alias for order count. | `SELECT email, created_at, role, (SELECT COUNT(*) FROM orders WHERE orders.user_id = users.id) AS order_count FROM users` | `SELECT id, email, created_at, role, (SELECT COUNT(*) FROM orders WHERE orders.user_id = users.id) AS orders_count FROM users` |
| `auth-server/routes/session.js` (L59-68) | `GET /auth/session/me` response format does not match contract. | `return res.json({ id, email, firstName, lastName, ... })` | `return res.json({ user: { id: user.id, email: user.email, first_name: user.first_name, last_name: user.last_name, role: user.role } })` |
| `auth-server/routes/api.js` (L94-99, L115) | `PUT /api/menu/:id` crashes when nullable fields `description` or `image_url` are null in database. | `const description = req.body.description !== undefined ? req.body.description : existing.description;`<br>`description.trim()` | `const description = req.body.description !== undefined ? req.body.description : (existing.description \|\| '');`<br>`(description ? String(description).trim() : '')` |
| `auth-server/routes/api.js` (L243-256) | `POST /api/orders` lacks database transaction control. | `db.run('INSERT INTO orders...');`<br>`for (...) { db.run('INSERT INTO order_items...'); }` | Wrap operations in a transaction block (e.g. using `db.exec('BEGIN TRANSACTION')` and `db.exec('COMMIT')`, and rolling back on exception). |

---

## 5. Verification Method

To independently verify the observations and findings in this report:

1. **Verify Contract Mismatches**:
   - Inspect `auth-server/routes/api.js` line 203 & 216 and compare with `PROJECT.md` line 41.
   - Inspect `auth-server/routes/api.js` line 21-25 and compare with `PROJECT.md` line 32.
   - Inspect `auth-server/routes/session.js` line 59-68 and compare with `PROJECT.md` line 31.

2. **Verify `PUT /api/menu/:id` Crash**:
   - Launch the server by running `npm run dev` in the `auth-server` directory.
   - Using a API client (like Postman or cURL) or a script, authenticate as an admin user.
   - Perform a partial update (`PUT`) on a seeded menu item (e.g. the first item with ID `Akara & Maple Dipping`) without supplying `image_url` or `description` in the body payload (e.g. `{"price": 25}`).
   - Observe that the request returns `500 Internal Server Error` due to a server-side `TypeError: Cannot read properties of null (reading 'trim')` crash.

3. **Verify Transaction Vulnerability**:
   - Inspect `POST /api/orders` implementation. Note the absence of transaction commands (`BEGIN TRANSACTION`, `COMMIT`, `ROLLBACK`) wrapping the inserts.
