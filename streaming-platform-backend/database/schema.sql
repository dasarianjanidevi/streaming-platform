-- Streaming Platform Database Schema
-- Design: Users, Profiles, Content (Movies/Shows/Sports), Subscriptions, Watch History, Watchlist, Channels, Languages, Genres

-- ============ LANGUAGES ============
CREATE TABLE IF NOT EXISTS languages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL
);

-- ============ GENRES ============
CREATE TABLE IF NOT EXISTS genres (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL
);

-- ============ SUBSCRIPTION PLANS ============
CREATE TABLE IF NOT EXISTS subscription_plans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  price INTEGER NOT NULL,
  currency TEXT DEFAULT 'INR',
  duration TEXT NOT NULL,
  max_devices INTEGER NOT NULL DEFAULT 1,
  max_quality TEXT DEFAULT 'HD',
  downloads_allowed INTEGER DEFAULT 0,
  features_json TEXT,
  limitations_json TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- ============ USERS ============
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  phone TEXT,
  country TEXT DEFAULT 'IN',
  subscription_plan_id INTEGER REFERENCES subscription_plans(id),
  subscription_expiry TEXT,
  preferred_languages TEXT,
  content_preferences TEXT,
  is_verified INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- ============ PROFILES ============
CREATE TABLE IF NOT EXISTS profiles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  avatar TEXT NOT NULL DEFAULT 'avatar_1',
  is_kids INTEGER DEFAULT 0,
  age_group TEXT,
  content_languages TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  UNIQUE(user_id, name)
);

-- ============ DEVICES ============
CREATE TABLE IF NOT EXISTS devices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device_id TEXT NOT NULL,
  device_type TEXT,
  device_name TEXT,
  last_active TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE(user_id, device_id)
);

-- ============ ACTIVE STREAMS (for device limit) ============
CREATE TABLE IF NOT EXISTS active_streams (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device_id TEXT NOT NULL,
  content_id INTEGER,
  episode_id INTEGER,
  started_at TEXT DEFAULT (datetime('now')),
  last_heartbeat TEXT DEFAULT (datetime('now'))
);

-- ============ CONTENT (base for movies, shows, documentaries) ============
CREATE TABLE IF NOT EXISTS content (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  slug TEXT,
  type TEXT NOT NULL CHECK(type IN ('movie', 'series', 'documentary')),
  description TEXT,
  rating TEXT,
  imdb_rating REAL,
  release_date TEXT,
  duration INTEGER,
  thumbnail TEXT,
  poster TEXT,
  trailer_url TEXT,
  is_premium INTEGER DEFAULT 1,
  is_hotstar_special INTEGER DEFAULT 0,
  allowed_countries TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- ============ CONTENT_GENRES (many-to-many) ============
CREATE TABLE IF NOT EXISTS content_genres (
  content_id INTEGER REFERENCES content(id) ON DELETE CASCADE,
  genre_id INTEGER REFERENCES genres(id) ON DELETE CASCADE,
  PRIMARY KEY (content_id, genre_id)
);

-- ============ CONTENT_LANGUAGES (audio/subtitles) ============
CREATE TABLE IF NOT EXISTS content_languages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  content_id INTEGER NOT NULL REFERENCES content(id) ON DELETE CASCADE,
  language_id INTEGER NOT NULL REFERENCES languages(id),
  type TEXT NOT NULL CHECK(type IN ('audio', 'subtitle')),
  UNIQUE(content_id, language_id, type)
);

-- ============ CONTENT_CAST ============
CREATE TABLE IF NOT EXISTS content_cast (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  content_id INTEGER NOT NULL REFERENCES content(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  role TEXT,
  image_url TEXT
);

-- ============ SERIES & SEASONS ============
CREATE TABLE IF NOT EXISTS seasons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  content_id INTEGER NOT NULL REFERENCES content(id) ON DELETE CASCADE,
  season_number INTEGER NOT NULL,
  year INTEGER,
  description TEXT,
  episode_count INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE(content_id, season_number)
);

-- ============ EPISODES ============
CREATE TABLE IF NOT EXISTS episodes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  season_id INTEGER NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
  episode_number INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  duration INTEGER,
  air_date TEXT,
  thumbnail TEXT,
  stream_url_placeholder TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE(season_id, episode_number)
);

-- ============ SPORTS TOURNAMENTS ============
CREATE TABLE IF NOT EXISTS sports_tournaments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  sport TEXT NOT NULL,
  year INTEGER,
  created_at TEXT DEFAULT (datetime('now'))
);

