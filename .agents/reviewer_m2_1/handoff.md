# Handoff Report — Backend Review and Adversarial Stress-Test for M2

This report evaluates the backend database schemas, middleware, and Express API endpoints implemented for Milestone M2.

---

## Review & Challenge Summary

- **Verdict**: **REQUEST_CHANGES**
- **Overall Risk Assessment**: **HIGH**

---

## 1. Observation
Below are the exact file paths, lines, and patterns observed during the review:

### A. Missing `id` and Wrong Column Alias in `/api/users` Endpoint
In `auth-server/routes/api.js` (lines 21-25):
```javascript
    const users = db.all(`
      SELECT email, created_at, role,
             (SELECT COUNT(*) FROM orders WHERE orders.user_id = users.id) AS order_count
      FROM users
    `);
```
*Contrast with `PROJECT.md` line 32*:
```markdown
- **Users List (Admin Only)**: `GET /api/users` -> Returns `{ users: [ { id, email, role, created_at, orders_count } ], stats: { total, old, new } }`
```

### B. Payload Case Mismatch (camelCase vs. snake_case) in `/api/orders`
In `auth-server/routes/api.js` (lines 203, 216):
```javascript
    const { items, totalAmount, notes = '' } = req.body;
    ...
    if (!item.menuId || item.quantity === undefined || typeof item.quantity !== 'number' || item.quantity <= 0) {
```
*Contrast with `PROJECT.md` line 41*:
```markdown
- `POST /api/orders` -> Submit new order from cart (body: `{ items: [ { menu_id, quantity } ], total_amount }`)
```

### C. Missing Wrapper & Wrong Case in `/auth/session/me`
In `auth-server/routes/session.js` (lines 59-68):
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
*Contrast with `PROJECT.md` line 31*:
```markdown
- **Session Info**: `GET /auth/session/me` -> Returns `{ user: { id, email, first_name, last_name, role } }`
```

### D. Multi-write Atomicity in Order Insertion
In `auth-server/routes/api.js` (lines 242-256):
```javascript
    const orderId = uuidv4().replace(/-/g, '');
    db.run(
      `INSERT INTO orders (id, user_id, status, total_amount, notes)
       VALUES (?, ?, 'pending', ?, ?)`,
      [orderId, req.user.id, calculatedTotal, notes.trim()]
    );

    for (const verified of verifiedItems) {
      const itemId = uuidv4().replace(/-/g, '');
      db.run(
        `INSERT INTO order_items (id, order_id, menu_id, quantity, price_at_sale)
         VALUES (?, ?, ?, ?, ?)`,
        [itemId, orderId, verified.menuItem.id, verified.quantity, verified.priceAtSale]
      );
    }
```

### E. Unsafe String Manipulation (`.trim()`) on Untyped Fields
In `auth-server/routes/api.js` (lines 59, 75, 203, 246):
```javascript
    const { name, description = '', price, category, image_url = '', is_available = 1 } = req.body;
    ...
    [id, name.trim(), description.trim(), price, category.trim(), image_url.trim(), is_available ? 1 : 0]
```
If a payload contains `description: { malicious: "object" }`, the call to `description.trim()` throws a `TypeError: description.trim is not a function`, causing a 500 error instead of a handled 400 validation response.

### F. Weak Integer Quantity Check
In `auth-server/routes/api.js` (line 216):
```javascript
    if (!item.menuId || item.quantity === undefined || typeof item.quantity !== 'number' || item.quantity <= 0) {
```
Using `typeof item.quantity !== 'number'` allows floats (e.g., `1.5`) to pass validation and get written to the database.

### G. Strict Over-restriction on Orders by Role Check
In `auth-server/routes/api.js` (lines 174, 201):
```javascript
router.get('/orders/me', requireAuth, requireCustomer, (req, res) => {
router.post('/orders', requireAuth, requireCustomer, (req, res) => {
```
The `requireCustomer` middleware blocks users with role `admin` from placing test orders or viewing their own order history.

---

## 2. Logic Chain
1. **Contract Mismatches**: 
   - `GET /api/users` omits `id` and uses the key `order_count` instead of `orders_count`. The React dashboard widget (M4) expects `id` and `orders_count` as specified in `PROJECT.md` and will fail to display user tables/statistics properly.
   - `POST /api/orders` parses `totalAmount` and `menuId`. If the React cart/checkout widget (M5) sends `total_amount` and `menu_id` per contract, checkout will crash with 400 errors.
   - `GET /auth/session/me` omits the outer `{ user: ... }` wrapper and uses camelCase (`firstName`, `lastName`) instead of snake_case (`first_name`, `last_name`). Any mounting logic checking for `response.data.user.role` will fail.
2. **Database Integrity & Atomicity**:
   - In `POST /api/orders`, the lack of a transaction wrapper means that if insertion of any order item fails after inserting the order record, the database becomes corrupt (abandoned order record with no items). 
3. **Application Security & Stability**:
   - The lack of type checking before trimming strings allows malicious or malformed JSON objects/arrays to cause unhandled crashes (TypeError), exposing internal 500 server logs to consumers.
   - Allowing floating-point quantities in order validation creates billing inconsistencies.

---

