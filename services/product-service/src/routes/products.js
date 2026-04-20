// ── Product Routes ───────────────────────────────────────────────────────────
const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDB } = require('../db');
const { authenticateViaAuthService } = require('../middleware/auth');

const router = express.Router();

// ── GET /api/products — List all products (public) ──────────────────────────
router.get('/', (req, res) => {
  try {
    const db = getDB();
    const { category, search, limit = 50, offset = 0 } = req.query;

    let query = 'SELECT * FROM products';
    const params = [];
    const conditions = [];

    if (category) {
      conditions.push('category = ?');
      params.push(category);
    }
    if (search) {
      conditions.push('(name LIKE ? OR description LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const products = db.prepare(query).all(...params);
    const total = db.prepare('SELECT COUNT(*) as cnt FROM products').get().cnt;

    res.json({ products, total, limit: parseInt(limit), offset: parseInt(offset) });
  } catch (err) {
    console.error('List products error:', err);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// ── GET /api/products/:id — Get single product (public) ─────────────────────
router.get('/:id', (req, res) => {
  try {
    const db = getDB();
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json({ product });
  } catch (err) {
    console.error('Get product error:', err);
    res.status(500).json({ error: 'Failed to fetch product' });
  }
});

// ── POST /api/products — Create product (requires auth) ─────────────────────
router.post('/', authenticateViaAuthService, (req, res) => {
  try {
    const { name, description, price, category, stock, image_url } = req.body;

    if (!name || price === undefined) {
      return res.status(400).json({ error: 'Name and price are required' });
    }
    if (typeof price !== 'number' || price < 0) {
      return res.status(400).json({ error: 'Price must be a non-negative number' });
    }

    const db = getDB();
    const id = uuidv4();

    db.prepare(
      'INSERT INTO products (id, name, description, price, category, stock, image_url, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(id, name, description || '', price, category || 'general', stock || 0, image_url || '', req.user.id);

    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(id);

    res.status(201).json({ message: 'Product created', product });
  } catch (err) {
    console.error('Create product error:', err);
    res.status(500).json({ error: 'Failed to create product' });
  }
});

// ── PUT /api/products/:id — Update product (requires auth) ──────────────────
router.put('/:id', authenticateViaAuthService, (req, res) => {
  try {
    const db = getDB();
    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);

    if (!existing) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const { name, description, price, category, stock, image_url } = req.body;

    db.prepare(`
      UPDATE products SET
        name = COALESCE(?, name),
        description = COALESCE(?, description),
        price = COALESCE(?, price),
        category = COALESCE(?, category),
        stock = COALESCE(?, stock),
        image_url = COALESCE(?, image_url),
        updated_at = datetime('now')
      WHERE id = ?
    `).run(name, description, price, category, stock, image_url, req.params.id);

    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);

    res.json({ message: 'Product updated', product });
  } catch (err) {
    console.error('Update product error:', err);
    res.status(500).json({ error: 'Failed to update product' });
  }
});

// ── DELETE /api/products/:id — Delete product (requires auth) ────────────────
router.delete('/:id', authenticateViaAuthService, (req, res) => {
  try {
    const db = getDB();
    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);

    if (!existing) {
      return res.status(404).json({ error: 'Product not found' });
    }

    db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);

    res.json({ message: 'Product deleted', id: req.params.id });
  } catch (err) {
    console.error('Delete product error:', err);
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

module.exports = router;
