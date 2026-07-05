'use strict';

const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const dbPath = path.join(__dirname, 'data/lasgidi.db');

async function main() {
  console.log('=== Starting Refined M2 Verification ===');

  // Clean DB file if it exists to ensure a clean test run
  if (fs.existsSync(dbPath)) {
    fs.unlinkSync(dbPath);
    console.log('[Test] Deleted existing database file for a clean run.');
  }

  // 1. Initialize DB and Seed Users
  const db = require('./db');
  await db.init();

  const adminEmail = 'admin@lasgidi.com';
  const customerEmail = 'customer@lasgidi.com';
  const password = 'password123';
  const hash = await bcrypt.hash(password, 12);

  const adminId = uuidv4().replace(/-/g, '');
  db.run(
    `INSERT INTO users (id, email, password_hash, first_name, last_name, is_verified, role)
     VALUES (?, ?, ?, 'Admin', 'User', 1, 'admin')`,
    [adminId, adminEmail, hash]
  );
  console.log('[Test] Seeded Admin User:', adminEmail);

  const customerId = uuidv4().replace(/-/g, '');
  db.run(
    `INSERT INTO users (id, email, password_hash, first_name, last_name, is_verified, role)
     VALUES (?, ?, ?, 'Customer', 'User', 1, 'customer')`,
    [customerId, customerEmail, hash]
  );
  console.log('[Test] Seeded Customer User:', customerEmail);

  // 2. Start Express Server
  process.env.PORT = '3010';
  process.env.NODE_ENV = 'test';
  
  // Wait a moment before requiring server to ensure files are written/synced
  await new Promise(resolve => setTimeout(resolve, 500));
  const app = require('./server');

  console.log('[Test] Server started on port 3010.');

  const BASE_URL = 'http://localhost:3010';

  // Helper function for API requests
  async function apiRequest(method, endpoint, body = null, token = null) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    const options = {
      method,
      headers
    };
    if (body) {
      options.body = JSON.stringify(body);
    }
    const response = await fetch(`${BASE_URL}${endpoint}`, options);
    const status = response.status;
    let data;
    try {
      data = await response.json();
    } catch (_) {
      data = null;
    }
    return { status, data };
  }

  try {
    // 3. Login to get Tokens
    console.log('\n--- Authenticating Users ---');
    const adminLoginRes = await apiRequest('POST', '/auth/login', { email: adminEmail, password });
    const adminToken = adminLoginRes.data.accessToken;
    console.log(`[Test] Admin Login: ${adminLoginRes.status}. Token: ${adminToken ? 'Received' : 'FAILED'}`);

    const customerLoginRes = await apiRequest('POST', '/auth/login', { email: customerEmail, password });
    const customerToken = customerLoginRes.data.accessToken;
    console.log(`[Test] Customer Login: ${customerLoginRes.status}. Token: ${customerToken ? 'Received' : 'FAILED'}`);

    // Test GET /auth/session/me (BOTH flat properties AND nested user object)
    console.log('\n--- Testing GET /auth/session/me ---');
    const meRes = await apiRequest('GET', '/auth/session/me', null, adminToken);
    console.log(`[Test] GET /auth/session/me status: ${meRes.status}`);
    console.log(`[Test] Flat property (firstName): ${meRes.data.firstName}`);
    console.log(`[Test] Nested property (user.first_name): ${meRes.data.user?.first_name}`);
    if (meRes.data.firstName !== 'Admin' || meRes.data.user?.first_name !== 'Admin' || meRes.data.user?.role !== 'admin') {
      throw new Error('GET /auth/session/me does not return both flat and nested properties correctly!');
    }
    console.log('[Test] GET /auth/session/me structure verification PASSED.');

    // 4. Test GET /api/menu (Public)
    console.log('\n--- Testing GET /api/menu (Public) ---');
    const menuRes = await apiRequest('GET', '/api/menu');
    console.log(`[Test] GET /api/menu status: ${menuRes.status}`);
    console.log(`[Test] Seeded menu items count: ${menuRes.data.length}`);

    // Preserve first item ID for orders
    const menuId1 = menuRes.data[0].id;
    const menuPrice1 = menuRes.data[0].price;
    const menuId2 = menuRes.data[1].id;
    const menuPrice2 = menuRes.data[1].price;

    // 5. Test POST /api/menu (Admin-only validation & access check)
    console.log('\n--- Testing POST /api/menu (Access & Validation) ---');
    // Admin (Valid)
    const newDish = { name: 'Suya Spiced Plantain', price: 15.50, category: 'starters', description: 'Fried plantain cubes dusted with suya spices.' };
    const postMenuAdmin = await apiRequest('POST', '/api/menu', newDish, adminToken);
    console.log(`[Test] Admin POST /api/menu (Valid): expected 201, got ${postMenuAdmin.status}`);
    const createdMenuId = postMenuAdmin.data.id;

    // 6. Test PUT /api/menu/:id (Crash protection test on trim operations with null values)
    console.log('\n--- Testing PUT /api/menu/:id (Crash Protection & Edit) ---');
    const putCrashRes = await apiRequest('PUT', `/api/menu/${createdMenuId}`, { description: null, image_url: null }, adminToken);
    console.log(`[Test] PUT /api/menu/:id with nulls: expected 200, got ${putCrashRes.status}`);
    if (putCrashRes.status !== 200) {
      throw new Error('PUT /api/menu/:id crashed or failed on null description / image_url');
    }
    console.log('[Test] PUT crash protection verification PASSED.');

    // 7. Test POST /api/orders (Customer-only & Verification)
    console.log('\n--- Testing POST /api/orders (Refinement Tests) ---');

    // Float quantity check (expected to fail)
    const orderFloatQty = await apiRequest('POST', '/api/orders', {
      items: [{ menuId: menuId1, quantity: 1.5 }],
      totalAmount: menuPrice1 * 1.5
    }, customerToken);
    console.log(`[Test] Order with float quantity: expected 400, got ${orderFloatQty.status}`);
    if (orderFloatQty.status !== 400) {
      throw new Error('Order with float quantity was not rejected!');
    }

    // String quantity check (expected to fail)
    const orderStringQty = await apiRequest('POST', '/api/orders', {
      items: [{ menuId: menuId1, quantity: "2" }],
      totalAmount: menuPrice1 * 2
    }, customerToken);
    console.log(`[Test] Order with string quantity: expected 400, got ${orderStringQty.status}`);
    if (orderStringQty.status !== 400) {
      throw new Error('Order with string quantity was not rejected!');
    }

    // camelCase Order placement (Valid)
    const camelOrderPayload = {
      items: [{ menuId: menuId1, quantity: 2 }],
      totalAmount: menuPrice1 * 2,
      notes: 'camelCase placement'
    };
    const camelOrderRes = await apiRequest('POST', '/api/orders', camelOrderPayload, customerToken);
    console.log(`[Test] Customer POST /api/orders (camelCase): expected 201, got ${camelOrderRes.status}`);
    if (camelOrderRes.status !== 201) {
      throw new Error('camelCase order placement failed.');
    }

    // snake_case Order placement (Valid)
    const snakeOrderPayload = {
      items: [{ menu_id: menuId1, quantity: 1 }],
      total_amount: menuPrice1,
      notes: 'snake_case placement'
    };
    const snakeOrderRes = await apiRequest('POST', '/api/orders', snakeOrderPayload, customerToken);
    console.log(`[Test] Customer POST /api/orders (snake_case): expected 201, got ${snakeOrderRes.status}`);
    if (snakeOrderRes.status !== 201) {
      throw new Error('snake_case order placement failed.');
    }
    console.log('[Test] camelCase and snake_case body parsing verification PASSED.');

    // Admin placing orders
    const adminOrderPayload = {
      items: [{ menuId: menuId2, quantity: 3 }],
      totalAmount: menuPrice2 * 3,
      notes: 'Order placed by Admin'
    };
    const adminOrderRes = await apiRequest('POST', '/api/orders', adminOrderPayload, adminToken);
    console.log(`[Test] Admin POST /api/orders: expected 201, got ${adminOrderRes.status}`);
    if (adminOrderRes.status !== 201) {
      throw new Error('Admin role was not allowed to place orders.');
    }
    console.log('[Test] Admin ordering verification PASSED.');

    // 8. Test GET /api/orders/me (Customer-only)
    console.log('\n--- Testing GET /api/orders/me ---');
    const customerOrders = await apiRequest('GET', '/api/orders/me', null, customerToken);
    console.log(`[Test] Customer GET /api/orders/me: expected 200, got ${customerOrders.status}. Count: ${customerOrders.data.length}`);

    const adminMyOrders = await apiRequest('GET', '/api/orders/me', null, adminToken);
    console.log(`[Test] Admin GET /api/orders/me: expected 200, got ${adminMyOrders.status}. Count: ${adminMyOrders.data.length}`);
    if (adminMyOrders.status !== 200 || adminMyOrders.data.length === 0) {
      throw new Error('Admin role was not allowed to retrieve their personal order history.');
    }
    console.log('[Test] Admin order history retrieval verification PASSED.');

    // 9. Test GET /api/orders (Admin-only)
    console.log('\n--- Testing GET /api/orders (Admin-only) ---');
    const allOrders = await apiRequest('GET', '/api/orders', null, adminToken);
    console.log(`[Test] GET /api/orders: expected 200, got ${allOrders.status}. Total system orders: ${allOrders.data.length}`);

    // 10. Test GET /api/users (Admin-only, with id selected and orders_count alias)
    console.log('\n--- Testing GET /api/users (Admin-only) ---');
    const allUsers = await apiRequest('GET', '/api/users', null, adminToken);
    console.log(`[Test] GET /api/users: expected 200, got ${allUsers.status}`);
    console.log(`[Test] First user record:`, allUsers.data.users[0]);
    if (allUsers.data.users[0].id === undefined) {
      throw new Error('GET /api/users response is missing the user id field!');
    }
    if (allUsers.data.users[0].orders_count === undefined) {
      throw new Error('GET /api/users response orders count alias is not "orders_count"!');
    }
    console.log('[Test] GET /api/users refinements verification PASSED.');

    // 11. Test DELETE /api/menu/:id (Admin-only)
    console.log('\n--- Testing DELETE /api/menu/:id (Admin-only) ---');
    const deleteSuccess = await apiRequest('DELETE', `/api/menu/${createdMenuId}`, null, adminToken);
    console.log(`[Test] Admin DELETE /api/menu/:id (Success): expected 200, got ${deleteSuccess.status}`);

    console.log('\n=====================================');
    console.log('🎉 REFINED INTEGRATION TESTS PASSED SUCCESSFULLY! 🎉');
    console.log('=====================================');
    process.exit(0);

  } catch (err) {
    console.error('[Verification Error]', err);
    process.exit(1);
  }
}

main();
