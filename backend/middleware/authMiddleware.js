const jwt = require('jsonwebtoken');

function requireAuth(req, res, next) {
  if (!process.env.JWT_SECRET) {
    return res.status(500).json({ message: 'JWT_SECRET is not configured on the server' });
  }
  const header = req.headers.authorization;
  const token =
    header && typeof header === 'string' && header.startsWith('Bearer ')
      ? header.slice(7)
      : null;
  if (!token) {
    return res.status(401).json({ message: 'Authentication required (Bearer token)' });
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload;
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

module.exports = { requireAuth };
