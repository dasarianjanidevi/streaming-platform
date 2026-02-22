const db = require('../config/database');
const { successRes } = require('../utils/helpers');
const { HTTP_STATUS } = require('../utils/constants');

function getContentGenres(contentId) {
  const rows = db.prepare(
    'SELECT g.name FROM content_genres cg JOIN genres g ON g.id = cg.genre_id WHERE cg.content_id = ?'
  ).all(contentId);
  return rows.map(r => r.name);
}

function getContentLanguages(contentId) {
  const rows = db.prepare(
    'SELECT l.name, cl.type FROM content_languages cl JOIN languages l ON l.id = cl.language_id WHERE cl.content_id = ?'
  ).all(contentId);
  const audio = rows.filter(r => r.type === 'audio').map(r => r.name);
  const subtitles = rows.filter(r => r.type === 'subtitle').map(r => r.name);
  return { audio, subtitles };
}

function getHome(req, res, next) {
  try {
    const userId = req.userId || null;
    const profileId = req.headers['x-profile-id'] ? parseInt(req.headers['x-profile-id'], 10) : null;

    const sections = [];

    if (userId && profileId) {
      const continueWatching = db.prepare(`
        SELECT wh.content_id AS id, c.title, c.type, c.thumbnail, wh.current_time AS resumePosition, wh.duration,
               wh.episode_id
        FROM watch_history wh
        LEFT JOIN content c ON c.id = wh.content_id
        WHERE wh.user_id = ? AND wh.profile_id = ? AND wh.content_id IS NOT NULL
        ORDER BY wh.last_watched_at DESC LIMIT 10
      `).all(userId, profileId);
      const list = continueWatching.map(row => ({
        id: row.id,
        title: row.title,
        type: row.type,
        thumbnail: row.thumbnail,
        progress: row.duration ? Math.round((row.resumePosition / row.duration) * 100) : 0,
        duration: row.duration,
        resumePosition: row.resumePosition,
      }));
      if (list.length) {
        sections.push({ id: 'continue_watching', title: 'Continue Watching', content: list });
      }
    }

    const liveSports = db.prepare(`
      SELECT id, sport, match_title AS title, status, current_status AS score, thumbnail
      FROM sports_events WHERE status = 'live' LIMIT 5
    `).all();
    if (liveSports.length) {
      sections.push({
        id: 'live_sports',
        title: 'Live Sports',
        content: liveSports.map(s => ({
          id: s.id,
          title: s.title,
          type: 'live_sports',
          sport: s.sport,
          status: s.status,
          score: s.score,
          thumbnail: s.thumbnail,
        })),
      });
    }

    const trending = db.prepare(`
      SELECT id, title, type, thumbnail, imdb_rating FROM content ORDER BY imdb_rating DESC LIMIT 12
    `).all();
    sections.push({
      id: 'trending_now',
      title: 'Trending Now',
      content: trending.map(c => ({
        id: c.id,
        title: c.title,
        type: c.type,
        thumbnail: c.thumbnail,
        imdbRating: c.imdb_rating,
      })),
    });

    return res.json(successRes({ sections }));
  } catch (e) {
    next(e);
  }
}

function getMovies(req, res, next) {
  try {
    const { genre, language, year, free, sort } = req.query;
    let sql = `
      SELECT c.id, c.title, c.release_date AS year, c.duration, c.rating, c.imdb_rating AS imdbRating,
             c.thumbnail, c.is_premium AS isPremium, c.is_hotstar_special AS isHotstarSpecial
      FROM content c
      WHERE c.type = 'movie'
    `;
    const params = [];
    if (genre) {
      sql += ` AND EXISTS (SELECT 1 FROM content_genres cg JOIN genres g ON g.id = cg.genre_id WHERE cg.content_id = c.id AND g.slug = ?)`;
      params.push(genre.toLowerCase());
    }
    if (language) {
      sql += ` AND EXISTS (SELECT 1 FROM content_languages cl JOIN languages l ON l.id = cl.language_id WHERE cl.content_id = c.id AND l.name = ?)`;
      params.push(language);
    }
    if (year) {
      sql += ` AND strftime('%Y', c.release_date) = ?`;
      params.push(String(year));
    }
    if (free === 'true') {
      sql += ` AND c.is_premium = 0`;
    }
    if (sort === 'recent') {
      sql += ` ORDER BY c.release_date DESC`;
    } else if (sort === 'imdb_rating') {
      sql += ` ORDER BY c.imdb_rating DESC`;
    } else {
      sql += ` ORDER BY c.imdb_rating DESC`;
    }
    sql += ` LIMIT 50`;
    const movies = db.prepare(sql).all(...params);
    const result = movies.map(m => {
      m.genres = getContentGenres(m.id);
      m.languages = getContentLanguages(m.id).audio;
      return m;
    });
    return res.json(successRes({ movies: result }));
  } catch (e) {
    next(e);
  }
}

