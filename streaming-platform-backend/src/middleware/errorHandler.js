const { HTTP_STATUS } = require('../utils/constants');

function errorHandler(err, req, res, next) {
  const status = err.statusCode || err.status || HTTP_STATUS.INTERNAL_ERROR;
  const message = err.message || 'Internal server error';
  const code = err.code;

  if (status === HTTP_STATUS.INTERNAL_ERROR) {
    console.error(err);
  }

  res.status(status).json({
    success: false,
    message,
    ...(code && { code }),
  });
}

function notFoundHandler(req, res) {
  res.status(HTTP_STATUS.NOT_FOUND).json({
    success: false,
    message: `Route ${req.method} ${req.path} not found`,
  });
}

module.exports = {
  errorHandler,
  notFoundHandler,
};
