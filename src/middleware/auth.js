const jwt = require('jsonwebtoken');
const { error } = require('../utils/response');

/**
 * JWT authentication middleware.
 * Extracts hotelId and userId from the token and attaches to req.
 */
function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return error(res, 'Authentication required. Provide a Bearer token.', 401);
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = {
      userId: decoded.userId,
      hotelId: decoded.hotelId,
      role: decoded.role,
      email: decoded.email,
    };
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return error(res, 'Token expired. Please log in again.', 401);
    }
    return error(res, 'Invalid token.', 401);
  }
}

/**
 * Role-based authorization middleware.
 * Pass allowed roles as arguments: authorize('ADMIN', 'MANAGER')
 */
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return error(res, 'Authentication required.', 401);
    }
    if (!roles.includes(req.user.role)) {
      return error(res, 'You do not have permission to perform this action.', 403);
    }
    next();
  };
}

module.exports = { authenticate, authorize };
