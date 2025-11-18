const jwt = require('jsonwebtoken');
const User = require('../models/User');
const TokenBlacklist = require('../models/TokenBlacklist');
const { JWT_ACCESS_SECRET } = require('../config/env');

async function authMiddleware(req, res, next) {
  try {
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.substring(7) : null;
    if (!token) return res.status(401).json({ success: false, message: 'Missing Authorization token' });

    const payload = jwt.verify(token, JWT_ACCESS_SECRET);
    // Check blacklist by jti
    if (payload.jti) {
      const blacklisted = await TokenBlacklist.findOne({ jti: payload.jti, type: 'access' });
      if (blacklisted) return res.status(401).json({ success: false, message: 'Token revoked' });
    }

    const user = await User.findById(payload.sub || payload.id).select('-password');
    if (!user) return res.status(401).json({ success: false, message: 'User not found' });
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }
}

module.exports = { authMiddleware };