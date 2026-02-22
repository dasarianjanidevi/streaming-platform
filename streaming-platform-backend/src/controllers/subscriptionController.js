const db = require('../config/database');
const { successRes } = require('../utils/helpers');
const { HTTP_STATUS } = require('../utils/constants');

function getPlans(req, res, next) {
  try {
    const plans = db.prepare(`
      SELECT id, name, price, duration, features_json AS features, limitations_json AS limitations,
             max_devices, max_quality, downloads_allowed
      FROM subscription_plans ORDER BY price
    `).all();
    const result = plans.map(p => ({
      id: p.id,
      name: p.name,
      price: p.price,
      duration: p.duration,
      features: p.features ? JSON.parse(p.features) : [],
      limitations: {
        devices: p.max_devices,
        quality: p.max_quality,
        downloads: p.downloads_allowed,
      },
    }));
    return res.json(successRes({ plans }));
  } catch (e) {
    next(e);
  }
}

function upgrade(req, res, next) {
  try {
    const { planId } = req.body;
    const plan = db.prepare('SELECT id, name, price FROM subscription_plans WHERE id = ?').get(planId);
    if (!plan) {
      return res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        message: 'Plan not found.',
      });
    }
    const expiry = new Date();
    expiry.setFullYear(expiry.getFullYear() + 1);
    db.prepare('UPDATE users SET subscription_plan_id = ?, subscription_expiry = ?, updated_at = datetime("now") WHERE id = ?').run(planId, expiry.toISOString().slice(0, 10), req.user.id);
    db.prepare('INSERT INTO payments (user_id, plan_id, amount, status) VALUES (?, ?, ?, ?)').run(req.user.id, planId, plan.price, 'completed');
    return res.json(successRes({
      plan: plan.name,
      expiry: expiry.toISOString().slice(0, 10),
    }, 'Subscription upgraded'));
  } catch (e) {
    next(e);
  }
}

module.exports = {
  getPlans,
  upgrade,
};
