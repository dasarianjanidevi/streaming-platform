const { HTTP_STATUS } = require('../utils/constants');
const { isContentAllowedInCountry } = require('../utils/helpers');

function geoRestriction(contentGetter) {
  return (req, res, next) => {
    const userCountry = req.user ? req.user.country : (req.headers['x-country'] || 'IN');
    let allowedCountries = null;
    if (typeof contentGetter === 'function') {
      const content = contentGetter(req);
      allowedCountries = content && content.allowed_countries;
    }
    if (allowedCountries && !isContentAllowedInCountry(allowedCountries, userCountry)) {
      return res.status(HTTP_STATUS.UNAVAILABLE_LEGAL).json({
        success: false,
        message: 'This content is not available in your region.',
        code: 'GEO_RESTRICTED',
      });
    }
    next();
  };
}

module.exports = { geoRestriction };