## 3. Caveats
- Direct test suite execution (`verify_m2.js`) timed out because running commands in the environment requires approval which was not granted in time. All findings are verified through strict static analysis.
- The default `created_at` timestamp comparison in SQLite works lexicographically because of the ISO 8601 formatting, which is correct.

---

## 4. Conclusion
While the schema structure has foreign keys and default seed data configured, there are critical interface mismatches and security/robustness gaps. The code requires fixes before approval can be granted.

---

## 5. Before/After Code Comparison

| Issue Location | Before (Current Implementation) | After (Proposed Correction) |
| :--- | :--- | :--- |
| **`auth-server/routes/api.js`**<br>(Lines 21-25)<br>User list columns | ```javascript<br>    const users = db.all(`<br>      SELECT email, created_at, role,<br>             (SELECT COUNT(*) FROM orders WHERE orders.user_id = users.id) AS order_count<br>      FROM users<br>    `);<br>``` | ```javascript<br>    const users = db.all(`<br>      SELECT id, email, created_at, role,<br>             (SELECT COUNT(*) FROM orders WHERE orders.user_id = users.id) AS orders_count<br>      FROM users<br>    `);<br>``` |
| **`auth-server/routes/api.js`**<br>(Lines 203, 216)<br>Order payload properties | ```javascript<br>    const { items, totalAmount, notes = '' } = req.body;<br>    ...<br>    if (!item.menuId || item.quantity === undefined || ...)<br>``` | ```javascript<br>    const { items, total_amount, notes = '' } = req.body;<br>    ...<br>    if (!item.menu_id || item.quantity === undefined || ...)<br>``` |
| **`auth-server/routes/session.js`**<br>(Lines 59-68)<br>Session user wrapper | ```javascript<br>  return res.json({<br>    id:        user.id,<br>    email:     user.email,<br>    firstName: user.first_name,<br>    lastName:  user.last_name,<br>    avatarUrl: user.avatar_url,<br>    isVerified: !!user.is_verified,<br>    role:      user.role,<br>    createdAt: user.created_at,<br>  });<br>``` | ```javascript<br>  return res.json({<br>    user: {<br>      id:          user.id,<br>      email:       user.email,<br>      first_name:  user.first_name,<br>      last_name:   user.last_name,<br>      role:        user.role<br>    }<br>  });<br>``` |
| **`auth-server/routes/api.js`**<br>(Lines 242-256)<br>Multi-write Transaction | ```javascript<br>    const orderId = uuidv4().replace(/-/g, '');<br>    db.run(<br>      `INSERT INTO orders ...`,<br>      [orderId, req.user.id, ...]<br>    );<br>    for (const verified of verifiedItems) {<br>      db.run(<br>        `INSERT INTO order_items ...`,<br>        [itemId, orderId, ...]<br>      );<br>    }<br>``` | ```javascript<br>    const orderId = uuidv4().replace(/-/g, '');<br>    let transactionStarted = false;<br>    try {<br>      db.exec('BEGIN TRANSACTION');<br>      transactionStarted = true;<br>      db.run(<br>        `INSERT INTO orders ...`,<br>        [orderId, req.user.id, ...]<br>      );<br>      for (const verified of verifiedItems) {<br>        db.run(<br>          `INSERT INTO order_items ...`,<br>          [itemId, orderId, ...]<br>        );<br>      }<br>      db.exec('COMMIT');<br>    } catch (dbErr) {<br>      if (transactionStarted) {<br>        try { db.exec('ROLLBACK'); } catch (_) {}<br>      }<br>      throw dbErr;<br>    }<br>``` |
| **`auth-server/routes/api.js`**<br>(Lines 59, 203)<br>String Type Checking | ```javascript<br>    const { name, description = '', price, category, image_url = '' } = req.body;<br>    // Calls to .trim() are made directly on parameters.<br>``` | ```javascript<br>    const { name, description = '', price, category, image_url = '' } = req.body;<br>    if (typeof description !== 'string' || typeof image_url !== 'string') {<br>      return res.status(400).json({ error: 'Text fields must be strings.' });<br>    }<br>``` |
| **`auth-server/routes/api.js`**<br>(Line 216)<br>Float Quantity Bypass | ```javascript<br>typeof item.quantity !== 'number' || item.quantity <= 0<br>``` | ```javascript<br>!Number.isInteger(item.quantity) || item.quantity <= 0<br>``` |
| **`auth-server/routes/api.js`**<br>(Lines 174, 201)<br>Admin Orders Bypass | ```javascript<br>router.get('/orders/me', requireAuth, requireCustomer, ...)<br>router.post('/orders', requireAuth, requireCustomer, ...)<br>``` | ```javascript<br>router.get('/orders/me', requireAuth, ...)<br>router.post('/orders', requireAuth, ...)<br>``` |

---

## 6. Verification Method
1. **Verification of Schema Enforcement**:
   Inspect database initialization configuration in `auth-server/db/index.js` to confirm `PRAGMA foreign_keys = ON` execution.
2. **Static Check of Route Mappings**:
   Open `auth-server/routes/api.js` and verify if query keys match `PROJECT.md` contracts.
3. **Execution of Modified Integration Tests**:
   Correct the test cases in `auth-server/verify_m2.js` to match the exact `PROJECT.md` contract payload formatting and rerun using `node verify_m2.js`.
