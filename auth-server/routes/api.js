'use strict';

const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Middleware: Customer or Admin role check
const requireCustomerOrAdmin = (req, res, next) => {
  if (req.user.role !== 'customer' && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden' });
  }
  next();
};

// Helper to safely trim nullable parameters
const safeTrim = (val) => (val === null || val === undefined) ? '' : String(val).trim();

// ─── GET /api/users (Admin-only) ─────────────────────────────────────────────
router.get('/users', requireAuth, requireAdmin, (req, res) => {
  try {
    const users = db.all(`
      SELECT id, email, created_at, role,
             (SELECT COUNT(*) FROM orders WHERE orders.user_id = users.id) AS orders_count
      FROM users
    `);

    const total = db.get("SELECT COUNT(*) AS count FROM users")?.count || 0;
    const newUsers = db.get("SELECT COUNT(*) AS count FROM users WHERE created_at >= datetime('now', '-7 days')")?.count || 0;
    const oldUsers = total - newUsers;

    return res.json({
      users,
      stats: {
        total,
        new: newUsers,
        old: oldUsers
      }
    });
  } catch (err) {
    console.error('[GET /api/users]', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// ─── GET /api/menu (Public/Guest) ───────────────────────────────────────────
router.get('/menu', (req, res) => {
  try {
    const menuItems = db.all('SELECT * FROM menus');
    return res.json(menuItems);
  } catch (err) {
    console.error('[GET /api/menu]', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// ─── POST /api/menu (Admin-only) ─────────────────────────────────────────────
router.post('/menu', requireAuth, requireAdmin, (req, res) => {
  try {
    const { name, description, price, category, image_url, is_available = 1 } = req.body;

    if (!name || typeof name !== 'string' || name.trim() === '') {
      return res.status(400).json({ error: 'Name is required and must be a non-empty string.' });
    }
    if (price === undefined || typeof price !== 'number' || price <= 0) {
      return res.status(400).json({ error: 'Price must be a positive number.' });
    }
    if (!category || typeof category !== 'string' || category.trim() === '') {
      return res.status(400).json({ error: 'Category is required and must be a non-empty string.' });
    }

    const trimmedName = name.trim();
    const trimmedDesc = safeTrim(description);
    const trimmedCategory = category.trim();
    const trimmedImageUrl = safeTrim(image_url);

    const id = uuidv4().replace(/-/g, '');
    db.run(
      `INSERT INTO menus (id, name, description, price, category, image_url, is_available)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, trimmedName, trimmedDesc, price, trimmedCategory, trimmedImageUrl, is_available ? 1 : 0]
    );

    const newItem = db.get('SELECT * FROM menus WHERE id = ?', [id]);
    return res.status(201).json(newItem);
  } catch (err) {
    console.error('[POST /api/menu]', err);
    return res.status(500).json({ error: 'Failed to create menu item.' });
  }
});

// ─── PUT /api/menu/:id (Admin-only) ──────────────────────────────────────────
router.put('/menu/:id', requireAuth, requireAdmin, (req, res) => {
  try {
    const existing = db.get('SELECT * FROM menus WHERE id = ?', [req.params.id]);
    if (!existing) {
      return res.status(404).json({ error: 'Menu item not found.' });
    }

    const name = req.body.name !== undefined ? req.body.name : existing.name;
    const description = req.body.description !== undefined ? req.body.description : existing.description;
    const price = req.body.price !== undefined ? req.body.price : existing.price;
    const category = req.body.category !== undefined ? req.body.category : existing.category;
    const image_url = req.body.image_url !== undefined ? req.body.image_url : existing.image_url;
    const is_available = req.body.is_available !== undefined ? req.body.is_available : existing.is_available;

    if (!name || typeof name !== 'string' || name.trim() === '') {
      return res.status(400).json({ error: 'Name cannot be empty.' });
    }
    if (price === undefined || typeof price !== 'number' || price <= 0) {
      return res.status(400).json({ error: 'Price must be a positive number.' });
    }
    if (!category || typeof category !== 'string' || category.trim() === '') {
      return res.status(400).json({ error: 'Category cannot be empty.' });
    }

    const trimmedName = name.trim();
    const trimmedDesc = safeTrim(description);
    const trimmedCategory = category.trim();
    const trimmedImageUrl = safeTrim(image_url);

    db.run(
      `UPDATE menus
       SET name = ?, description = ?, price = ?, category = ?, image_url = ?, is_available = ?, updated_at = datetime('now')
       WHERE id = ?`,
      [trimmedName, trimmedDesc, price, trimmedCategory, trimmedImageUrl, is_available ? 1 : 0, req.params.id]
    );

    const updatedItem = db.get('SELECT * FROM menus WHERE id = ?', [req.params.id]);
    return res.json(updatedItem);
  } catch (err) {
    console.error('[PUT /api/menu/:id]', err);
    return res.status(500).json({ error: 'Failed to update menu item.' });
  }
});

// ─── DELETE /api/menu/:id (Admin-only) ───────────────────────────────────────
router.delete('/menu/:id', requireAuth, requireAdmin, (req, res) => {
  try {
    const existing = db.get('SELECT * FROM menus WHERE id = ?', [req.params.id]);
    if (!existing) {
      return res.status(404).json({ error: 'Menu item not found.' });
    }

    db.run('DELETE FROM menus WHERE id = ?', [req.params.id]);
    return res.json({ message: 'Menu item deleted successfully.' });
  } catch (err) {
    console.error('[DELETE /api/menu/:id]', err);
    if (err.message && err.message.includes('FOREIGN KEY constraint failed')) {
      return res.status(400).json({ error: 'Cannot delete menu item because it is referenced by orders.' });
    }
    return res.status(500).json({ error: 'Failed to delete menu item.' });
  }
});

// ─── GET /api/orders (Admin-only) ────────────────────────────────────────────
router.get('/orders', requireAuth, requireAdmin, (req, res) => {
  try {
    const orders = db.all(`
      SELECT o.*, u.email as user_email
      FROM orders o
      JOIN users u ON o.user_id = u.id
      ORDER BY o.created_at DESC
    `);

    for (const order of orders) {
      const items = db.all(`
        SELECT oi.*, m.name as menu_name
        FROM order_items oi
        JOIN menus m ON oi.menu_id = m.id
        WHERE oi.order_id = ?
      `, [order.id]);
      order.items = items;
      order.user = { email: order.user_email };
    }

    return res.json(orders);
  } catch (err) {
    console.error('[GET /api/orders]', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// ─── GET /api/orders/me (Customer or Admin) ──────────────────────────────────
router.get('/orders/me', requireAuth, requireCustomerOrAdmin, (req, res) => {
  try {
    const orders = db.all(`
      SELECT *
      FROM orders
      WHERE user_id = ?
      ORDER BY created_at DESC
    `, [req.user.id]);

    for (const order of orders) {
      const items = db.all(`
        SELECT oi.*, m.name as menu_name
        FROM order_items oi
        JOIN menus m ON oi.menu_id = m.id
        WHERE oi.order_id = ?
      `, [order.id]);
      order.items = items;
    }

    return res.json(orders);
  } catch (err) {
    console.error('[GET /api/orders/me]', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// ─── POST /api/orders (Customer or Admin) ────────────────────────────────────
router.post('/orders', requireAuth, requireCustomerOrAdmin, (req, res) => {
  try {
    const items = req.body.items;
    const totalAmount = req.body.totalAmount !== undefined ? req.body.totalAmount : req.body.total_amount;
    const notes = req.body.notes !== undefined ? req.body.notes : '';

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Items array is required and cannot be empty.' });
    }
    if (totalAmount === undefined || typeof totalAmount !== 'number') {
      return res.status(400).json({ error: 'Total amount is required and must be a number.' });
    }

    let calculatedTotal = 0;
    const verifiedItems = [];

    for (const item of items) {
      const menuId = item.menuId !== undefined ? item.menuId : item.menu_id;
      const quantity = item.quantity;

      if (!menuId || quantity === undefined || !Number.isInteger(quantity) || quantity <= 0) {
        return res.status(400).json({ error: 'Invalid item format or quantity. Quantity must be a positive integer.' });
      }

      const menuItem = db.get('SELECT * FROM menus WHERE id = ?', [menuId]);
      if (!menuItem) {
        return res.status(400).json({ error: `Menu item with ID ${menuId} not found.` });
      }

      if (!menuItem.is_available) {
        return res.status(400).json({ error: `Menu item "${menuItem.name}" is not available.` });
      }

      calculatedTotal += menuItem.price * quantity;
      verifiedItems.push({
        menuItem,
        quantity,
        priceAtSale: menuItem.price
      });
    }

    // Check price mismatch with tolerance for float rounding
    if (Math.abs(calculatedTotal - totalAmount) > 0.01) {
      return res.status(400).json({ error: `Total amount mismatch. Expected: ${calculatedTotal}, Received: ${totalAmount}` });
    }

    const orderId = uuidv4().replace(/-/g, '');

    // Execute sequential operations in an SQLite database transaction
    try {
      db.exec('BEGIN TRANSACTION;');

      db.run(
        `INSERT INTO orders (id, user_id, status, total_amount, notes)
         VALUES (?, ?, 'pending', ?, ?)`,
        [orderId, req.user.id, calculatedTotal, typeof notes === 'string' ? notes.trim() : '']
      );

      for (const verified of verifiedItems) {
        const itemId = uuidv4().replace(/-/g, '');
        db.run(
          `INSERT INTO order_items (id, order_id, menu_id, quantity, price_at_sale)
           VALUES (?, ?, ?, ?, ?)`,
          [itemId, orderId, verified.menuItem.id, verified.quantity, verified.priceAtSale]
        );
      }

      db.exec('COMMIT;');
      if (typeof db.persist === 'function') {
        db.persist();
      }
    } catch (txErr) {
      try {
        db.exec('ROLLBACK;');
        if (typeof db.persist === 'function') {
          db.persist();
        }
      } catch (rollbackErr) {
        console.error('Transaction rollback failed:', rollbackErr);
      }
      throw txErr;
    }

    const createdOrder = db.get('SELECT * FROM orders WHERE id = ?', [orderId]);
    createdOrder.items = db.all(`
      SELECT oi.*, m.name as menu_name
      FROM order_items oi
      JOIN menus m ON oi.menu_id = m.id
      WHERE oi.order_id = ?
    `, [orderId]);

    return res.status(201).json(createdOrder);
  } catch (err) {
    console.error('[POST /api/orders]', err);
    return res.status(500).json({ error: 'Failed to place order.' });
  }
});

module.exports = router;
