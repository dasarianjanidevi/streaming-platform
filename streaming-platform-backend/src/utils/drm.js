const { v4: uuidv4 } = require('uuid');

function generateDrmToken(userId, contentId, expiryMinutes = 60) {
  const payload = {
    userId,
    contentId,
    exp: Math.floor(Date.now() / 1000) + expiryMinutes * 60,
    jti: uuidv4(),
  };
  return Buffer.from(JSON.stringify(payload)).toString('base64url');
}

function validateDrmToken(token) {
  try {
    const decoded = JSON.parse(Buffer.from(token, 'base64url').toString());
    if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

module.exports = {
  generateDrmToken,
  validateDrmToken,
};
