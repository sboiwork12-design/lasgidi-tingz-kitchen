'use strict';

const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const dbPath = path.join(__dirname, 'data/lasgidi.db');

async function main() {
  console.log('=== Starting Adversarial Test Suite ===');

  // Clean DB file if it exists to ensure a clean test run
  if (fs.existsSync(dbPath)) {
    fs.unlinkSync(dbPath);
    console.log('[Test] Deleted existing database file for a clean run.');
  }

  // 1. Initialize DB and Seed Users
  const db = require('./db');
  await db.init();

  const adminEmail = 'admin_adv@lasgidi.com';
  const customerEmail = 'customer_adv@lasgidi.com';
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
  const app = require('./server');

  console.log('[Test] Server started on port 3020.');

  const BASE_URL = 'http://localhost:3020';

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
    // 3. Login
    console.log('\n--- Logging In ---');
    const adminLoginRes = await apiRequest('POST', '/auth/login', { email: adminEmail, password });
    const adminToken = adminLoginRes.data.accessToken;
    const customerLoginRes = await apiRequest('POST', '/auth/login', { email: customerEmail, password });
    const customerToken = customerLoginRes.data.accessToken;

    if (!adminToken || !customerToken) {
      throw new Error('Authentication failed in setup.');
    }

    // Get menu items to have valid IDs
    const menuRes = await apiRequest('GET', '/api/menu');
    const menuId1 = menuRes.data[0].id;
    const menuPrice1 = menuRes.data[0].price;
    const menuId2 = menuRes.data[1].id;
    const menuPrice2 = menuRes.data[1].price;

    console.log(`[Test] Using Menu Item 1: ${menuId1} (Price: ${menuPrice1})`);
    console.log(`[Test] Using Menu Item 2: ${menuId2} (Price: ${menuPrice2})`);

    // --- TEST 1: Float Quantities ---
    console.log('\n--- TEST 1: Order with Float Quantity ---');
    const orderFloatRes = await apiRequest('POST', '/api/orders', {
      items: [{ menuId: menuId1, quantity: 1.5 }],
      totalAmount: menuPrice1 * 1.5
    }, customerToken);
    console.log(`[Test] Status: ${orderFloatRes.status}, Response:`, orderFloatRes.data);
    if (orderFloatRes.status !== 400) {
      throw new Error('FAIL: Order with float quantity was not rejected with 400.');
    }
    console.log('PASS: Float quantity rejected.');

    // --- TEST 2: String Quantities ---
    console.log('\n--- TEST 2: Order with String Quantity ---');
    const orderStringRes = await apiRequest('POST', '/api/orders', {
      items: [{ menuId: menuId1, quantity: "2" }],
      totalAmount: menuPrice1 * 2
    }, customerToken);
    console.log(`[Test] Status: ${orderStringRes.status}, Response:`, orderStringRes.data);
    if (orderStringRes.status !== 400) {
      throw new Error('FAIL: Order with string quantity was not rejected with 400.');
    }
    console.log('PASS: String quantity rejected.');

    // --- TEST 3: Put Menu Missing Keys / Null description / image_url ---
    console.log('\n--- TEST 3: PUT Menu Missing Keys & Null Fields (Crash Protection) ---');
    const newDish = { name: 'Adversarial Fried Yam', price: 12.00, category: 'starters', description: 'Yam fries.' };
    const postMenu = await apiRequest('POST', '/api/menu', newDish, adminToken);
    const createdMenuId = postMenu.data.id;

    // Test sending only null description and image_url
    const putNullsRes = await apiRequest('PUT', `/api/menu/${createdMenuId}`, { description: null, image_url: null }, adminToken);
    console.log(`[Test] PUT nulls status: ${putNullsRes.status}, description in response: ${putNullsRes.data.description}, image_url: ${putNullsRes.data.image_url}`);
    if (putNullsRes.status !== 200) {
      throw new Error('FAIL: PUT with null description/image_url failed.');
    }

    // Test sending empty payload (all keys missing)
    const putEmptyRes = await apiRequest('PUT', `/api/menu/${createdMenuId}`, {}, adminToken);
    console.log(`[Test] PUT empty payload status: ${putEmptyRes.status}`);
    if (putEmptyRes.status !== 200) {
      throw new Error('FAIL: PUT with empty payload failed.');
    }

    console.log('PASS: Missing keys and null inputs handled safely.');

    // --- TEST 4: Transaction & Partial Write Protection ---
    console.log('\n--- TEST 4: Transaction Integrity (Valid item + Invalid item) ---');
    // We count initial orders count
    const initialOrders = db.all('SELECT * FROM orders');
    const initialOrderItems = db.all('SELECT * FROM order_items');
    console.log(`[Test] Initial orders count: ${initialOrders.length}, order_items count: ${initialOrderItems.length}`);

    // Post an order with one valid item and one invalid item in the middle
    const mixedOrderPayload = {
      items: [
        { menuId: menuId1, quantity: 2 },
        { menuId: 'non_existent_menu_id_123', quantity: 1 }
      ],
      totalAmount: menuPrice1 * 2 + 10.00
    };
    const mixedOrderRes = await apiRequest('POST', '/api/orders', mixedOrderPayload, customerToken);
    console.log(`[Test] Mixed order status: ${mixedOrderRes.status}, Response:`, mixedOrderRes.data);
    if (mixedOrderRes.status !== 400) {
      throw new Error('FAIL: Order with invalid menu item was not rejected with 400.');
    }

    // Check if any order was inserted
    const finalOrders = db.all('SELECT * FROM orders');
    const finalOrderItems = db.all('SELECT * FROM order_items');
    console.log(`[Test] Final orders count: ${finalOrders.length}, order_items count: ${finalOrderItems.length}`);
    if (finalOrders.length !== initialOrders.length || finalOrderItems.length !== initialOrderItems.length) {
      throw new Error('FAIL: Partial order or order items were written to the database!');
    }
    console.log('PASS: No partial order written (transactional integrity verified).');

    // --- TEST 5: Admin Ordering & Querying ---
    console.log('\n--- TEST 5: Admin Ordering & Queries ---');
    const adminOrderPayload = {
      items: [{ menuId: menuId1, quantity: 3 }],
      totalAmount: menuPrice1 * 3,
      notes: 'Admin placed this order'
    };
    const adminOrderRes = await apiRequest('POST', '/api/orders', adminOrderPayload, adminToken);
    console.log(`[Test] Admin place order status: ${adminOrderRes.status}`);
    if (adminOrderRes.status !== 201) {
      throw new Error('FAIL: Admin could not place order.');
    }

    const adminOrdersMeRes = await apiRequest('GET', '/api/orders/me', null, adminToken);
    console.log(`[Test] Admin orders/me status: ${adminOrdersMeRes.status}, count: ${adminOrdersMeRes.data.length}`);
    if (adminOrdersMeRes.status !== 200 || adminOrdersMeRes.data.length === 0) {
      throw new Error('FAIL: Admin orders/me query failed or returned empty list.');
    }

    const adminOrdersAllRes = await apiRequest('GET', '/api/orders', null, adminToken);
    console.log(`[Test] Admin GET /api/orders status: ${adminOrdersAllRes.status}, count: ${adminOrdersAllRes.data.length}`);
    if (adminOrdersAllRes.status !== 200 || adminOrdersAllRes.data.length === 0) {
      throw new Error('FAIL: Admin GET /api/orders query failed or returned empty list.');
    }
    console.log('PASS: Admin ordering and query checks successful.');

    console.log('\n=============================================');
    console.log('🎉 ALL ADVERSARIAL TESTS PASSED SUCCESSFULLY! 🎉');
    console.log('=============================================');
    process.exit(0);

  } catch (err) {
    console.error('[Verification Error]', err);
    process.exit(1);
  }
}

main();
