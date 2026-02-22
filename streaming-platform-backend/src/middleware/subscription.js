const db = require('../config/database');
const { HTTP_STATUS } = require('../utils/constants');
const { getPlanName } = require('../utils/helpers');

function requireSubscription(minTier = 'Free') {
  const order = ['Free', 'Mobile', 'Super', 'Premium'];
  const minLevel = order.indexOf(minTier);

  return (req, res, next) => {
    if (!req.user) {
      return res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        message: 'Authentication required.',
      });
    }
    const planId = req.user.subscription_plan_id;
    const planName = getPlanName(planId);
    const expiry = req.user.subscription_expiry;
    if (expiry && new Date(expiry) < new Date()) {
      return res.status(HTTP_STATUS.FORBIDDEN).json({
        success: false,
        message: 'Subscription expired. Please renew to continue.',
      });
    }
    const userLevel = order.indexOf(planName);
    if (userLevel < minLevel) {
      return res.status(HTTP_STATUS.FORBIDDEN).json({
        success: false,
        message: `This feature requires ${minTier} plan or higher.`,
      });
    }
    next();
  };
}

function requirePremiumContent(req, res, next) {
  if (!req.user) return next();
  const planId = req.user.subscription_plan_id;
  if (!planId || planId === 1) {
    req.requirePremium = true;
  } else {
    req.requirePremium = false;
  }
  next();
}

module.exports = {
  requireSubscription,
  requirePremiumContent,
};
