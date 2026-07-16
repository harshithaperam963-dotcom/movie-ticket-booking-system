/*
# Movie Ticket Booking System Schema

## Overview
Creates the complete database schema for a movie ticket booking system with
authentication, movies, theatres, shows, bookings, payments, and email logging.

## New Tables
1. `profiles` — extends Supabase auth.users with full_name, phone, is_admin flag
2. `movies` — movie catalog with poster, genre, duration, rating, description
3. `theatres` — theatre venues with address and city
4. `screens` — screens within theatres, with seat layout (rows, seats per row)
5. `shows` — scheduled screenings linking movie + theatre + screen + date/time + price
6. `bookings` — user bookings with seat numbers (text array), total amount, status
7. `payments` — payment records linked to bookings (dummy payment, payment_id)
8. `email_logs` — tracks email delivery status, attempts, errors for each booking

## Relationships
- profiles 1:many bookings
- movies 1:many shows
- theatres 1:many screens, 1:many shows
- screens 1:many shows
- shows 1:many bookings
- bookings 1:1 payments
- bookings 1:many email_logs

## Security (RLS)
- Movies, theatres, screens, shows: public read (anon + authenticated), admin write
- Bookings: authenticated users read/insert their own; admin read all
- Payments: authenticated users read/insert their own (via booking ownership); admin read all
- Email logs: authenticated users read their own (via booking); admin read all + update all (for retry)
- Profiles: users read/update own; admin read all
*/

-- ============ PROFILES ============
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  is_admin boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_profile" ON profiles;
CREATE POLICY "select_own_profile" ON profiles FOR SELECT
  TO authenticated USING (auth.uid() = id OR EXISTS (
    SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_admin = true
  ));

DROP POLICY IF EXISTS "insert_own_profile" ON profiles;
CREATE POLICY "insert_own_profile" ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "update_own_profile" ON profiles;
CREATE POLICY "update_own_profile" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- ============ MOVIES ============
CREATE TABLE IF NOT EXISTS movies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  poster_url text NOT NULL DEFAULT '',
  backdrop_url text NOT NULL DEFAULT '',
  genre text NOT NULL DEFAULT 'Drama',
  duration_mins int NOT NULL DEFAULT 120,
  rating numeric(3,1) NOT NULL DEFAULT 0,
  release_date date,
  featured boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE movies ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_movies" ON movies;
CREATE POLICY "public_read_movies" ON movies FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "admin_write_movies" ON movies;
CREATE POLICY "admin_write_movies" ON movies FOR ALL
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_admin = true)
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_admin = true)
  );

-- ============ THEATRES ============
CREATE TABLE IF NOT EXISTS theatres (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  address text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE theatres ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_theatres" ON theatres;
CREATE POLICY "public_read_theatres" ON theatres FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "admin_write_theatres" ON theatres;
CREATE POLICY "admin_write_theatres" ON theatres FOR ALL
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_admin = true)
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_admin = true)
  );

-- ============ SCREENS ============
CREATE TABLE IF NOT EXISTS screens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  theatre_id uuid NOT NULL REFERENCES theatres(id) ON DELETE CASCADE,
  screen_number int NOT NULL DEFAULT 1,
  rows_count int NOT NULL DEFAULT 8,
  seats_per_row int NOT NULL DEFAULT 10,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE screens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_screens" ON screens;
CREATE POLICY "public_read_screens" ON screens FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "admin_write_screens" ON screens;
CREATE POLICY "admin_write_screens" ON screens FOR ALL
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_admin = true)
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_admin = true)
  );

-- ============ SHOWS ============
CREATE TABLE IF NOT EXISTS shows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  movie_id uuid NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
  theatre_id uuid NOT NULL REFERENCES theatres(id) ON DELETE CASCADE,
  screen_id uuid NOT NULL REFERENCES screens(id) ON DELETE CASCADE,
  show_date date NOT NULL,
  show_time text NOT NULL,
  price_per_seat numeric(10,2) NOT NULL DEFAULT 200.00,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE shows ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_shows" ON shows;
CREATE POLICY "public_read_shows" ON shows FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "admin_write_shows" ON shows;
CREATE POLICY "admin_write_shows" ON shows FOR ALL
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_admin = true)
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_admin = true)
  );

-- ============ BOOKINGS ============
CREATE TABLE IF NOT EXISTS bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  show_id uuid NOT NULL REFERENCES shows(id) ON DELETE CASCADE,
  customer_name text NOT NULL DEFAULT '',
  customer_email text NOT NULL DEFAULT '',
  customer_phone text NOT NULL DEFAULT '',
  seat_numbers text[] NOT NULL DEFAULT '{}',
  total_amount numeric(10,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'confirmed',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_bookings" ON bookings;
CREATE POLICY "select_own_bookings" ON bookings FOR SELECT
  TO authenticated USING (
    auth.uid() = user_id OR EXISTS (
      SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_admin = true
    )
  );

DROP POLICY IF EXISTS "insert_own_bookings" ON bookings;
CREATE POLICY "insert_own_bookings" ON bookings FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_bookings" ON bookings;
CREATE POLICY "update_own_bookings" ON bookings FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ============ PAYMENTS ============
CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  payment_id text NOT NULL,
  amount numeric(10,2) NOT NULL DEFAULT 0,
  method text NOT NULL DEFAULT 'card',
  status text NOT NULL DEFAULT 'success',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_payments" ON payments;
CREATE POLICY "select_own_payments" ON payments FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM bookings b WHERE b.id = payments.booking_id AND b.user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_admin = true)
  );

DROP POLICY IF EXISTS "insert_own_payments" ON payments;
CREATE POLICY "insert_own_payments" ON payments FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM bookings b WHERE b.id = payments.booking_id AND b.user_id = auth.uid())
  );

-- ============ EMAIL LOGS ============
CREATE TABLE IF NOT EXISTS email_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  recipient_email text NOT NULL,
  status text NOT NULL DEFAULT 'queued',
  attempts int NOT NULL DEFAULT 0,
  error_message text,
  last_attempt_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE email_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_email_logs" ON email_logs;
CREATE POLICY "select_own_email_logs" ON email_logs FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM bookings b WHERE b.id = email_logs.booking_id AND b.user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_admin = true)
  );

DROP POLICY IF EXISTS "insert_own_email_logs" ON email_logs;
CREATE POLICY "insert_own_email_logs" ON email_logs FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM bookings b WHERE b.id = email_logs.booking_id AND b.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "update_own_email_logs" ON email_logs;
CREATE POLICY "update_own_email_logs" ON email_logs FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM bookings b WHERE b.id = email_logs.booking_id AND b.user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_admin = true)
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM bookings b WHERE b.id = email_logs.booking_id AND b.user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_admin = true)
  );

-- ============ INDEXES ============
CREATE INDEX IF NOT EXISTS idx_bookings_user_id ON bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_show_id ON bookings(show_id);
CREATE INDEX IF NOT EXISTS idx_shows_movie_id ON shows(movie_id);
CREATE INDEX IF NOT EXISTS idx_email_logs_status ON email_logs(status);
CREATE INDEX IF NOT EXISTS idx_payments_booking_id ON payments(booking_id);
