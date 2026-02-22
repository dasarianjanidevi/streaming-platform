const express = require('express');
const contentController = require('../controllers/contentController');
const { optionalAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/home', optionalAuth, contentController.getHome);
router.get('/movies', contentController.getMovies);
router.get('/shows', contentController.getShows);
router.get('/sports', contentController.getSports);
router.get('/season/:seasonId/episodes', contentController.getEpisodes);
router.get('/:id/seasons', contentController.getSeasons);
router.get('/:id', contentController.getById);

module.exports = router;
