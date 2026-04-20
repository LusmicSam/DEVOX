// ── SQLite Database Setup — Products ─────────────────────────────────────────
const Database = require('better-sqlite3');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'products.db');

let db = null;

function initDB() {
  const fs = require('fs');
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  // Create products table
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL CHECK(price >= 0),
      category TEXT DEFAULT 'general',
      stock INTEGER DEFAULT 0 CHECK(stock >= 0),
      image_url TEXT,
      created_by TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `);

  // Seed sample data if table is empty
  const count = db.prepare('SELECT COUNT(*) as cnt FROM products').get();
  if (count.cnt === 0) {
    seedProducts();
  }

  console.log('✅ Products database initialized');
  return db;
}

function seedProducts() {
  const products = [
    { name: 'Wireless Headphones', description: 'Noise-cancelling Bluetooth headphones with 30hr battery', price: 2999.00, category: 'electronics', stock: 50 },
    { name: 'Mechanical Keyboard', description: 'RGB mechanical keyboard with Cherry MX switches', price: 4499.00, category: 'electronics', stock: 30 },
    { name: 'Running Shoes', description: 'Lightweight running shoes with mesh upper', price: 1999.00, category: 'footwear', stock: 100 },
    { name: 'Backpack Pro', description: 'Water-resistant laptop backpack with USB charging port', price: 1499.00, category: 'accessories', stock: 75 },
    { name: 'Smart Watch', description: 'Fitness tracker with heart rate monitor and GPS', price: 3499.00, category: 'electronics', stock: 40 },
  ];

  const stmt = db.prepare(
    'INSERT INTO products (id, name, description, price, category, stock, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );

  for (const p of products) {
    stmt.run(uuidv4(), p.name, p.description, p.price, p.category, p.stock, 'system');
  }

  console.log(`  Seeded ${products.length} sample products`);
}

function getDB() {
  if (!db) {
    throw new Error('Database not initialized. Call initDB() first.');
  }
  return db;
}

function closeDB() {
  if (db) {
    db.close();
    db = null;
  }
}

module.exports = { initDB, getDB, closeDB };
