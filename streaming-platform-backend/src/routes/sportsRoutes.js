const express = require('express');
const sportsController = require('../controllers/sportsController');

const router = express.Router();

router.get('/live', sportsController.getLive);
router.get('/:matchId/scorecard', sportsController.getScorecard);

module.exports = router;