-- ============ SPORTS EVENTS / MATCHES ============
CREATE TABLE IF NOT EXISTS sports_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tournament_id INTEGER REFERENCES sports_tournaments(id),
  sport TEXT NOT NULL,
  match_title TEXT NOT NULL,
  team1_name TEXT,
  team2_name TEXT,
  venue TEXT,
  start_time TEXT,
  end_time TEXT,
  status TEXT NOT NULL DEFAULT 'upcoming' CHECK(status IN ('upcoming', 'live', 'completed')),
  score_team1 TEXT,
  score_team2 TEXT,
  current_status TEXT,
  stream_url_placeholder TEXT,
  thumbnail TEXT,
  allowed_countries TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- ============ SPORTS SCORECARD (simplified) ============
CREATE TABLE IF NOT EXISTS sports_scorecard (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id INTEGER NOT NULL REFERENCES sports_events(id) ON DELETE CASCADE,
  team1_score TEXT,
  team1_overs TEXT,
  team1_run_rate TEXT,
  team2_score TEXT,
  team2_overs TEXT,
  team2_run_rate TEXT,
  current_batsmen_json TEXT,
  current_bowler_json TEXT,
  recent_overs_json TEXT,
  updated_at TEXT DEFAULT (datetime('now')),
  UNIQUE(event_id)
);

-- ============ CHANNELS ============
CREATE TABLE IF NOT EXISTS channels (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT,
  language TEXT,
  stream_url_placeholder TEXT,
  logo_url TEXT,
  is_premium INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);

-- ============ CHANNEL EPG (Program Guide) ============
CREATE TABLE IF NOT EXISTS channel_epg (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  channel_id INTEGER NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
  program_title TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  description TEXT,
  program_date TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

-- ============ WATCH HISTORY ============
CREATE TABLE IF NOT EXISTS watch_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content_id INTEGER REFERENCES content(id) ON DELETE SET NULL,
  episode_id INTEGER REFERENCES episodes(id) ON DELETE SET NULL,
  sports_event_id INTEGER REFERENCES sports_events(id) ON DELETE SET NULL,
  current_time INTEGER DEFAULT 0,
  duration INTEGER DEFAULT 0,
  device_id TEXT,
  device_type TEXT,
  last_watched_at TEXT DEFAULT (datetime('now')),
  CHECK((content_id IS NOT NULL AND sports_event_id IS NULL) OR (content_id IS NULL AND sports_event_id IS NOT NULL))
);

-- ============ WATCHLIST ============
CREATE TABLE IF NOT EXISTS watchlist (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content_id INTEGER REFERENCES content(id) ON DELETE CASCADE,
  sports_event_id INTEGER REFERENCES sports_events(id) ON DELETE CASCADE,
  content_type TEXT NOT NULL CHECK(content_type IN ('movie', 'series', 'sports', 'documentary')),
  added_at TEXT DEFAULT (datetime('now')),
  CHECK((content_id IS NOT NULL AND sports_event_id IS NULL) OR (content_id IS NULL AND sports_event_id IS NOT NULL))
);

-- ============ PAYMENTS (subscription history) ============
CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_id INTEGER NOT NULL REFERENCES subscription_plans(id),
  amount INTEGER NOT NULL,
  currency TEXT DEFAULT 'INR',
  status TEXT DEFAULT 'completed',
  payment_method TEXT,
  transaction_id TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- ============ OTP (for mobile login) ============
CREATE TABLE IF NOT EXISTS otp_verification (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  phone TEXT NOT NULL,
  otp_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  verified INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

-- ============ INDEXES ============
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_devices_user_id ON devices(user_id);
CREATE INDEX IF NOT EXISTS idx_content_type ON content(type);
CREATE INDEX IF NOT EXISTS idx_content_release ON content(release_date);
CREATE INDEX IF NOT EXISTS idx_seasons_content ON seasons(content_id);
CREATE INDEX IF NOT EXISTS idx_episodes_season ON episodes(season_id);
CREATE INDEX IF NOT EXISTS idx_sports_events_status ON sports_events(status);
CREATE INDEX IF NOT EXISTS idx_sports_events_sport ON sports_events(sport);
CREATE INDEX IF NOT EXISTS idx_watch_history_user ON watch_history(user_id);
CREATE INDEX IF NOT EXISTS idx_watch_history_profile ON watch_history(profile_id);
CREATE INDEX IF NOT EXISTS idx_watchlist_user ON watchlist(user_id);
CREATE INDEX IF NOT EXISTS idx_channel_epg_channel_date ON channel_epg(channel_id, program_date);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_active_streams_user ON active_streams(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_watchlist_content ON watchlist(user_id, profile_id, content_id) WHERE content_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_watchlist_sports ON watchlist(user_id, profile_id, sports_event_id) WHERE sports_event_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_watch_history_vod ON watch_history(user_id, profile_id, content_id, episode_id) WHERE content_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_watch_history_sports ON watch_history(user_id, profile_id, sports_event_id) WHERE sports_event_id IS NOT NULL;
