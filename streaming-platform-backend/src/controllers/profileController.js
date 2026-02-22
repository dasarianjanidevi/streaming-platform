const db = require('../config/database');
const { successRes } = require('../utils/helpers');
const { HTTP_STATUS } = require('../utils/constants');

const MAX_PROFILES = 7;

function create(req, res, next) {
  try {
    const userId = req.user.id;
    const count = db.prepare('SELECT COUNT(*) AS c FROM profiles WHERE user_id = ?').get(userId).c;
    if (count >= MAX_PROFILES) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: `Maximum ${MAX_PROFILES} profiles allowed per account.`,
      });
    }
    const { name, avatar, isKids, ageGroup, contentLanguages } = req.body;
    const existing = db.prepare('SELECT id FROM profiles WHERE user_id = ? AND name = ?').get(userId, name);
    if (existing) {
      return res.status(HTTP_STATUS.CONFLICT).json({
        success: false,
        message: 'A profile with this name already exists.',
      });
    }
    const langs = Array.isArray(contentLanguages) ? contentLanguages.join(',') : (contentLanguages || '');
    const result = db.prepare(
      'INSERT INTO profiles (user_id, name, avatar, is_kids, age_group, content_languages) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(userId, name, avatar || 'avatar_1', isKids ? 1 : 0, ageGroup || null, langs);
    const profile = db.prepare('SELECT id, name, avatar, is_kids AS isKids, age_group AS ageGroup, content_languages AS contentLanguages FROM profiles WHERE id = ?').get(result.lastInsertRowid);
    profile.isKids = Boolean(profile.isKids);
    if (profile.contentLanguages) profile.contentLanguages = profile.contentLanguages.split(',');
    return res.status(201).json(successRes({ profile }, 'Profile created'));
  } catch (e) {
    next(e);
  }
}

function list(req, res, next) {
  try {
    const profiles = db.prepare(
      'SELECT id, name, avatar, is_kids AS isKids, age_group AS ageGroup, content_languages AS contentLanguages FROM profiles WHERE user_id = ?'
    ).all(req.user.id);
    profiles.forEach(p => {
      p.isKids = Boolean(p.isKids);
      if (p.contentLanguages) p.contentLanguages = p.contentLanguages.split(',');
    });
    return res.json(successRes({ profiles }));
  } catch (e) {
    next(e);
  }
}

function selectProfile(req, res, next) {
  try {
    const profileId = parseInt(req.params.id, 10);
    const profile = db.prepare('SELECT id, user_id, name, avatar, is_kids FROM profiles WHERE id = ? AND user_id = ?').get(profileId, req.user.id);
    if (!profile) {
      return res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        message: 'Profile not found.',
      });
    }
    return res.json(successRes({
      selectedProfile: {
        id: profile.id,
        name: profile.name,
        avatar: profile.avatar,
        isKids: Boolean(profile.is_kids),
      },
    }, 'Profile selected'));
  } catch (e) {
    next(e);
  }
}

function updateSettings(req, res, next) {
  try {
    const profileId = parseInt(req.params.id, 10);
    const profile = db.prepare('SELECT id FROM profiles WHERE id = ? AND user_id = ?').get(profileId, req.user.id);
    if (!profile) {
      return res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        message: 'Profile not found.',
      });
    }
    const { name, avatar, isKids, ageGroup, contentLanguages } = req.body;
    const updates = [];
    const params = [];
    if (name !== undefined) { updates.push('name = ?'); params.push(name); }
    if (avatar !== undefined) { updates.push('avatar = ?'); params.push(avatar); }
    if (isKids !== undefined) { updates.push('is_kids = ?'); params.push(isKids ? 1 : 0); }
    if (ageGroup !== undefined) { updates.push('age_group = ?'); params.push(ageGroup); }
    if (contentLanguages !== undefined) {
      updates.push('content_languages = ?');
      params.push(Array.isArray(contentLanguages) ? contentLanguages.join(',') : contentLanguages);
    }
    if (updates.length) {
      params.push(profileId);
      db.prepare(`UPDATE profiles SET ${updates.join(', ')}, updated_at = datetime('now') WHERE id = ?`).run(...params);
    }
    const updated = db.prepare('SELECT id, name, avatar, is_kids AS isKids, age_group AS ageGroup, content_languages AS contentLanguages FROM profiles WHERE id = ?').get(profileId);
    updated.isKids = Boolean(updated.isKids);
    if (updated.contentLanguages) updated.contentLanguages = updated.contentLanguages.split(',');
    return res.json(successRes({ profile: updated }, 'Profile updated'));
  } catch (e) {
    next(e);
  }
}

module.exports = {
  create,
  list,
  selectProfile,
  updateSettings,
};
