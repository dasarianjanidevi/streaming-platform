const db = require('../config/database');
const { successRes } = require('../utils/helpers');

function search(req, res, next) {
  try {
    const q = (req.query.q || '').trim().toLowerCase();
    const type = (req.query.type || 'all').toLowerCase();
    const language = req.query.language;

    if (!q) {
      return res.json(successRes({
        results: {
          movies: [],
          shows: [],
          sports: [],
          channels: [],
        },
      }));
    }

    const results = { movies: [], shows: [], sports: [], channels: [] };

    if (type === 'all' || type === 'movies') {
      let sql = `SELECT id, title, type, thumbnail, imdb_rating, release_date FROM content WHERE type = 'movie' AND (LOWER(title) LIKE ? OR LOWER(description) LIKE ?)`;
      const params = [`%${q}%`, `%${q}%`];
      if (language) {
        sql += ` AND EXISTS (SELECT 1 FROM content_languages cl JOIN languages l ON l.id = cl.language_id WHERE cl.content_id = content.id AND l.name = ?)`;
        params.push(language);
      }
      sql += ' LIMIT 20';
      results.movies = db.prepare(sql).all(...params);
    }

    if (type === 'all' || type === 'shows') {
      let sql = `SELECT id, title, type, thumbnail, imdb_rating, release_date FROM content WHERE type = 'series' AND (LOWER(title) LIKE ? OR LOWER(description) LIKE ?)`;
      const params = [`%${q}%`, `%${q}%`];
      if (language) {
        sql += ` AND EXISTS (SELECT 1 FROM content_languages cl JOIN languages l ON l.id = cl.language_id WHERE cl.content_id = content.id AND l.name = ?)`;
        params.push(language);
      }
      sql += ' LIMIT 20';
      results.shows = db.prepare(sql).all(...params);
    }

    if (type === 'all' || type === 'sports') {
      const sports = db.prepare(`
        SELECT se.id, se.sport, se.match_title, se.status, se.thumbnail, t.name AS tournament
        FROM sports_events se LEFT JOIN sports_tournaments t ON t.id = se.tournament_id
        WHERE LOWER(se.match_title) LIKE ? OR LOWER(se.sport) LIKE ? OR LOWER(t.name) LIKE ?
        LIMIT 20
      `).all(`%${q}%`, `%${q}%`, `%${q}%`);
      results.sports = sports;
    }

    if (type === 'all' || type === 'channels') {
      results.channels = db.prepare(`
        SELECT id, name, category, language, logo_url FROM channels
        WHERE LOWER(name) LIKE ? OR LOWER(category) LIKE ?
        LIMIT 20
      `).all(`%${q}%`, `%${q}%`);
    }

    return res.json(successRes({ results }));
  } catch (e) {
    next(e);
  }
}

function getTrending(req, res, next) {
  try {
    const trending = db.prepare(`
      SELECT title FROM content ORDER BY imdb_rating DESC LIMIT 10
    `).all().map(r => r.title);
    return res.json(successRes({ trending }));
  } catch (e) {
    next(e);
  }
}

module.exports = {
  search,
  getTrending,
};
