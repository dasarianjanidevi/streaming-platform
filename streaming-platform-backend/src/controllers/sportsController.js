const db = require('../config/database');
const { successRes } = require('../utils/helpers');
const { HTTP_STATUS } = require('../utils/constants');

function getLive(req, res, next) {
  try {
    const events = db.prepare(`
      SELECT se.id, se.sport, se.match_title AS match, se.status, se.current_status AS currentStatus,
             t.name AS tournament
      FROM sports_events se
      LEFT JOIN sports_tournaments t ON t.id = se.tournament_id
      WHERE se.status = 'live'
    `).all();
    const liveEvents = events.map(e => ({
      id: e.id,
      sport: e.sport,
      tournament: e.tournament,
      match: e.match,
      status: e.status,
      currentStatus: e.currentStatus,
      streamUrl: `https://stream.example.com/live/${e.id}`,
      scorecardUrl: `/api/sports/${e.id}/scorecard`,
    }));
    return res.json(successRes({ liveEvents }));
  } catch (e) {
    next(e);
  }
}

function getScorecard(req, res, next) {
  try {
    const matchId = parseInt(req.params.matchId, 10);
    const event = db.prepare('SELECT id, team1_name, team2_name, score_team1, score_team2, current_status FROM sports_events WHERE id = ?').get(matchId);
    if (!event) {
      return res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        message: 'Match not found.',
      });
    }
    const card = db.prepare('SELECT * FROM sports_scorecard WHERE event_id = ?').get(matchId);
    const scorecard = {
      team1: {
        name: event.team1_name,
        score: event.score_team1 || card?.team1_score || '0',
        overs: card?.team1_overs || '',
        runRate: card?.team1_run_rate || '',
      },
      team2: {
        name: event.team2_name,
        score: event.score_team2 || card?.team2_score || 'Yet to bat',
        overs: card?.team2_overs || '',
        runRate: card?.team2_run_rate || '',
      },
      currentBatsmen: card?.current_batsmen_json ? JSON.parse(card.current_batsmen_json) : [],
      currentBowler: card?.current_bowler_json ? JSON.parse(card.current_bowler_json) : {},
      recentOvers: card?.recent_overs_json ? JSON.parse(card.recent_overs_json) : [],
    };
    return res.json(successRes({ scorecard }));
  } catch (e) {
    next(e);
  }
}

module.exports = {
  getLive,
  getScorecard,
};
