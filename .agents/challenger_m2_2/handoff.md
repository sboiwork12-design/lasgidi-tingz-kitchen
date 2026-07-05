# Handoff Report — M2 Backend Verification & Adversarial Review

## 1. Observation

During our empirical verification of the Milestone M2 backend implementation in `auth-server`, we analyzed the codebase static structures, interface contracts, and database constraints. The following specific observations were recorded:

1. **`auth-server/db/index.js`**:
   - Defines the SQLite schema including `menus`, `orders`, and `order_items` tables.
   - Line 82: `price REAL NOT NULL` under `menus`.
   - Line 85: `is_available INTEGER NOT NULL DEFAULT 1` under `menus`.
   - Line 94: `total_amount REAL NOT NULL` under `orders`.
   - Line 103: `menu_id TEXT NOT NULL REFERENCES menus(id) ON DELETE RESTRICT` under `order_items`.
   - Line 104: `quantity INTEGER NOT NULL` under `order_items`.
   - Line 105: `price_at_sale REAL NOT NULL` under `order_items`.

2. **`auth-server/routes/api.js`**:
   - Line 19: Defines `GET /api/users` route which executes a SQL query on line 21 to fetch users but misses `id` in the select clause:
     ```javascript
     SELECT email, created_at, role,
            (SELECT COUNT(*) FROM orders WHERE orders.user_id = users.id) AS order_count
     FROM users
     ```
   - Line 57: Defines `POST /api/menu` route. On line 59: `const { name, description = '', price, category, image_url = '', is_available = 1 } = req.body;`. On line 75, calls `description.trim()` and `image_url.trim()`.
   - Line 87: Defines `PUT /api/menu/:id` route. Extracts fields from `req.body`, falling back to `existing`. On line 115, calls `description.trim()` and `image_url.trim()`.
   - Line 201: Defines `POST /api/orders` route. On line 203: `const { items, totalAmount, notes = '' } = req.body;`. On line 216: `if (!item.menuId || item.quantity === undefined || typeof item.quantity !== 'number' || item.quantity <= 0)`. On line 246, calls `notes.trim()`.

3. **`auth-server/routes/session.js`**:
   - Line 56: Defines `GET /me` (registered as `/auth/session/me`). On line 59, returns the user object directly at the root with camelCase fields:
     ```javascript
     return res.json({
       id:        user.id,
       email:     user.email,
       firstName: user.first_name,
       lastName:  user.last_name,
       avatarUrl: user.avatar_url,
       isVerified: !!user.is_verified,
       role:      user.role,
       createdAt: user.created_at,
     });
     ```

4. **`auth-server/verify_m2.js`**:
   - Line 45-50: Sets environment port to `3010` and immediately requires `./server`.
   - Line 83: Sends a POST request to `/auth/login` right after server require without any delay or health checking:
     ```javascript
     const adminLoginRes = await apiRequest('POST', '/auth/login', { email: adminEmail, password });
     ```

5. **`PROJECT.md`**:
   - Line 31: Specifies `GET /auth/session/me` -> Returns `{ user: { id, email, first_name, last_name, role } }`.
   - Line 32: Specifies `GET /api/users` -> Returns `{ users: [ { id, email, role, created_at, orders_count } ], stats: ... }`.
   - Line 41: Specifies `POST /api/orders` body format: `{ items: [ { menu_id, quantity } ], total_amount }`.

6. **Execution Restriction**:
   - Standard shell command execution timed out with permission prompts because the environment is automated and non-interactive:
     `Encountered error in step execution: Permission prompt for action 'command' on target 'node auth-server/verify_m2.js' timed out waiting for user response.`

---

## 2. Logic Chain

From the observations, the following logic chain is constructed:

1. **Vulnerability to TypeErrors (Robustness Issue)**:
   - In JS, if `req.body.notes` is passed as `null`, the destructuring `const { notes = '' } = req.body` leaves `notes` as `null` (because defaults only apply to `undefined`).
   - Consequently, calling `notes.trim()` in `POST /api/orders` throws a TypeError. This triggers the router's `catch` block and returns `500 Internal Server Error`.
   - The same bug applies to `description` and `image_url` in `POST /api/menu` and `PUT /api/menu/:id`, and `firstName`/`lastName` in `POST /auth/register`.

2. **Validation Leaks (Business Logic Issue)**:
   - `POST /api/orders` verifies `typeof quantity !== 'number' || quantity <= 0`. It does NOT check whether `quantity` is a whole number (integer).
   - Therefore, a payload containing `quantity: 1.5` is processed successfully.
   - The SQLite database engine accepts this real value in the `INTEGER` column due to dynamic typing, resulting in corrupted order quantities and fractional sales billing.

3. **API Contract Mismatches (Integration Issue)**:
   - **`/auth/session/me`**: The database has snake_case keys, and the `PROJECT.md` contract specifies returning the object wrapped under `user` with snake_case keys. The API instead returns a flat object at the root with camelCase keys (`firstName`, `lastName`).
   - **`/api/users`**: The SQL query fails to SELECT `id`. It also names the count column `order_count` instead of the specified `orders_count`.
   - **`/api/orders`**: The API expects camelCase keys `menuId` and `totalAmount` in the POST body, whereas `PROJECT.md` dictates `menu_id` and `total_amount`.

4. **Integration Test Suite Race Condition (Test Reliability Issue)**:
   - Requiring `./server` initiates Express and starts listening, but this happens inside an asynchronous IIFE (as `db.init()` loads WASM asynchronously).
   - Because `verify_m2.js` fires HTTP fetch requests immediately after importing `./server` without waiting for the server to be listening, the first request will fail with `fetch failed` (connection refused), failing the test run.

