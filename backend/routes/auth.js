const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');

router.post('/login', (req, res) => {
  const { username, password } = req.body;
  const adminUsername = process.env.ADMIN_USERNAME || 'admin';
  const adminPassword = process.env.ADMIN_PASSWORD || 'adminpassword';
  const jwtSecret = process.env.JWT_SECRET || 'antigravitysecretjwtkey123';

  if (username === adminUsername && password === adminPassword) {
    const token = jwt.sign({ username }, jwtSecret, { expiresIn: '7d' });
    return res.json({ token, username });
  }

  return res.status(401).json({ message: 'Invalid username or password' });
});

// Middleware to verify authentication token
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ message: 'Authentication token required' });

  const jwtSecret = process.env.JWT_SECRET || 'antigravitysecretjwtkey123';
  jwt.verify(token, jwtSecret, (err, user) => {
    if (err) return res.status(403).json({ message: 'Invalid or expired token' });
    req.user = user;
    next();
  });
}

module.exports = {
  router,
  authenticateToken
};
