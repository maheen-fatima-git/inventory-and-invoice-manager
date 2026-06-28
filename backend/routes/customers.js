const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { authenticateToken } = require('./auth');

// GET customers list
router.get('/', authenticateToken, (req, res) => {
  const { search } = req.query;
  try {
    let query = 'SELECT * FROM customers WHERE 1=1';
    const params = [];

    if (search) {
      query += ' AND (name LIKE ? OR phone LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY name ASC';
    const customers = db.prepare(query).all(params);
    return res.json(customers);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// POST create customer
router.post('/', authenticateToken, (req, res) => {
  const { name, phone, address } = req.body;

  if (!name || !phone) {
    return res.status(400).json({ message: 'Name and phone number are required' });
  }

  try {
    const info = db.prepare(`
      INSERT INTO customers (name, phone, address, running_balance)
      VALUES (?, ?, ?, 0)
    `).run(name, phone, address || '');

    const newCustomer = db.prepare('SELECT * FROM customers WHERE id = ?').get(info.lastInsertRowid);
    return res.status(201).json(newCustomer);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// GET customer details & invoice history
router.get('/:id', authenticateToken, (req, res) => {
  const customerId = req.params.id;
  try {
    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(customerId);
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    const invoices = db.prepare(`
      SELECT * FROM invoices
      WHERE customer_id = ?
      ORDER BY date DESC, id DESC
    `).all(customerId);

    return res.json({ customer, invoices });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// PUT update customer
router.put('/:id', authenticateToken, (req, res) => {
  const customerId = req.params.id;
  const { name, phone, address } = req.body;

  if (!name || !phone) {
    return res.status(400).json({ message: 'Name and phone number are required' });
  }

  try {
    const info = db.prepare(`
      UPDATE customers
      SET name = ?, phone = ?, address = ?
      WHERE id = ?
    `).run(name, phone, address || '', customerId);

    if (info.changes === 0) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    const updated = db.prepare('SELECT * FROM customers WHERE id = ?').get(customerId);
    return res.json(updated);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;
