// ── Inter-Service Auth Middleware ────────────────────────────────────────────
// Validates JWT by calling the auth-service /api/auth/verify endpoint.
// This demonstrates inter-service communication in a microservices architecture.
const axios = require('axios');

const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://auth-service:3000';

async function authenticateViaAuthService(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ error: 'No authorization header provided' });
  }

  try {
    // Call auth-service to verify the token
    const response = await axios.get(`${AUTH_SERVICE_URL}/api/auth/verify`, {
      headers: { Authorization: authHeader },
      timeout: 5000, // 5 second timeout
    });

    if (response.data.valid) {
      req.user = response.data.user;
      next();
    } else {
      res.status(401).json({ error: 'Invalid token' });
    }
  } catch (err) {
    if (err.response) {
      // Auth service responded with an error
      return res.status(err.response.status).json({
        error: err.response.data.error || 'Authentication failed',
      });
    }
    // Auth service unreachable
    console.error('Auth service error:', err.message);
    res.status(503).json({ error: 'Authentication service unavailable' });
  }
}

module.exports = { authenticateViaAuthService };
