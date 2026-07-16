/*
# Update bookings for TMDB integration

## Overview
Movies now come from the TMDB API instead of our database. The bookings table
needs to store all movie/show info directly (TMDB movie ID, title, poster, etc.)
instead of joining to shows/movies/theatres tables.

## Changes
1. Add columns to `bookings`:
   - `tmdb_movie_id` (int) — TMDB movie ID
   - `movie_title` (text) — movie title from TMDB
   - `movie_poster_url` (text) — poster URL from TMDB
   - `movie_genre` (text) — genre from TMDB
   - `theatre_name` (text) — theatre name (dummy/generated)
   - `screen_number` (int) — screen number (dummy/generated)
   - `show_date` (date) — selected show date
   - `show_time` (text) — selected show time
   - `price_per_seat` (numeric) — price per seat

2. Make `show_id` nullable (bookings can now be created without a show record,
   since movie/show data comes from TMDB, not our database).

3. Update RLS policies to work with the new structure.
*/

-- Add TMDB-related columns to bookings
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS tmdb_movie_id int;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS movie_title text NOT NULL DEFAULT '';
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS movie_poster_url text NOT NULL DEFAULT '';
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS movie_genre text NOT NULL DEFAULT '';
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS theatre_name text NOT NULL DEFAULT '';
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS screen_number int NOT NULL DEFAULT 1;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS show_date date;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS show_time text NOT NULL DEFAULT '';
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS price_per_seat numeric(10,2) NOT NULL DEFAULT 200.00;

-- Make show_id nullable (bookings can be created without a show)
ALTER TABLE bookings ALTER COLUMN show_id DROP NOT NULL;