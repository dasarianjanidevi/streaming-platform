# Database Design Decisions

## Overview

The schema supports a streaming platform with users, profiles, VOD content (movies, series), live sports, live channels, watch history, watchlist, subscriptions, and device management.

## Entity Relationship Summary

- **Users** have one subscription plan and optional expiry; they own **Profiles** (max 7 per user, enforced in app).
- **Content** is movies, series, or documentaries; linked to **Genres** (many-to-many) and **Languages** (audio/subtitle via **content_languages**).
- **Seasons** and **Episodes** belong to series content.
- **Sports events** belong to **Tournaments**; optional **sports_scorecard** for live scorecard data.
- **Channels** have **channel_epg** for program guide.
- **Watch history** stores one row per (user, profile, content or sports_event) for resume position.
- **Watchlist** stores saved content or sports events per profile; partial unique indexes prevent duplicates.
- **Devices** and **active_streams** support device-limit enforcement; **payments** record subscription upgrades.

## Design Decisions

1. **Content vs Sports**  
   VOD is in `content`; live sports in `sports_events`. Watch history and watchlist support both via nullable `content_id`/`episode_id` or `sports_event_id` with CHECK constraints.

2. **Multi-language**  
   `content_languages` has type `audio` or `subtitle`. Regional availability uses `allowed_countries` (comma-separated) on content and sports_events.

3. **Profile limit**  
   Max 7 profiles per user is enforced in application code (profileController) because SQLite CHECK cannot reference a subquery on the same table.

4. **Device and stream limit**  
   `subscription_plans.max_devices`; `active_streams` tracks current streams; heartbeats update `last_heartbeat`. Stale streams are removed after a timeout (e.g. 5 minutes) so device count is accurate.

5. **Unique constraints**  
   - Watchlist: partial unique indexes on `(user_id, profile_id, content_id)` and `(user_id, profile_id, sports_event_id)` so the same item cannot be added twice.
   - Watch history: similar partial unique indexes for VOD and sports.

6. **Integrity**  
   Foreign keys are enabled (`PRAGMA foreign_keys = ON`). Cascades used where appropriate (e.g. ON DELETE CASCADE for profiles when user is deleted).

## Seed Data

- **seed.js** inserts languages, genres, subscription plans, one test user (john@example.com / password123), one profile, sample movies and series (with seasons/episodes), sports tournaments and events, channels and EPG, watch history, and watchlist entries. Run after schema: `npm run init-db` then `npm run seed`.
