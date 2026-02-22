const express = require('express');
const { body } = require('express-validator');
const watchlistController = require('../controllers/watchlistController');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();
router.use(authenticate);

router.post(
  '/add',
  [
    body('contentId').optional().isInt(),
    body('contentType').isIn(['movie', 'series', 'sports', 'documentary']).withMessage('Invalid contentType'),
  ],
  validate,
  watchlistController.add
);

router.get('/', watchlistController.list);
router.delete('/:contentId', watchlistController.remove);

module.exports = router;
