const db = require('../config/database');
const { successRes } = require('../utils/helpers');
const { HTTP_STATUS } = require('../utils/constants');
const { generateDrmToken } = require('../utils/drm');
const { deviceLimit, cleanupStaleStreams } = require('../middleware/deviceLimit');

function getStream(req, res, next) {
  try {
    const contentId = parseInt(req.params.contentId || req.query.contentId, 10);
    const episodeId = req.query.episode ? parseInt(req.query.episode, 10) : null;
    const quality = req.query.quality || 'auto';
    const language = req.query.language || 'English';

    let content = db.prepare('SELECT id, type, duration, title FROM content WHERE id = ?').get(contentId);
    let duration = content ? content.duration : 0;
    let videoUrl = `https://stream.example.com/vod/${contentId}`;

    if (content && content.type === 'series' && episodeId) {
      const ep = db.prepare('SELECT id, duration FROM episodes WHERE id = ?').get(episodeId);
      if (ep) {
        duration = ep.duration;
        videoUrl = `https://stream.example.com/vod/${contentId}/episode/${episodeId}`;
      }
    }

    if (!content) {
      return res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        message: 'Content not found.',
      });
    }

    const deviceId = req.deviceId || req.headers['x-device-id'] || 'web';
    const deviceType = req.headers['x-device-type'] || 'web';
    cleanupStaleStreams();
    db.prepare(
      'INSERT OR REPLACE INTO active_streams (user_id, device_id, content_id, episode_id, last_heartbeat) VALUES (?, ?, ?, ?, datetime("now"))'
    ).run(req.user.id, deviceId, contentId, episodeId);
    db.prepare(
      'INSERT INTO devices (user_id, device_id, device_type, last_active) VALUES (?, ?, ?, datetime("now")) ON CONFLICT(user_id, device_id) DO UPDATE SET last_active = datetime("now"), device_type = excluded.device_type'
    ).run(req.user.id, deviceId, deviceType);

    const audioTracks = db.prepare(`
      SELECT l.name AS language FROM content_languages cl JOIN languages l ON l.id = cl.language_id
      WHERE cl.content_id = ? AND cl.type = 'audio'
    `).all(contentId).map(r => ({
      language: r.language,
      url: `https://stream.example.com/audio/${contentId}/${r.language.toLowerCase()}`,
    }));

    const subtitles = db.prepare(`
      SELECT l.name AS language FROM content_languages cl JOIN languages l ON l.id = cl.language_id
      WHERE cl.content_id = ? AND cl.type = 'subtitle'
    `).all(contentId).map(r => ({
      language: r.language,
      url: `https://stream.example.com/subs/${contentId}/${r.language.toLowerCase()}.vtt`,
    }));

    const drmToken = generateDrmToken(req.user.id, contentId);

    return res.json(successRes({
      stream: {
        videoUrl,
        quality: quality === '4k' ? '4K' : quality === 'high' ? '1080p' : quality === 'medium' ? '720p' : '480p',
        audioTracks: audioTracks.length ? audioTracks : [{ language: 'English', url: videoUrl }],
        subtitles,
        drmToken,
        duration: duration ? duration * 60 : 0,
      },
    }));
  } catch (e) {
    next(e);
  }
}

function heartbeat(req, res, next) {
  try {
    const { contentId, episodeId, currentTime, duration, quality, device } = req.body;
    const deviceId = (device && device.id) || req.headers['x-device-id'] || 'unknown';

    if (!contentId) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: 'contentId is required.',
      });
    }

    db.prepare(
      'UPDATE active_streams SET content_id = ?, episode_id = ?, last_heartbeat = datetime("now") WHERE user_id = ? AND device_id = ?'
    ).run(contentId, episodeId || null, req.user.id, deviceId);

    const profileId = req.headers['x-profile-id'] ? parseInt(req.headers['x-profile-id'], 10) : null;
    if (profileId) {
      const existing = db.prepare(
        'SELECT id FROM watch_history WHERE user_id = ? AND profile_id = ? AND content_id = ? AND (episode_id = ? OR (episode_id IS NULL AND ? IS NULL))'
      ).get(req.user.id, profileId, contentId, episodeId || null, episodeId);
      if (existing) {
        db.prepare(
          'UPDATE watch_history SET current_time = ?, duration = ?, device_id = ?, device_type = ?, last_watched_at = datetime("now") WHERE id = ?'
        ).run(currentTime || 0, duration || 0, deviceId, device && device.type || 'web', existing.id);
      } else {
        db.prepare(
          'INSERT INTO watch_history (user_id, profile_id, content_id, episode_id, current_time, duration, device_id, device_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        ).run(req.user.id, profileId, contentId, episodeId || null, currentTime || 0, duration || 0, deviceId, device && device.type || 'web');
      }
    }

    return res.json(successRes({ saved: true }, 'Progress saved'));
  } catch (e) {
    next(e);
  }
}

module.exports = {
  getStream,
  heartbeat,
};
