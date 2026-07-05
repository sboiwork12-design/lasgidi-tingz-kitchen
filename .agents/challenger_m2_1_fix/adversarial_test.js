'use strict';

const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const serverDir = path.join(__dirname, '../../auth-server');
const dbPath = path.join(serverDir, 'data/lasgidi.db');

async function runTests() {
  console.log('=== Starting Adversarial Test Suite ===');

  // Clean DB file to ensure clean start
  if (fs.existsSync(dbPath)) {
    fs.unlinkSync(dbPath);
    console.log('[Test] Deleted existing database for clean start.');
  }

  // 1. Initialize DB and Seed Users
  const db = require(path.join(serverDir, 'db'));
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
  process.env.PORT = '3020';
  process.env.NODE_ENV = 'test';
  
  await new Promise(resolve => setTimeout(resolve, 500));
  const app = require(path.join(serverDir, 'server'));

  console.log('[Test] Server started on port 3020.');
  const BASE_URL = 'http://localhost:3020';

  // Helper for requests
  async function apiRequest(method, endpoint, body = null, token = null) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    const options = { method, headers };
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
    console.log('\n--- Authenticating ---');
    const adminLoginRes = await apiRequest('POST', '/auth/login', { email: adminEmail, password });
    const adminToken = adminLoginRes.data.accessToken;
    console.log(`[Test] Admin Login: ${adminLoginRes.status}. Token: ${adminToken ? 'Received' : 'FAILED'}`);

    const customerLoginRes = await apiRequest('POST', '/auth/login', { email: customerEmail, password });
    const customerToken = customerLoginRes.data.accessToken;
    console.log(`[Test] Customer Login: ${customerLoginRes.status}. Token: ${customerToken ? 'Received' : 'FAILED'}`);

    if (!adminToken || !customerToken) {
      throw new Error('Authentication failed');
    }

    // Retrieve menu items
    const menuRes = await apiRequest('GET', '/api/menu');
    const menuId1 = menuRes.data[0].id;
    const menuPrice1 = menuRes.data[0].price;
    console.log(`[Test] Menu item 1 ID: ${menuId1}, Price: ${menuPrice1}`);

    // --- Task 2: Test Inputs (float, string, missing keys) ---
    console.log('\n--- Task 2: Testing Bad Inputs ---');

    // Float Quantity
    const floatRes = await apiRequest('POST', '/api/orders', {
      items: [{ menuId: menuId1, quantity: 1.5 }],
      totalAmount: menuPrice1 * 1.5
    }, customerToken);
    console.log(`[Test] Float Quantity order: Status ${floatRes.status}, Error:`, floatRes.data?.error);
    if (floatRes.status !== 400) {
      throw new Error(`Expected float quantity to fail with 400, got ${floatRes.status}`);
    }

    // String Quantity
    const stringRes = await apiRequest('POST', '/api/orders', {
      items: [{ menuId: menuId1, quantity: "3" }],
      totalAmount: menuPrice1 * 3
    }, customerToken);
    console.log(`[Test] String Quantity order: Status ${stringRes.status}, Error:`, stringRes.data?.error);
    if (stringRes.status !== 400) {
      throw new Error(`Expected string quantity to fail with 400, got ${stringRes.status}`);
    }

    // Missing keys in payload: POST /api/menu (missing description, image_url)
    const postMenuMissingRes = await apiRequest('POST', '/api/menu', {
      name: 'Adversarial Salad',
      price: 18.50,
      category: 'starters'
    }, adminToken);
    console.log(`[Test] POST /api/menu with missing keys status: ${postMenuMissingRes.status}`);
    if (postMenuMissingRes.status !== 201) {
      throw new Error(`Expected POST with missing keys to succeed with 201, got ${postMenuMissingRes.status}`);
    }
    const createdItemId = postMenuMissingRes.data.id;
    console.log(`[Test] Created item: description="${postMenuMissingRes.data.description}", image_url="${postMenuMissingRes.data.image_url}"`);

    // Missing keys in payload: PUT /api/menu/:id (missing description, image_url updates)
    const putMenuMissingRes = await apiRequest('PUT', `/api/menu/${createdItemId}`, {
      name: 'Adversarial Salad v2'
    }, adminToken);
    console.log(`[Test] PUT /api/menu/:id with missing keys status: ${putMenuMissingRes.status}`);
    if (putMenuMissingRes.status !== 200) {
      throw new Error(`Expected PUT with missing keys to succeed with 200, got ${putMenuMissingRes.status}`);
    }

    // Explicit null description and image_url in PUT /api/menu/:id
    const putMenuNullRes = await apiRequest('PUT', `/api/menu/${createdItemId}`, {
      description: null,
      image_url: null
    }, adminToken);
    console.log(`[Test] PUT /api/menu/:id with explicit nulls status: ${putMenuNullRes.status}`);
    if (putMenuNullRes.status !== 200) {
      throw new Error(`Expected PUT with null keys to succeed with 200, got ${putMenuNullRes.status}`);
    }

    // --- Task 3: Transaction Atomicity ---
    console.log('\n--- Task 3: Testing Transaction Atomicity ---');

    // Retrieve initial counts
    const getInitialOrdersCount = () => db.get('SELECT COUNT(*) as count FROM orders').count;
    const getInitialOrderItemsCount = () => db.get('SELECT COUNT(*) as count FROM order_items').count;
    const initialOrdersCount = getInitialOrdersCount();
    const initialOrderItemsCount = getInitialOrderItemsCount();

    console.log(`[Test] Initial counts: orders=${initialOrdersCount}, order_items=${initialOrderItemsCount}`);

    // Send payload where first item is valid, second item is invalid (non-existent menu_id)
    const mixedPayload = {
      items: [
        { menuId: menuId1, quantity: 1 },
        { menuId: 'non-existent-menu-id', quantity: 2 }
      ],
      totalAmount: menuPrice1 + 999.00
    };

    const mixedRes = await apiRequest('POST', '/api/orders', mixedPayload, customerToken);
    console.log(`[Test] Mixed items order status: ${mixedRes.status}, Error:`, mixedRes.data?.error);
    if (mixedRes.status !== 400) {
      throw new Error(`Expected mixed items order to fail with 400, got ${mixedRes.status}`);
    }

    // Verify database counts to ensure transaction rolled back / wasn't partially written
    const postOrdersCount = getInitialOrdersCount();
    const postOrderItemsCount = getInitialOrderItemsCount();
    console.log(`[Test] Post-test counts: orders=${postOrdersCount}, order_items=${postOrderItemsCount}`);

    if (postOrdersCount !== initialOrdersCount || postOrderItemsCount !== initialOrderItemsCount) {
      throw new Error('Transaction failed atomicity check! Partial orders/items were written.');
    }
    console.log('[Test] Transaction atomicity check PASSED.');

    // --- Task 4: Admin Ordering & Queries ---
    console.log('\n--- Task 4: Testing Admin Ordering & Queries ---');

    // Place order as admin
    const adminOrderPayload = {
      items: [{ menuId: menuId1, quantity: 2 }],
      totalAmount: menuPrice1 * 2,
      notes: 'Test Admin Order'
    };
    const adminOrderRes = await apiRequest('POST', '/api/orders', adminOrderPayload, adminToken);
    console.log(`[Test] Admin place order status: ${adminOrderRes.status}`);
    if (adminOrderRes.status !== 201) {
      throw new Error(`Expected admin order to succeed with 201, got ${adminOrderRes.status}`);
    }

    // Query admin personal orders
    const adminMyOrdersRes = await apiRequest('GET', '/api/orders/me', null, adminToken);
    console.log(`[Test] Admin personal orders count: ${adminMyOrdersRes.data?.length}`);
    if (adminMyOrdersRes.status !== 200 || !adminMyOrdersRes.data || adminMyOrdersRes.data.length === 0) {
      throw new Error(`Expected admin to retrieve their orders, got status ${adminMyOrdersRes.status}`);
    }

    // Query all orders as admin
    const adminAllOrdersRes = await apiRequest('GET', '/api/orders', null, adminToken);
    console.log(`[Test] Admin GET /api/orders status: ${adminAllOrdersRes.status}. Total system orders: ${adminAllOrdersRes.data?.length}`);
    if (adminAllOrdersRes.status !== 200 || !adminAllOrdersRes.data || adminAllOrdersRes.data.length === 0) {
      throw new Error(`Expected admin to retrieve all orders, got status ${adminAllOrdersRes.status}`);
    }

    // Query customer personal orders (should only see their own)
    const customerMyOrdersRes = await apiRequest('GET', '/api/orders/me', null, customerToken);
    console.log(`[Test] Customer personal orders count: ${customerMyOrdersRes.data?.length}`);
    // Admin has placed one order, customer has placed 0 (the bad ones failed)
    const adminOrdersCount = adminMyOrdersRes.data.length;
    const customerOrdersCount = customerMyOrdersRes.data?.length || 0;
    if (customerOrdersCount !== 0) {
      throw new Error(`Expected customer order count to be 0, got ${customerOrdersCount}`);
    }

    console.log('[Test] Admin ordering and queries check PASSED.');

    console.log('\n=============================================');
    console.log('🎉 ALL ADVERSARIAL STRESS TESTS PASSED! 🎉');
    console.log('=============================================');
    process.exit(0);

  } catch (err) {
    console.error('\n❌ TEST SUITE FAILED:', err);
    process.exit(1);
  }
}

runTests();
