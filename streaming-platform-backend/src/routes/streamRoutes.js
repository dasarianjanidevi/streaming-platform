const express = require('express');
const streamController = require('../controllers/streamController');
const { authenticate } = require('../middleware/auth');
const { deviceLimit } = require('../middleware/deviceLimit');

const router = express.Router();

router.get('/:contentId', authenticate, deviceLimit, streamController.getStream);

router.post('/heartbeat', authenticate, streamController.heartbeat);

module.exports = router;
