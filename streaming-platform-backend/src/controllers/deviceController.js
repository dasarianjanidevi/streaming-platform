const db = require('../config/database');
const { successRes } = require('../utils/helpers');
const { HTTP_STATUS } = require('../utils/constants');
const { getMaxDevices } = require('../middleware/deviceLimit');

function list(req, res, next) {
  try {
    const devices = db.prepare(`
      SELECT id, device_id AS deviceId, device_type AS deviceType, device_name AS deviceName, last_active AS lastActive, created_at AS createdAt
      FROM devices WHERE user_id = ?
    `).all(req.user.id);
    return res.json(successRes({ devices }));
  } catch (e) {
    next(e);
  }
}

function remove(req, res, next) {
  try {
    const deviceId = req.params.deviceId;
    const result = db.prepare('DELETE FROM devices WHERE user_id = ? AND device_id = ?').run(req.user.id, deviceId);
    db.prepare('DELETE FROM active_streams WHERE user_id = ? AND device_id = ?').run(req.user.id, deviceId);
    if (result.changes === 0) {
      return res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        message: 'Device not found.',
      });
    }
    return res.json(successRes({}, 'Device removed'));
  } catch (e) {
    next(e);
  }
}

function getLimit(req, res, next) {
  try {
    const maxDevices = getMaxDevices(req.user.subscription_plan_id);
    const current = db.prepare('SELECT COUNT(DISTINCT device_id) AS c FROM active_streams WHERE user_id = ?').get(req.user.id).c;
    const devices = db.prepare('SELECT device_id, device_type, last_heartbeat FROM active_streams WHERE user_id = ?').all(req.user.id);
    return res.json(successRes({
      limit: maxDevices,
      current,
      devices: devices.map(d => ({ id: d.device_id, type: d.device_type, lastActive: d.last_heartbeat })),
    }));
  } catch (e) {
    next(e);
  }
}

module.exports = {
  list,
  remove,
  getLimit,
};
