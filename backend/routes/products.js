const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { authenticateToken } = require('./auth');

// GET products - list and filter
router.get('/', authenticateToken, (req, res) => {
  const { search, category, lowStock } = req.query;
  try {
    let query = 'SELECT * FROM products WHERE 1=1';
    const params = [];

    if (search) {
      query += ' AND (name LIKE ? OR sku LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }

    if (lowStock === 'true') {
      query += ' AND current_stock_quantity <= low_stock_threshold';
    }

    query += ' ORDER BY name ASC';
    const products = db.prepare(query).all(params);

    // Fetch dynamic auto-complete lists
    const categories = db.prepare('SELECT DISTINCT category FROM products ORDER BY category ASC').all().map(c => c.category);
    const units = db.prepare('SELECT DISTINCT unit FROM products ORDER BY unit ASC').all().map(u => u.unit);

    return res.json({ products, categories, units });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// POST create product
router.post('/', authenticateToken, (req, res) => {
  const { name, sku, category, unit, cost_price, selling_price, initial_stock, low_stock_threshold } = req.body;

  if (!name || !sku || !category || !unit || cost_price === undefined || selling_price === undefined) {
    return res.status(400).json({ message: 'Name, SKU, category, unit, cost price, and selling price are required' });
  }

  try {
    const existing = db.prepare('SELECT id FROM products WHERE sku = ?').get(sku);
    if (existing) {
      return res.status(400).json({ message: `A product with SKU "${sku}" already exists.` });
    }

    let productId;
    
    // Wrap product creation and initial stock-in in a transaction
    db.transaction(() => {
      const now = new Date().toISOString().split('T')[0];
      const cost = parseFloat(cost_price);
      const selling = parseFloat(selling_price);
      const lowThreshold = parseFloat(low_stock_threshold || 0);
      const qty = parseFloat(initial_stock || 0);

      const info = db.prepare(`
        INSERT INTO products (name, sku, category, unit, cost_price, selling_price, current_stock_quantity, low_stock_threshold, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
      `).run(name, sku, category, unit, cost, selling, qty, lowThreshold);

      productId = info.lastInsertRowid;

      if (qty > 0) {
        db.prepare(`
          INSERT INTO stock_movements (product_id, type, quantity, reason, date, note)
          VALUES (?, 'IN', ?, 'purchase', ?, 'Initial stock upon creation')
        `).run(productId, qty, now);
      }
    })();

    const newProduct = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
    return res.status(201).json(newProduct);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// PUT update product
router.put('/:id', authenticateToken, (req, res) => {
  const { name, sku, category, unit, cost_price, selling_price, low_stock_threshold } = req.body;
  const productId = req.params.id;

  if (!name || !sku || !category || !unit || cost_price === undefined || selling_price === undefined) {
    return res.status(400).json({ message: 'Name, SKU, category, unit, cost price, and selling price are required' });
  }

  try {
    const existingSku = db.prepare('SELECT id FROM products WHERE sku = ? AND id != ?').get(sku, productId);
    if (existingSku) {
      return res.status(400).json({ message: `A product with SKU "${sku}" already exists on another item.` });
    }

    const cost = parseFloat(cost_price);
    const selling = parseFloat(selling_price);
    const lowThreshold = parseFloat(low_stock_threshold || 0);

    const info = db.prepare(`
      UPDATE products
      SET name = ?, sku = ?, category = ?, unit = ?, cost_price = ?, selling_price = ?, low_stock_threshold = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(name, sku, category, unit, cost, selling, lowThreshold, productId);

    if (info.changes === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
    return res.json(updated);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// DELETE product
router.delete('/:id', authenticateToken, (req, res) => {
  const productId = req.params.id;
  try {
    // Check if product is referenced in any invoice line items
    const referenced = db.prepare('SELECT count(*) as count FROM invoice_line_items WHERE product_id = ?').get(productId);
    if (referenced.count > 0) {
      return res.status(400).json({ message: 'Cannot delete product: it is linked to existing invoices. You can set stock to 0 instead.' });
    }

    const info = db.prepare('DELETE FROM products WHERE id = ?').run(productId);
    if (info.changes === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }
    return res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// POST stock-in (restock)
router.post('/:id/stock-in', authenticateToken, (req, res) => {
  const productId = req.params.id;
  const { quantity, note } = req.body;

  if (quantity === undefined || parseFloat(quantity) <= 0) {
    return res.status(400).json({ message: 'Quantity must be greater than 0' });
  }

  try {
    const qty = parseFloat(quantity);
    const now = new Date().toISOString().split('T')[0];

    db.transaction(() => {
      // Update stock
      const info = db.prepare('UPDATE products SET current_stock_quantity = current_stock_quantity + ? WHERE id = ?').run(qty, productId);
      if (info.changes === 0) {
        throw new Error('Product not found');
      }

      // Record movement
      db.prepare(`
        INSERT INTO stock_movements (product_id, type, quantity, reason, date, note)
        VALUES (?, 'IN', ?, 'purchase', ?, ?)
      `).run(productId, qty, now, note || 'Restock delivery');
    })();

    const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
    return res.json(updated);
  } catch (error) {
    return res.status(error.message === 'Product not found' ? 404 : 500).json({ message: error.message });
  }
});

// POST stock-adjust (manual adjustment)
router.post('/:id/stock-adjust', authenticateToken, (req, res) => {
  const productId = req.params.id;
  const { quantity, reason, note } = req.body;

  if (quantity === undefined || parseFloat(quantity) === 0) {
    return res.status(400).json({ message: 'Quantity cannot be 0' });
  }
  if (!reason) {
    return res.status(400).json({ message: 'Reason for adjustment is required' });
  }

  try {
    const qty = parseFloat(quantity);
    const now = new Date().toISOString().split('T')[0];

    db.transaction(() => {
      // Verify product exists and has enough stock if we are adjusting OUT
      const product = db.prepare('SELECT current_stock_quantity FROM products WHERE id = ?').get(productId);
      if (!product) {
        throw new Error('Product not found');
      }

      if (qty < 0 && (product.current_stock_quantity + qty) < 0) {
        throw new Error('Insufficient stock for this negative adjustment');
      }

      // Update stock
      db.prepare('UPDATE products SET current_stock_quantity = current_stock_quantity + ? WHERE id = ?').run(qty, productId);

      // Record movement
      db.prepare(`
        INSERT INTO stock_movements (product_id, type, quantity, reason, date, note)
        VALUES (?, 'ADJUSTMENT', ?, ?, ?, ?)
      `).run(productId, qty, reason, now, note || '');
    })();

    const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
    return res.json(updated);
  } catch (error) {
    const code = error.message === 'Product not found' ? 404 : (error.message === 'Insufficient stock for this negative adjustment' ? 400 : 500);
    return res.status(code).json({ message: error.message });
  }
});

// GET stock movements audit trail per product
router.get('/:id/movements', authenticateToken, (req, res) => {
  const productId = req.params.id;
  try {
    const product = db.prepare('SELECT name, sku FROM products WHERE id = ?').get(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const movements = db.prepare(`
      SELECT * FROM stock_movements
      WHERE product_id = ?
      ORDER BY id DESC, date DESC
    `).all(productId);

    return res.json({ product, movements });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;
