const express = require('express');
const searchController = require('../controllers/searchController');

const router = express.Router();

router.get('/', searchController.search);
router.get('/trending', searchController.getTrending);

module.exports = router;
