const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');
const { authenticate, JWT_SECRET } = require('../middleware/auth');
const { successRes } = require('../utils/helpers');
const { getPlanName } = require('../utils/helpers');
const { HTTP_STATUS } = require('../utils/constants');

const JWT_EXPIRES = process.env.JWT_EXPIRES_IN || '7d';

function register(req, res, next) {
  try {
    const { name, email, password, phone, country } = req.body;
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return res.status(HTTP_STATUS.CONFLICT).json({
        success: false,
        message: 'Email already registered.',
      });
    }
    const hash = bcrypt.hashSync(password, 10);
    const planId = 1; // Free by default
    const result = db.prepare(
      `INSERT INTO users (name, email, password_hash, phone, country, subscription_plan_id) VALUES (?, ?, ?, ?, ?, ?)`
    ).run(name, email, hash, phone || null, country || 'IN', planId);
    const userId = result.lastInsertRowid;
    const token = jwt.sign({ userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES });
    return res.status(201).json({
      ...successRes({ userId, token }, 'Registration successful'),
    });
  } catch (e) {
    next(e);
  }
}

function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = db.prepare(
      'SELECT id, name, email, password_hash, subscription_plan_id, subscription_expiry FROM users WHERE email = ?'
    ).get(email);
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: JWT_EXPIRES });
    const profiles = db.prepare(
      'SELECT id, name, avatar, is_kids AS isKids FROM profiles WHERE user_id = ?'
    ).all(user.id);
    return res.json({
      success: true,
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        subscriptionType: getPlanName(user.subscription_plan_id),
        subscriptionExpiry: user.subscription_expiry,
      },
      profiles: profiles.map(p => ({ ...p, isKids: Boolean(p.isKids) })),
    });
  } catch (e) {
    next(e);
  }
}

function verifyOtp(req, res, next) {
  try {
    const { phone, otp } = req.body;
    const row = db.prepare(
      'SELECT id, otp_hash, expires_at FROM otp_verification WHERE phone = ? AND verified = 0 ORDER BY created_at DESC LIMIT 1'
    ).get(phone);
    if (!row) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: 'Invalid or expired OTP request.',
      });
    }
    if (new Date(row.expires_at) < new Date()) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: 'OTP has expired.',
      });
    }
    if (!bcrypt.compareSync(otp, row.otp_hash)) {
      return res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        message: 'Invalid OTP.',
      });
    }
    db.prepare('UPDATE otp_verification SET verified = 1 WHERE id = ?').run(row.id);
    const user = db.prepare('SELECT id FROM users WHERE phone = ?').get(phone);
    if (!user) {
      return res.json({
        success: true,
        message: 'OTP verified. Please complete registration if needed.',
      });
    }
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: JWT_EXPIRES });
    const fullUser = db.prepare(
      'SELECT id, name, email, subscription_plan_id, subscription_expiry FROM users WHERE id = ?'
    ).get(user.id);
    const profiles = db.prepare(
      'SELECT id, name, avatar, is_kids AS isKids FROM profiles WHERE user_id = ?'
    ).all(user.id);
    return res.json({
      success: true,
      token,
      user: {
        id: fullUser.id,
        name: fullUser.name,
        email: fullUser.email,
        subscriptionType: getPlanName(fullUser.subscription_plan_id),
        subscriptionExpiry: fullUser.subscription_expiry,
      },
      profiles: profiles.map(p => ({ ...p, isKids: Boolean(p.isKids) })),
    });
  } catch (e) {
    next(e);
  }
}

module.exports = {
  register,
  login,
  verifyOtp,
};
