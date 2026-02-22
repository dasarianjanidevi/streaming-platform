const db = require('../config/database');
const { HTTP_STATUS } = require('../utils/constants');
const { getPlanName } = require('../utils/helpers');

const HEARTBEAT_TIMEOUT_MS = 5 * 60 * 1000; // 5 min

function getMaxDevices(planId) {
  const plan = db.prepare('SELECT max_devices FROM subscription_plans WHERE id = ?').get(planId);
  return plan ? plan.max_devices : 0;
}

function cleanupStaleStreams() {
  const cutoff = new Date(Date.now() - HEARTBEAT_TIMEOUT_MS).toISOString();
  db.prepare('DELETE FROM active_streams WHERE last_heartbeat < ?').run(cutoff);
}

function deviceLimit(req, res, next) {
  if (!req.user) return next();
  cleanupStaleStreams();
  const maxDevices = getMaxDevices(req.user.subscription_plan_id);
  if (maxDevices === 0) {
    return res.status(HTTP_STATUS.FORBIDDEN).json({
      success: false,
      message: 'Streaming requires an active subscription.',
    });
  }
  const deviceId = req.headers['x-device-id'] || req.body?.device?.id || 'unknown';
  const count = db.prepare('SELECT COUNT(DISTINCT device_id) AS c FROM active_streams WHERE user_id = ?').get(req.user.id).c;
  const existing = db.prepare('SELECT 1 FROM active_streams WHERE user_id = ? AND device_id = ?').get(req.user.id, deviceId);
  if (existing || count < maxDevices) {
    req.deviceId = deviceId;
    return next();
  }
  return res.status(HTTP_STATUS.CONFLICT).json({
    success: false,
    message: `Device limit exceeded. Your plan allows ${maxDevices} device(s). Please stop streaming on another device.`,
    code: 'DEVICE_LIMIT_EXCEEDED',
  });
}

module.exports = {
  deviceLimit,
  getMaxDevices,
  cleanupStaleStreams,
  HEARTBEAT_TIMEOUT_MS,
};
