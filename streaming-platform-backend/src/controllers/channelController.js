const db = require('../config/database');
const { successRes } = require('../utils/helpers');
const { HTTP_STATUS } = require('../utils/constants');

function getChannels(req, res, next) {
  try {
    const channels = db.prepare(`
      SELECT id, name, category, language, stream_url_placeholder AS streamUrl, logo_url AS logo, is_premium AS isPremium,
             (SELECT program_title FROM channel_epg WHERE channel_id = channels.id AND program_date = date('now') AND time('now') BETWEEN start_time AND end_time LIMIT 1) AS current_program_title,
             (SELECT start_time FROM channel_epg WHERE channel_id = channels.id AND program_date = date('now') ORDER BY start_time DESC LIMIT 1) AS current_program_start,
             (SELECT end_time FROM channel_epg WHERE channel_id = channels.id AND program_date = date('now') ORDER BY start_time DESC LIMIT 1) AS current_program_end
      FROM channels
    `).all();
    const result = channels.map(c => ({
      id: c.id,
      name: c.name,
      category: c.category,
      language: c.language,
      streamUrl: c.streamUrl,
      isPremium: Boolean(c.isPremium),
      currentProgram: c.current_program_title ? {
        title: c.current_program_title,
        startTime: c.current_program_start,
        endTime: c.current_program_end,
      } : null,
    }));
    return res.json(successRes({ channels: result }));
  } catch (e) {
    next(e);
  }
}

function getEpg(req, res, next) {
  try {
    const channelId = parseInt(req.params.id, 10);
    const date = req.query.date || new Date().toISOString().slice(0, 10);
    const channel = db.prepare('SELECT id, name FROM channels WHERE id = ?').get(channelId);
    if (!channel) {
      return res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        message: 'Channel not found.',
      });
    }
    const programs = db.prepare(`
      SELECT program_title AS title, start_time AS startTime, end_time AS endTime, description
      FROM channel_epg WHERE channel_id = ? AND program_date = ?
      ORDER BY start_time
    `).all(channelId, date);
    return res.json(successRes({
      channel: channel.name,
      date,
      programs,
    }));
  } catch (e) {
    next(e);
  }
}

module.exports = {
  getChannels,
  getEpg,
};
