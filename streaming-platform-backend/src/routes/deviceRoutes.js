const express = require('express');
const deviceController = require('../controllers/deviceController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

router.get('/', deviceController.list);
router.get('/limit', deviceController.getLimit);
router.delete('/:deviceId', deviceController.remove);

module.exports = router;
