const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { authenticateToken } = require('./auth');

// GET settings
router.get('/', authenticateToken, (req, res) => {
  try {
    const settings = db.prepare('SELECT * FROM settings WHERE id = 1').get();
    if (!settings) {
      return res.status(404).json({ message: 'Settings not found' });
    }
    return res.json(settings);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// PUT settings
router.put('/', authenticateToken, (req, res) => {
  const { business_name, currency_symbol, address, phone, invoice_footer_note, logo_url } = req.body;

  if (!business_name || !currency_symbol || !address || !phone || !invoice_footer_note) {
    return res.status(400).json({ message: 'All fields are required except logo_url' });
  }

  try {
    const info = db.prepare(`
      UPDATE settings
      SET business_name = ?, currency_symbol = ?, address = ?, phone = ?, invoice_footer_note = ?, logo_url = ?
      WHERE id = 1
    `).run(business_name, currency_symbol, address, phone, invoice_footer_note, logo_url || '');

    if (info.changes === 0) {
      db.prepare(`
        INSERT INTO settings (id, business_name, currency_symbol, address, phone, invoice_footer_note, logo_url)
        VALUES (1, ?, ?, ?, ?, ?, ?)
      `).run(business_name, currency_symbol, address, phone, invoice_footer_note, logo_url || '');
    }

    const updatedSettings = db.prepare('SELECT * FROM settings WHERE id = 1').get();
    return res.json(updatedSettings);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;
