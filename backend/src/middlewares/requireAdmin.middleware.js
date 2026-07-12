const { errorResponse } = require('../utils/apiResponse');

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json(errorResponse('Access denied. Admins only.'));
  }

  return next();
}

module.exports = requireAdmin;
