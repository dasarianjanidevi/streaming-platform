const jwt = require('jsonwebtoken');
const db = require('../config/database');
const { HTTP_STATUS } = require('../utils/constants');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(HTTP_STATUS.UNAUTHORIZED).json({
      success: false,
      message: 'Authentication required. Please provide a valid token.',
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = db.prepare('SELECT id, name, email, phone, country, subscription_plan_id, subscription_expiry, preferred_languages FROM users WHERE id = ?').get(decoded.userId);
    if (!user) {
      return res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        message: 'User not found.',
      });
    }
    req.user = user;
    req.userId = user.id;
    next();
  } catch (err) {
    return res.status(HTTP_STATUS.UNAUTHORIZED).json({
      success: false,
      message: 'Invalid or expired token.',
    });
  }
}

function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) {
    req.user = null;
    req.userId = null;
    return next();
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = db.prepare('SELECT id, name, email, subscription_plan_id, subscription_expiry FROM users WHERE id = ?').get(decoded.userId);
    req.user = user || null;
    req.userId = user ? user.id : null;
  } catch {
    req.user = null;
    req.userId = null;
  }
  next();
}

module.exports = {
  authenticate,
  optionalAuth,
  JWT_SECRET,
};
