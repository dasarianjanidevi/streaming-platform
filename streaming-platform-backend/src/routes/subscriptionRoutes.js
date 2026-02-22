const express = require('express');
const { body } = require('express-validator');
const subscriptionController = require('../controllers/subscriptionController');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

router.get('/plans', subscriptionController.getPlans);
router.post(
  '/upgrade',
  authenticate,
  [body('planId').isInt().withMessage('Valid planId is required')],
  validate,
  subscriptionController.upgrade
);

module.exports = router;
