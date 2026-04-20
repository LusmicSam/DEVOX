// ── Product Service Tests ────────────────────────────────────────────────────
const request = require('supertest');
const path = require('path');

process.env.DB_PATH = path.join(__dirname, '..', 'data', 'test-products.db');
process.env.AUTH_SERVICE_URL = 'http://localhost:9999'; // mock — won't be called for public routes

const { initDB, closeDB } = require('../src/db');
const app = require('../src/index');

beforeAll(() => {
  initDB();
});

afterAll(() => {
  closeDB();
  const fs = require('fs');
  const testDbPath = path.join(__dirname, '..', 'data', 'test-products.db');
  if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);
  if (fs.existsSync(testDbPath + '-wal')) fs.unlinkSync(testDbPath + '-wal');
  if (fs.existsSync(testDbPath + '-shm')) fs.unlinkSync(testDbPath + '-shm');
});

describe('Health Checks', () => {
  test('GET /healthz returns healthy', async () => {
    const res = await request(app).get('/healthz');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('healthy');
    expect(res.body.service).toBe('product-service');
  });

  test('GET /readyz returns ready', async () => {
    const res = await request(app).get('/readyz');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ready');
  });
});

describe('Metrics', () => {
  test('GET /metrics returns prometheus metrics', async () => {
    const res = await request(app).get('/metrics');
    expect(res.status).toBe(200);
    expect(res.text).toContain('product_service_http_requests_total');
  });
});

describe('GET /api/products', () => {
  test('returns seeded products', async () => {
    const res = await request(app).get('/api/products');
    expect(res.status).toBe(200);
    expect(res.body.products).toBeDefined();
    expect(res.body.products.length).toBe(5); // seeded products
    expect(res.body.total).toBe(5);
  });

  test('filters by category', async () => {
    const res = await request(app).get('/api/products?category=electronics');
    expect(res.status).toBe(200);
    res.body.products.forEach(p => {
      expect(p.category).toBe('electronics');
    });
  });

  test('searches by name', async () => {
    const res = await request(app).get('/api/products?search=headphones');
    expect(res.status).toBe(200);
    expect(res.body.products.length).toBeGreaterThan(0);
    expect(res.body.products[0].name.toLowerCase()).toContain('headphones');
  });

  test('supports pagination', async () => {
    const res = await request(app).get('/api/products?limit=2&offset=0');
    expect(res.status).toBe(200);
    expect(res.body.products.length).toBe(2);
    expect(res.body.limit).toBe(2);
    expect(res.body.offset).toBe(0);
  });
});

describe('GET /api/products/:id', () => {
  let productId;

  beforeAll(async () => {
    const res = await request(app).get('/api/products');
    productId = res.body.products[0].id;
  });

  test('returns a single product', async () => {
    const res = await request(app).get(`/api/products/${productId}`);
    expect(res.status).toBe(200);
    expect(res.body.product.id).toBe(productId);
  });

  test('returns 404 for non-existent product', async () => {
    const res = await request(app).get('/api/products/nonexistent-id');
    expect(res.status).toBe(404);
  });
});

describe('POST /api/products (auth required)', () => {
  test('rejects request without auth header', async () => {
    const res = await request(app)
      .post('/api/products')
      .send({ name: 'Test Product', price: 99.99 });

    expect(res.status).toBe(401);
  });
});

describe('PUT /api/products/:id (auth required)', () => {
  test('rejects request without auth header', async () => {
    const res = await request(app)
      .put('/api/products/some-id')
      .send({ name: 'Updated' });

    expect(res.status).toBe(401);
  });
});

describe('DELETE /api/products/:id (auth required)', () => {
  test('rejects request without auth header', async () => {
    const res = await request(app).delete('/api/products/some-id');
    expect(res.status).toBe(401);
  });
});
