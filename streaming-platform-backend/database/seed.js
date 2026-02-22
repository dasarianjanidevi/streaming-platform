require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('../src/config/database');

const SALT_ROUNDS = 10;

function run() {
  const insert = db.prepare.bind(db);
  const runStmt = (stmt, ...params) => stmt.run(...params);

  // Clear existing data (order matters for FK)
  const tables = [
    'otp_verification', 'payments', 'watchlist', 'watch_history', 'channel_epg', 'active_streams',
    'devices', 'sports_scorecard', 'sports_events', 'sports_tournaments', 'episodes', 'seasons',
    'content_cast', 'content_languages', 'content_genres', 'content', 'profiles', 'users',
    'channels', 'subscription_plans', 'genres', 'languages'
  ];
  tables.forEach(t => {
    try { db.exec(`DELETE FROM ${t}`); } catch (e) { /* ignore */ }
  });

  // Languages (explicit ids for content_languages references)
  const langData = [
    [1, 'en', 'English'], [2, 'hi', 'Hindi'], [3, 'ta', 'Tamil'], [4, 'te', 'Telugu'], [5, 'ml', 'Malayalam'],
    [6, 'bn', 'Bengali'], [7, 'mr', 'Marathi'], [8, 'kn', 'Kannada'], [9, 'ar', 'Arabic'], [10, 'es', 'Spanish']
  ];
  const insLang = db.prepare('INSERT INTO languages (id, code, name) VALUES (?, ?, ?)');
  langData.forEach(([id, code, name]) => insLang.run(id, code, name));

  // Genres (explicit ids for content_genres references)
  const genreData = [
    [1, 'Action', 'action'], [2, 'Comedy', 'comedy'], [3, 'Drama', 'drama'], [4, 'Thriller', 'thriller'],
    [5, 'Sci-Fi', 'sci-fi'], [6, 'Adventure', 'adventure'], [7, 'Romance', 'romance'], [8, 'Horror', 'horror'],
    [9, 'Documentary', 'documentary'], [10, 'Sports', 'sports'], [11, 'Crime', 'crime'], [12, 'Animation', 'animation']
  ];
  const insGenre = db.prepare('INSERT INTO genres (id, name, slug) VALUES (?, ?, ?)');
  genreData.forEach(([id, name, slug]) => insGenre.run(id, name, slug));

  // Subscription plans
  const planLimits = [
    { devices: 0, quality: 'SD', downloads: 0 },
    { devices: 1, quality: 'HD', downloads: 0 },
    { devices: 2, quality: 'Full HD', downloads: 25 },
    { devices: 4, quality: '4K', downloads: 100 }
  ];
  const plans = [
    ['Free', 'free', 0, 'monthly', '["Ad-supported","Limited content"]', JSON.stringify(planLimits[0])],
    ['Mobile', 'mobile', 149, 'monthly', '["1 mobile device","HD streaming","Ads on some content"]', JSON.stringify(planLimits[1])],
    ['Super', 'super', 899, 'yearly', '["2 devices","Full HD","All content","Live sports"]', JSON.stringify(planLimits[2])],
    ['Premium', 'premium', 1499, 'yearly', '["4 devices","4K","All content","Downloads","No ads"]', JSON.stringify(planLimits[3])]
  ];
  const insPlan = db.prepare(
    'INSERT INTO subscription_plans (id, name, slug, price, duration, features_json, limitations_json, max_devices, max_quality, downloads_allowed) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  plans.forEach((p, i) => insPlan.run(i + 1, p[0], p[1], p[2], p[3], p[4], p[5], planLimits[i].devices || 1, planLimits[i].quality, planLimits[i].downloads));

  // Test user (password: password123)
  const hash = bcrypt.hashSync('password123', SALT_ROUNDS);
  const expiry = new Date();
  expiry.setFullYear(expiry.getFullYear() + 1);
  const userResult = db.prepare(
    `INSERT INTO users (name, email, password_hash, phone, country, subscription_plan_id, subscription_expiry, preferred_languages, is_verified)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run('John Doe', 'john@example.com', hash, '+919876543210', 'IN', 4, expiry.toISOString().slice(0, 10), 'English,Hindi', 1);
  const userId = userResult.lastInsertRowid;

  // Profile for test user
  const profileResult = db.prepare(
    'INSERT INTO profiles (user_id, name, avatar, is_kids, content_languages) VALUES (?, ?, ?, ?, ?)'
  ).run(userId, 'John', 'avatar_1', 0, 'English,Hindi');
  const profileId = profileResult.lastInsertRowid;

  // Content - Movies (using picsum.photos for working placeholder images)
  const img = (seed, w = 400, h = 225) => `https://picsum.photos/seed/${seed}/${w}/${h}`;
  const movies = [
    ['Avengers: Endgame', 'avengers-endgame', 'movie', 'The culmination of the Marvel Cinematic Universe.', 'U/A', 8.4, '2019-04-26', 181, img('avengers1'), img('avengers1', 800, 450), 'https://example.com/trailer_avengers', 1, 0, 'IN,US'],
    ['Drishyam 2', 'drishyam-2', 'movie', 'Sequel to the thriller Drishyam.', 'U/A', 8.2, '2022-11-18', 152, img('drishyam2'), img('drishyam2', 800, 450), null, 1, 1, 'IN'],
    ['RRR', 'rrr', 'movie', 'Epic action drama set in British India.', 'U/A', 8.0, '2022-03-25', 182, img('rrr3'), img('rrr3', 800, 450), null, 1, 1, 'IN,US'],
    ['The Mandalorian', 'the-mandalorian', 'series', 'A lone gunfighter makes his way through the outer reaches of the galaxy.', 'U/A 13+', 8.7, '2019-11-12', null, img('mando4'), img('mando4', 800, 450), 'https://example.com/trailer_mando', 1, 1, 'IN,US'],
    ['Sacred Games', 'sacred-games', 'series', 'A Mumbai police officer is drawn into a complex conspiracy.', 'A', 8.6, '2018-07-06', null, img('sacred5'), img('sacred5', 800, 450), null, 1, 1, 'IN'],
  ];
  const insContent = db.prepare(
    `INSERT INTO content (id, title, slug, type, description, rating, imdb_rating, release_date, duration, thumbnail, poster, trailer_url, is_premium, is_hotstar_special, allowed_countries)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  movies.forEach((m, i) => insContent.run(i + 1, ...m));

  // Content genres (content 1-3 movies, 4-5 series)
  const contentGenres = [
    [1, 1], [1, 3], [1, 5], [2, 4], [2, 3], [3, 1], [3, 3], [4, 5], [4, 1], [4, 6], [5, 4], [5, 3], [5, 11]
  ];
  const insCG = db.prepare('INSERT INTO content_genres (content_id, genre_id) VALUES (?, ?)');
  contentGenres.forEach(([c, g]) => insCG.run(c, g));

  // Content languages: 1=English, 2=Hindi, 3=Tamil, 4=Telugu, 5=Malayalam, 9=Arabic
  const contentLangs = [
    [1, 1, 'audio'], [1, 2, 'audio'], [1, 1, 'subtitle'], [1, 2, 'subtitle'], [1, 9, 'subtitle'],
    [2, 2, 'audio'], [2, 5, 'audio'], [2, 4, 'audio'], [2, 2, 'subtitle'], [2, 1, 'subtitle'],
    [3, 4, 'audio'], [3, 2, 'audio'], [3, 3, 'audio'], [3, 1, 'subtitle'], [4, 1, 'audio'], [4, 2, 'audio'], [4, 3, 'audio'], [4, 4, 'audio'], [4, 1, 'subtitle'], [4, 2, 'subtitle'], [4, 9, 'subtitle'],
    [5, 2, 'audio'], [5, 1, 'audio'], [5, 1, 'subtitle'], [5, 2, 'subtitle']
  ];
  const insCL = db.prepare('INSERT INTO content_languages (content_id, language_id, type) VALUES (?, ?, ?)');
  contentLangs.forEach(([c, l, t]) => insCL.run(c, l, t));

  // Cast
  const cast = [
    [1, 'Robert Downey Jr.', 'Tony Stark / Iron Man', null],
    [1, 'Chris Evans', 'Steve Rogers / Captain America', null],
    [4, 'Pedro Pascal', 'Din Djarin', null],
    [5, 'Saif Ali Khan', 'Sartaj Singh', null],
  ];
  const insCast = db.prepare('INSERT INTO content_cast (content_id, name, role, image_url) VALUES (?, ?, ?, ?)');
  cast.forEach(c => insCast.run(...c));

  // Seasons for series (content_id 4 = Mandalorian, 5 = Sacred Games)
  const seasons = [
    [4, 1, 2019, 'Season 1 of The Mandalorian', 8],
    [4, 2, 2020, 'Season 2', 8],
    [4, 3, 2023, 'Season 3', 8],
    [5, 1, 2018, 'Season 1', 8],
    [5, 2, 2019, 'Season 2', 8]
  ];
  const insSeason = db.prepare('INSERT INTO seasons (id, content_id, season_number, year, description, episode_count) VALUES (?, ?, ?, ?, ?, ?)');
  seasons.forEach((s, i) => insSeason.run(i + 1, ...s));

  // Episodes (explicit id 1 for watch_history)
  const episodes = [
    [1, 1, 1, 'Chapter 1: The Mandalorian', 'The Mandalorian is hired for a bounty.', 39, '2019-11-12', img('mando-ep1')],
    [2, 1, 2, 'Chapter 2: The Child', 'The Mandalorian protects the Child.', 32, '2019-11-15', img('mando-ep2')],
    [3, 1, 3, 'Chapter 3: The Sin', 'He returns to retrieve the asset.', 38, '2019-11-22', img('mando-ep3')],
  ];
  const insEp = db.prepare('INSERT INTO episodes (id, season_id, episode_number, title, description, duration, air_date, thumbnail) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  episodes.forEach(e => insEp.run(...e));

  // Sports tournaments (explicit ids for event references)
  db.prepare('INSERT INTO sports_tournaments (id, name, sport, year) VALUES (?, ?, ?, ?)').run(1, 'IPL 2024', 'Cricket', 2024);
  db.prepare('INSERT INTO sports_tournaments (id, name, sport, year) VALUES (?, ?, ?, ?)').run(2, 'Asia Cup 2024', 'Cricket', 2024);
  db.prepare('INSERT INTO sports_tournaments (id, name, sport, year) VALUES (?, ?, ?, ?)').run(3, 'ISL 2023-24', 'Football', 2024);
  db.prepare('INSERT INTO sports_tournaments (id, name, sport, year) VALUES (?, ?, ?, ?)').run(4, 'Pro Kabaddi 2024', 'Kabaddi', 2024);

  // Sports events (India vs Pakistan uses cricket stadium image from Unsplash)
  const indiaVsPakThumb = 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?w=400&h=225&fit=crop';
  const events = [
    [1, 'Cricket', 'MI vs CSK', 'Mumbai Indians', 'Chennai Super Kings', 'Wankhede Stadium, Mumbai', '2024-03-22T19:30:00+05:30', null, 'upcoming', null, null, null, img('ipl1'), 'IN'],
    [2, 'Cricket', 'India vs Pakistan', 'India', 'Pakistan', 'Dubai', '2024-09-15T19:30:00+05:30', null, 'live', '234', '198', 'IND 234/4 (35.2 overs)', indiaVsPakThumb, 'IN'],
    [3, 'Football', 'Mumbai City vs Bengaluru', 'Mumbai City FC', 'Bengaluru FC', 'Mumbai', '2024-02-20T19:30:00+05:30', null, 'completed', '2', '1', 'FT', img('isl3'), 'IN'],
  ];
  const insEvent = db.prepare(
    `INSERT INTO sports_events (id, tournament_id, sport, match_title, team1_name, team2_name, venue, start_time, end_time, status, score_team1, score_team2, current_status, thumbnail, allowed_countries)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  events.forEach((e, i) => insEvent.run(i + 1, ...e));

  // Scorecard for live match (event 2)
  db.prepare(
    `INSERT INTO sports_scorecard (event_id, team1_score, team1_overs, team1_run_rate, team2_score, team2_overs, team2_run_rate, current_batsmen_json, current_bowler_json, recent_overs_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(2, '234/4', '35.2', '6.63', 'Yet to bat', null, null, '[{"name":"Kohli","runs":45},{"name":"Rahul","runs":62}]', '{"name":"Shaheen","wickets":2}', '[["35.2","1"],["35.1","4"]]');

  // Channels (explicit id for EPG reference)
  const channels = [
    [1, 'Star Sports 1', 'Sports', 'English', 'https://example.com/ss1_stream', img('ch1', 128, 128), 1],
    [2, 'Star Sports Hindi', 'Sports', 'Hindi', 'https://example.com/ss_hindi_stream', img('ch2', 128, 128), 1],
    [3, 'Star Plus', 'Entertainment', 'Hindi', 'https://example.com/starplus_stream', img('ch3', 128, 128), 1],
    [4, 'Disney+ Hotstar', 'Entertainment', 'Multi', 'https://example.com/hotstar_stream', img('ch4', 128, 128), 1],
  ];
  const insChannel = db.prepare('INSERT INTO channels (id, name, category, language, stream_url_placeholder, logo_url, is_premium) VALUES (?, ?, ?, ?, ?, ?, ?)');
  channels.forEach(c => insChannel.run(...c));

  // EPG for channel 1
  const epg = [
    [1, 'Morning Sports News', '06:00', '07:00', 'Latest sports updates', '2024-03-22'],
    [1, 'Live Cricket: India vs Australia', '14:00', '23:00', 'Live match', '2024-03-22'],
  ];
  const insEpg = db.prepare('INSERT INTO channel_epg (channel_id, program_title, start_time, end_time, description, program_date) VALUES (?, ?, ?, ?, ?, ?)');
  epg.forEach(e => insEpg.run(...e));

  // Sample watch history (content_id 1 = first movie, 4 = first series; episode 1 = first ep)
  db.prepare(
    'INSERT INTO watch_history (user_id, profile_id, content_id, episode_id, current_time, duration, device_type, last_watched_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(userId, profileId, 1, null, 8100, 10860, 'web', new Date().toISOString());

  db.prepare(
    'INSERT INTO watch_history (user_id, profile_id, content_id, episode_id, current_time, duration, device_type, last_watched_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(userId, profileId, 4, 1, 1200, 2340, 'web', new Date().toISOString());

  // Watchlist
  db.prepare('INSERT INTO watchlist (user_id, profile_id, content_id, content_type) VALUES (?, ?, ?, ?)').run(userId, profileId, 2, 'movie');
  db.prepare('INSERT INTO watchlist (user_id, profile_id, content_id, content_type) VALUES (?, ?, ?, ?)').run(userId, profileId, 4, 'series');
  db.prepare('INSERT INTO watchlist (user_id, profile_id, sports_event_id, content_type) VALUES (?, ?, ?, ?)').run(userId, profileId, 1, 'sports');

  console.log('Seed data inserted successfully.');
  console.log('Test user: john@example.com / password123');
}

run();
db.close();
