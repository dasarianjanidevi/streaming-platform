const { validationResult } = require('express-validator');
const { HTTP_STATUS } = require('../utils/constants');

function validate(req, res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  const extracted = errors.array().map(({ path, msg }) => ({ field: path, message: msg }));
  return res.status(HTTP_STATUS.BAD_REQUEST).json({
    success: false,
    message: 'Validation failed',
    errors: extracted,
  });
}

module.exports = { validate };