---

## 3. Caveats

- We did not perform live dynamic request testing since terminal command execution is blocked in this workspace context. Verification was completed via comprehensive static analysis of the source code.
- We assume that the database client expects exact compliance with the schemas in `PROJECT.md`. If the frontend is also written to handle both camelCase and snake_case, some of the contract mismatches might be mitigated, but the API behavior remains strictly non-compliant.

---

## 4. Conclusion

The M2 backend implementation successfully establishes the SQLite schema and restricts routes to appropriate roles. However, the backend suffers from multiple robustness vulnerabilities (uncaught TypeErrors on null inputs returning 500 errors), validation leaks (allowing fractional ordering), API contract mismatches (differing casing and wrappers from `PROJECT.md`), and a race condition in the test script `verify_m2.js`.

---

## 5. Verification Method

1. **To reproduce the 500 TypeError error**:
   Send a POST request to `/api/orders` with headers for an authenticated customer and the body:
   ```json
   {
     "items": [{"menuId": "any_valid_id", "quantity": 1}],
     "totalAmount": 28.00,
     "notes": null
   }
   ```
   *Expected behavior (robust)*: Returns 201 or 400.
   *Actual behavior (bug)*: Returns `500 Internal Server Error` with `TypeError: Cannot read properties of null (reading 'trim')`.

2. **To reproduce the fractional quantity leak**:
   Send a POST request to `/api/orders` with body:
   ```json
   {
     "items": [{"menuId": "any_valid_id", "quantity": 0.5}],
     "totalAmount": 14.00
   }
   ```
   *Expected behavior (robust)*: Returns `400 Bad Request` (invalid quantity).
   *Actual behavior (bug)*: Returns `201 Created` and persists `0.5` into the orders database.

3. **To run the integration tests reliability**:
   Apply a delay of 500ms in `auth-server/verify_m2.js` immediately after `const app = require('./server');` (line 50) and before `apiRequest('POST', '/auth/login')`.

---

## 6. Challenge Summary

**Overall risk assessment**: MEDIUM

While the backend enforces authentication boundaries (e.g. guest, customer, admin) correctly, the lack of strict schema contract adherence, lack of type sanitation on optional fields, and missing integer quantity checks present clear vulnerabilities that will crash the API server (500s) or corrupt the database records (fractional quantities).

---

## 7. Challenges

### [Medium] Challenge 1: Null Field Type Crashes (Uncaught TypeErrors)
- **Assumption challenged**: User optional inputs (`description`, `notes`, `image_url`, `firstName`, `lastName`) are either absent (`undefined`) or strings.
- **Attack scenario**: A user or frontend submits `"notes": null` or `"description": null`.
- **Blast radius**: The Express route handler throws an uncaught TypeError on `.trim()` inside the try block. The response fails with `500 Internal Server Error`, revealing details to users if in development, and causing API instability.
- **Mitigation**: Update all optional string extractions to verify type before calling `.trim()`, e.g., `(notes && typeof notes === 'string') ? notes.trim() : ''`.

### [Medium] Challenge 2: Fractional Ordering (Validation Bypass)
- **Assumption challenged**: `quantity` is an integer quantity because the column type is defined as `INTEGER`.
- **Attack scenario**: A user orders `quantity: 1.5` of a dish and passes `totalAmount` equal to `1.5 * price`.
- **Blast radius**: The backend accepts and persists a decimal quantity to the SQLite database. This breaks inventory tracking, restaurant dispatch logic, and can cause floating-point rounding issues in transaction logs.
- **Mitigation**: Add a validation step verifying that the quantity is an integer: `Number.isInteger(item.quantity)`.

### [Low] Challenge 3: API Contract Non-compliance
- **Assumption challenged**: The API routes match the contract defined in `PROJECT.md`.
- **Attack scenario**: The frontend submits a cart order using the specified contract keys `menu_id` and `total_amount`.
- **Blast radius**: The request fails with `400 Bad Request` because the backend validates `menuId` and `totalAmount`. Similarly, `GET /auth/session/me` and `GET /api/users` return incorrect formats, breaking client data parsing.
- **Mitigation**: Align implementation keys in `routes/api.js` and `routes/session.js` to match the exact keys (`menu_id`, `total_amount`, `orders_count`, `id`, `user` wrapper object) defined in `PROJECT.md`.

---

## 8. Stress Test Results

| Scenario | Expected Behavior | Predicted Behavior | Pass/Fail |
|---|---|---|---|
| POST `/api/orders` with `"notes": null` | `400 Bad Request` or successful 201 | `500 Internal Server Error` (TypeError) | **FAIL** |
| POST `/api/orders` with `"quantity": 0.5` | `400 Bad Request` (invalid integer) | `201 Created` (Decimal stored in DB) | **FAIL** |
| POST `/api/orders` with `[null]` in items | `400 Bad Request` (invalid item) | `500 Internal Server Error` (TypeError) | **FAIL** |
| GET `/api/users` response payload | Contains user `id` and `orders_count` | Missing `id`, has `order_count` | **FAIL** |
| GET `/auth/session/me` response payload | Wrapped in `{ user: { ... } }`, snake_case | Flat object at root, camelCase | **FAIL** |

---

## 9. Unchallenged Areas

- **OAuth routes (`/auth/google`, `/auth/apple`)**: The OAuth authentication logic was not stress-tested or challenged since it relies on third-party redirection configurations that cannot be mocked offline without live network communication.
- **Rate limiter configuration**: We did not perform high-frequency load testing of the rate limiters due to lack of environment execution capabilities.
