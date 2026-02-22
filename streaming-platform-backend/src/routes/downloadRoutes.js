const express = require('express');
const { body } = require('express-validator');
const downloadController = require('../controllers/downloadController');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();
router.use(authenticate);

router.post(
  '/request',
  [
    body('contentId').isInt().withMessage('contentId is required'),
    body('quality').optional().trim(),
    body('language').optional().trim(),
  ],
  validate,
  downloadController.requestDownload
);
router.get('/', downloadController.getDownloads);

module.exports = router;
