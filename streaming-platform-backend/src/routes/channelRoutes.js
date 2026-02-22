const express = require('express');
const channelController = require('../controllers/channelController');

const router = express.Router();

router.get('/', channelController.getChannels);
router.get('/:id/epg', channelController.getEpg);

module.exports = router;
