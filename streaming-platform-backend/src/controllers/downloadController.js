const db = require('../config/database');
const { successRes } = require('../utils/helpers');
const { HTTP_STATUS } = require('../utils/constants');

function requestDownload(req, res, next) {
  try {
    const { contentId, quality, language } = req.body;
    if (!contentId) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: 'contentId is required.',
      });
    }
    const content = db.prepare('SELECT id, title FROM content WHERE id = ?').get(contentId);
    if (!content) {
      return res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        message: 'Content not found.',
      });
    }
    const downloadUrl = `https://download.example.com/${contentId}?quality=${quality || 'medium'}&language=${language || 'Hindi'}`;
    return res.status(202).json(successRes({
      downloadId: `dl_${contentId}_${Date.now()}`,
      contentId,
      title: content.title,
      downloadUrl,
      status: 'queued',
    }, 'Download requested'));
  } catch (e) {
    next(e);
  }
}

function getDownloads(req, res, next) {
  try {
    const downloads = [
      { id: 'dl_1', contentId: 1, title: 'Avengers: Endgame', status: 'completed', progress: 100 },
    ];
    return res.json(successRes({ downloads }));
  } catch (e) {
    next(e);
  }
}

module.exports = {
  requestDownload,
  getDownloads,
};
