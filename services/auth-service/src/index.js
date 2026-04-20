// ── Auth Service — Main Entry Point ──────────────────────────────────────────
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { collectDefaultMetrics, register, Counter, Histogram } = require('prom-client');

const authRoutes = require('./routes/auth');
const { initDB } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// ── Prometheus Metrics ──────────────────────────────────────────────────────
collectDefaultMetrics({ prefix: 'auth_service_' });

const httpRequestsTotal = new Counter({
  name: 'auth_service_http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
});

const httpRequestDuration = new Histogram({
  name: 'auth_service_http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
});

// ── Middleware ───────────────────────────────────────────────────────────────
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('short'));

// Metrics middleware — track every request
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    const route = req.route ? req.route.path : req.path;
    httpRequestsTotal.inc({
      method: req.method,
      route,
      status_code: res.statusCode,
    });
    httpRequestDuration.observe(
      { method: req.method, route, status_code: res.statusCode },
      duration
    );
  });
  next();
});

// ── Routes ──────────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);

// Health checks (Kubernetes probes)
app.get('/healthz', (req, res) => {
  res.status(200).json({ status: 'healthy', service: 'auth-service', timestamp: new Date().toISOString() });
});

app.get('/readyz', (req, res) => {
  try {
    // Check DB connectivity
    const { getDB } = require('./db');
    const db = getDB();
    db.prepare('SELECT 1').get();
    res.status(200).json({ status: 'ready', service: 'auth-service' });
  } catch (err) {
    res.status(503).json({ status: 'not ready', error: err.message });
  }
});

// Prometheus metrics endpoint
app.get('/metrics', async (req, res) => {
  try {
    res.set('Content-Type', register.contentType);
    res.end(await register.metrics());
  } catch (err) {
    res.status(500).end(err.message);
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// ── Start Server ────────────────────────────────────────────────────────────
if (require.main === module) {
  initDB();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🔐 Auth service running on port ${PORT}`);
    console.log(`   Health: http://localhost:${PORT}/healthz`);
    console.log(`   Metrics: http://localhost:${PORT}/metrics`);
  });
}

module.exports = app;