function getShows(req, res, next) {
  try {
    const { genre, language, sort } = req.query;
    let sql = `
      SELECT c.id, c.title, c.release_date AS year, c.rating, c.imdb_rating AS imdbRating,
             c.thumbnail, c.is_premium AS isPremium, c.is_hotstar_special AS isHotstarSpecial,
             (SELECT COUNT(*) FROM seasons s WHERE s.content_id = c.id) AS seasons
      FROM content c
      WHERE c.type = 'series'
    `;
    const params = [];
    if (genre) {
      sql += ` AND EXISTS (SELECT 1 FROM content_genres cg JOIN genres g ON g.id = cg.genre_id WHERE cg.content_id = c.id AND g.slug = ?)`;
      params.push(genre.toLowerCase());
    }
    if (language) {
      sql += ` AND EXISTS (SELECT 1 FROM content_languages cl JOIN languages l ON l.id = cl.language_id WHERE cl.content_id = c.id AND l.name = ?)`;
      params.push(language);
    }
    sql += sort === 'recent' ? ` ORDER BY c.release_date DESC` : ` ORDER BY c.imdb_rating DESC`;
    sql += ` LIMIT 50`;
    const shows = db.prepare(sql).all(...params);
    const result = shows.map(s => {
      s.genres = getContentGenres(s.id);
      s.languages = getContentLanguages(s.id).audio;
      return s;
    });
    return res.json(successRes({ shows: result }));
  } catch (e) {
    next(e);
  }
}

function getSports(req, res, next) {
  try {
    const { sport, tournament, live } = req.query;
    let sql = `SELECT id, sport, match_title AS match, status, start_time AS startTime, venue, thumbnail,
               (SELECT name FROM sports_tournaments WHERE id = sports_events.tournament_id) AS tournament
               FROM sports_events WHERE 1=1`;
    const params = [];
    if (sport) {
      sql += ` AND sport = ?`;
      params.push(sport);
    }
    if (tournament) {
      sql += ` AND tournament_id = (SELECT id FROM sports_tournaments WHERE name LIKE ? LIMIT 1)`;
      params.push(`%${tournament}%`);
    }
    if (live === 'true') {
      sql += ` AND status = 'live'`;
    }
    sql += ` ORDER BY CASE status WHEN 'live' THEN 0 WHEN 'upcoming' THEN 1 ELSE 2 END, start_time DESC LIMIT 50`;
    const sports = db.prepare(sql).all(...params);
    return res.json(successRes({ sports }));
  } catch (e) {
    next(e);
  }
}

function getById(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const content = db.prepare('SELECT * FROM content WHERE id = ?').get(id);
    if (!content) {
      return res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        message: 'Content not found.',
      });
    }
    const result = {
      id: content.id,
      title: content.title,
      type: content.type,
      description: content.description,
      rating: content.rating,
      imdbRating: content.imdb_rating,
      release_date: content.release_date,
      duration: content.duration,
      thumbnail: content.thumbnail,
      poster: content.poster,
      trailer: content.trailer_url,
      isHotstarSpecial: Boolean(content.is_hotstar_special),
      genres: getContentGenres(id),
      cast: db.prepare('SELECT name, role, image_url AS image FROM content_cast WHERE content_id = ?').all(id),
      languages: getContentLanguages(id),
    };
    if (content.type === 'series') {
      result.seasons = db.prepare('SELECT COUNT(*) AS c FROM seasons WHERE content_id = ?').get(id).c;
    }
    return res.json(successRes({ content: result }));
  } catch (e) {
    next(e);
  }
}

function getSeasons(req, res, next) {
  try {
    const contentId = parseInt(req.params.id, 10);
    const content = db.prepare('SELECT id, type FROM content WHERE id = ?').get(contentId);
    if (!content || content.type !== 'series') {
      return res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        message: 'Show not found or not a series.',
      });
    }
    const seasons = db.prepare(
      'SELECT id, season_number AS seasonNumber, year, episode_count AS episodes, description FROM seasons WHERE content_id = ? ORDER BY season_number'
    ).all(contentId);
    return res.json(successRes({ seasons }));
  } catch (e) {
    next(e);
  }
}

function getEpisodes(req, res, next) {
  try {
    const seasonId = parseInt(req.params.seasonId, 10);
    const season = db.prepare('SELECT id, content_id FROM seasons WHERE id = ?').get(seasonId);
    if (!season) {
      return res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        message: 'Season not found.',
      });
    }
    const episodes = db.prepare(
      'SELECT id, episode_number AS episodeNumber, title, description, duration, air_date AS airDate, thumbnail FROM episodes WHERE season_id = ? ORDER BY episode_number'
    ).all(seasonId);
    return res.json(successRes({ episodes }));
  } catch (e) {
    next(e);
  }
}

module.exports = {
  getHome,
  getMovies,
  getShows,
  getSports,
  getById,
  getSeasons,
  getEpisodes,
  getContentGenres,
  getContentLanguages,
};
