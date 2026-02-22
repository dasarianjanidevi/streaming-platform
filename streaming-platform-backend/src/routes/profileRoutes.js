const express = require('express');
const { body } = require('express-validator');
const profileController = require('../controllers/profileController');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();
router.use(authenticate);

router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Profile name is required'),
    body('avatar').optional().trim(),
    body('isKids').optional().isBoolean(),
    body('ageGroup').optional().trim(),
    body('contentLanguages').optional().isArray(),
  ],
  validate,
  profileController.create
);

router.get('/', profileController.list);
router.post('/:id/select', profileController.selectProfile);

router.put(
  '/:id/settings',
  [
    body('name').optional().trim(),
    body('avatar').optional().trim(),
    body('isKids').optional().isBoolean(),
    body('ageGroup').optional().trim(),
    body('contentLanguages').optional(),
  ],
  validate,
  profileController.updateSettings
);

module.exports = router;
