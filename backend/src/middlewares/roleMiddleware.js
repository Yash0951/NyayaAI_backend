const { ROLES } = require('../constants/roles');

function roleMiddleware(allowed = []) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthorized' });
    const role = req.user.role;
    if (!allowed.includes(role)) return res.status(403).json({ success: false, message: 'Forbidden' });
    next();
  };
}

module.exports = { roleMiddleware };