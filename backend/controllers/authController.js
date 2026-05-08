const jwt = require('jsonwebtoken');

async function login(req, res, next) {
  try {
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ message: 'JWT_SECRET is not configured on the server' });
    }
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ message: 'username and password are required' });
    }
    const adminUser = process.env.ADMIN_USERNAME || 'admin';
    const adminPass = process.env.ADMIN_PASSWORD || 'changeme';
    if (username !== adminUser || password !== adminPass) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    const token = jwt.sign({ sub: username, role: 'admin' }, process.env.JWT_SECRET, {
      expiresIn: '8h',
    });
    res.json({ token, tokenType: 'Bearer', expiresIn: '8h' });
  } catch (err) {
    next(err);
  }
}

module.exports = { login };
