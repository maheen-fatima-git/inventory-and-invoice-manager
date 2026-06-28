const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const dbPath = process.env.DATABASE_PATH || './db/inventory.db';
const resolvedDbPath = path.resolve(path.join(__dirname, '..'), dbPath);
console.log(`[DB] Initializing SQLite database at: ${resolvedDbPath}`);

// Ensure the directory exists
const dbDir = path.dirname(resolvedDbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new Database(resolvedDbPath);
// Enable foreign keys
db.pragma('foreign_keys = ON');

// Initialize database schema
const schemaPath = path.join(__dirname, 'schema.sql');
const schema = fs.readFileSync(schemaPath, 'utf8');
db.exec(schema);

// Verify if settings row exists, insert default settings if not
const settingsCount = db.prepare('SELECT COUNT(*) as count FROM settings').get();
if (settingsCount.count === 0) {
  db.prepare(`
    INSERT INTO settings (id, business_name, currency_symbol, address, phone, invoice_footer_note, logo_url)
    VALUES (1, 'Miniso Shop', '$', '123 Main Street, Cityville', '555-0199', 'Thank you for your business!', '')
  `).run();
}

module.exports = db;
