const CONTENT_TYPES = {
  MOVIE: 'movie',
  SERIES: 'series',
  SPORTS: 'sports',
  DOCUMENTARY: 'documentary',
  LIVE_SPORTS: 'live_sports',
};

const SUBSCRIPTION_TIERS = {
  FREE: 'Free',
  MOBILE: 'Mobile',
  SUPER: 'Super',
  PREMIUM: 'Premium',
};

const PROFILE_TYPES = {
  ADULT: 'adult',
  KIDS: 'kids',
};

const MATCH_STATUS = {
  UPCOMING: 'upcoming',
  LIVE: 'live',
  COMPLETED: 'completed',
};

const DEVICE_LIMITS = {
  Free: 0,
  Mobile: 1,
  Super: 2,
  Premium: 4,
};

const HTTP_STATUS = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  GONE: 410,
  TOO_MANY_REQUESTS: 429,
  UNAVAILABLE_LEGAL: 451,
  INTERNAL_ERROR: 500,
};

module.exports = {
  CONTENT_TYPES,
  SUBSCRIPTION_TIERS,
  PROFILE_TYPES,
  MATCH_STATUS,
  DEVICE_LIMITS,
  HTTP_STATUS,
};
