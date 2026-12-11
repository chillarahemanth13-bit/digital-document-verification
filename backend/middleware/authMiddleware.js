const jwt = require('jsonwebtoken');
const { User } = require('../models/User');

/**
 * Verifies the JWT from either the httpOnly `token` cookie or `Authorization: Bearer <token>`.
 * Attaches the authenticated user (without password) to `req.user`.
 */
async function protect(req, res, next) {
  let token = null;

  if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  } else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    res.status(401);
    return next(new Error('Not authorized. Please log in.'));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      res.status(401);
      return next(new Error('User associated with this token no longer exists.'));
    }

    if (!user.isActive) {
      res.status(403);
      return next(new Error('Your account has been deactivated. Contact an administrator.'));
    }

    req.user = user;
    return next();
  } catch (_err) {
    res.status(401);
    return next(new Error('Invalid or expired authentication token.'));
  }
}

/**
 * Restricts route access to users with one of the specified roles.
 */
function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      res.status(403);
      return next(new Error('You do not have permission to perform this action.'));
    }
    return next();
  };
}

module.exports = { protect, authorizeRoles };
