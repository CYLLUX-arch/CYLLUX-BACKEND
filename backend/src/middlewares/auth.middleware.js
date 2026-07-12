const jwt = require('jsonwebtoken');
const { errorResponse } = require('../utils/apiResponse');

function getJwtSecret() {
  return process.env.JWT_SECRET || 'luxe-local-dev-secret';
}

function authMiddleware(req, res, next) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json(errorResponse('Authorization token required'));
  }

  const token = header.split(' ')[1];

  try {
    req.user = jwt.verify(token, getJwtSecret());
    return next();
  } catch (error) {
    return res.status(401).json(errorResponse('Invalid or expired token'));
  }
}

module.exports = authMiddleware;
