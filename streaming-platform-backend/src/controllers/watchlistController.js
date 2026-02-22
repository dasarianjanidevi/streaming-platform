const db = require('../config/database');
const { successRes } = require('../utils/helpers');
const { HTTP_STATUS } = require('../utils/constants');

function add(req, res, next) {
  try {
    const { contentId, contentType } = req.body;
    const profileId = req.headers['x-profile-id'] ? parseInt(req.headers['x-profile-id'], 10) : null;
    if (!profileId) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: 'X-Profile-Id header is required.',
      });
    }
    if (!contentId || !contentType) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: 'contentId and contentType are required.',
      });
    }
    if (contentType === 'sports') {
      const eventId = contentId;
      const event = db.prepare('SELECT id FROM sports_events WHERE id = ?').get(eventId);
      if (!event) {
        return res.status(HTTP_STATUS.NOT_FOUND).json({
          success: false,
          message: 'Sports event not found.',
        });
      }
      try {
        db.prepare('INSERT INTO watchlist (user_id, profile_id, sports_event_id, content_type) VALUES (?, ?, ?, ?)').run(req.user.id, profileId, eventId, 'sports');
      } catch (e) {
        if (e.message && e.message.includes('UNIQUE')) {
          return res.status(HTTP_STATUS.CONFLICT).json({
            success: false,
            message: 'Already in watchlist.',
          });
        }
        throw e;
      }
    } else {
      const content = db.prepare('SELECT id FROM content WHERE id = ?').get(contentId);
      if (!content) {
        return res.status(HTTP_STATUS.NOT_FOUND).json({
          success: false,
          message: 'Content not found.',
        });
      }
      try {
        db.prepare('INSERT INTO watchlist (user_id, profile_id, content_id, content_type) VALUES (?, ?, ?, ?)').run(req.user.id, profileId, contentId, contentType);
      } catch (e) {
        if (e.message && e.message.includes('UNIQUE')) {
          return res.status(HTTP_STATUS.CONFLICT).json({
            success: false,
            message: 'Already in watchlist.',
          });
        }
        throw e;
      }
    }
    return res.status(201).json(successRes({}, 'Added to watchlist'));
  } catch (e) {
    next(e);
  }
}

function list(req, res, next) {
  try {
    const profileId = req.headers['x-profile-id'] ? parseInt(req.headers['x-profile-id'], 10) : null;
    const userId = req.user.id;
    const listSql = `
      SELECT w.id, w.content_id, w.sports_event_id, w.content_type, w.added_at,
             c.title, c.thumbnail, c.type AS content_type_detail
      FROM watchlist w
      LEFT JOIN content c ON c.id = w.content_id
      LEFT JOIN sports_events se ON se.id = w.sports_event_id
      WHERE w.user_id = ? AND (? IS NULL OR w.profile_id = ?)
      ORDER BY w.added_at DESC
    `;
    const rows = db.prepare(listSql).all(userId, profileId, profileId || userId);
    const items = rows.map(r => ({
      id: r.content_id || r.sports_event_id,
      contentType: r.content_type,
      title: r.title || (r.sports_event_id ? db.prepare('SELECT match_title FROM sports_events WHERE id = ?').get(r.sports_event_id)?.match_title : null),
      thumbnail: r.thumbnail || (r.sports_event_id ? db.prepare('SELECT thumbnail FROM sports_events WHERE id = ?').get(r.sports_event_id)?.thumbnail : null),
      addedAt: r.added_at,
    }));
    return res.json(successRes({ watchlist: items }));
  } catch (e) {
    next(e);
  }
}

function remove(req, res, next) {
  try {
    const contentId = parseInt(req.params.contentId, 10);
    const profileId = req.headers['x-profile-id'] ? parseInt(req.headers['x-profile-id'], 10) : null;
    let result;
    if (profileId) {
      result = db.prepare('DELETE FROM watchlist WHERE user_id = ? AND profile_id = ? AND (content_id = ? OR sports_event_id = ?)').run(req.user.id, profileId, contentId, contentId);
    } else {
      result = db.prepare('DELETE FROM watchlist WHERE user_id = ? AND (content_id = ? OR sports_event_id = ?)').run(req.user.id, contentId, contentId);
    }
    if (result.changes === 0) {
      return res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        message: 'Item not found in watchlist.',
      });
    }
    return res.json(successRes({}, 'Removed from watchlist'));
  } catch (e) {
    next(e);
  }
}

module.exports = {
  add,
  list,
  remove,
};
