/*
# Seed sample movies, theatres, screens, and shows

## Overview
Populates the database with realistic sample data so the frontend has content
to display immediately. All inserts use ON CONFLICT to be idempotent.

## Data inserted
- 8 movies (various genres, some featured)
- 3 theatres across 2 cities
- 5 screens (with seat layouts)
- 12 shows (spread across movies/theatres/dates/times)
*/

-- Movies
INSERT INTO movies (id, title, description, poster_url, backdrop_url, genre, duration_mins, rating, release_date, featured) VALUES
  ('a1111111-1111-1111-1111-111111111111', 'Dune: Part Two', 'Paul Atreides unites with the Fremen while seeking revenge against the conspirators who destroyed his family.', 'https://images.pexels.com/photos/313699/pexels-photo-313699.jpeg', 'https://images.pexels.com/photos/2873486/pexels-photo-2873486.jpeg', 'Sci-Fi', 166, 8.7, '2024-03-01', true),
  ('a2222222-2222-2222-2222-222222222222', 'Oppenheimer', 'The story of J. Robert Oppenheimer and his role in the development of the atomic bomb.', 'https://images.pexels.com/photos/2873486/pexels-photo-2873486.jpeg', 'https://images.pexels.com/photos/313699/pexels-photo-313699.jpeg', 'Drama', 180, 8.5, '2023-07-21', true),
  ('a3333333-3333-3333-3333-333333333333', 'The Dark Knight', 'Batman faces the Joker, a criminal mastermind who wants to plunge Gotham into anarchy.', 'https://images.pexels.com/photos/7234253/pexels-photo-7234253.jpeg', 'https://images.pexels.com/photos/313699/pexels-photo-313699.jpeg', 'Action', 152, 9.0, '2008-07-18', true),
  ('a4444444-4444-4444-4444-444444444444', 'Inception', 'A thief who steals corporate secrets through dream-sharing technology is given the inverse task of planting an idea.', 'https://images.pexels.com/photos/313699/pexels-photo-313699.jpeg', 'https://images.pexels.com/photos/2873486/pexels-photo-2873486.jpeg', 'Sci-Fi', 148, 8.8, '2010-07-16', true),
  ('a5555555-5555-5555-5555-555555555555', 'Interstellar', 'A team of explorers travel through a wormhole in space in an attempt to ensure humanitys survival.', 'https://images.pexels.com/photos/957024/forest-trees-perspective-bright-957024.jpeg', 'https://images.pexels.com/photos/2873486/pexels-photo-2873486.jpeg', 'Sci-Fi', 169, 8.6, '2014-11-07', false),
  ('a6666666-6666-6666-6666-666666666666', 'Parasite', 'Greed and class discrimination threaten the newly formed symbiotic relationship between the wealthy Park family and the destitute Kim clan.', 'https://images.pexels.com/photos/7234253/pexels-photo-7234253.jpeg', 'https://images.pexels.com/photos/313699/pexels-photo-313699.jpeg', 'Thriller', 132, 8.5, '2019-05-30', false),
  ('a7777777-7777-7777-7777-777777777777', 'La La Land', 'While navigating their careers in Los Angeles, a pianist and an actress fall in love while attempting to reconcile their aspirations.', 'https://images.pexels.com/photos/2873486/pexels-photo-2873486.jpeg', 'https://images.pexels.com/photos/957024/forest-trees-perspective-bright-957024.jpeg', 'Romance', 128, 8.0, '2016-12-09', false),
  ('a8888888-8888-8888-8888-888888888888', 'Joker', 'A mentally troubled stand-up comedian embarks on a downward spiral that leads to the creation of an iconic villain.', 'https://images.pexels.com/photos/313699/pexels-photo-313699.jpeg', 'https://images.pexels.com/photos/7234253/pexels-photo-7234253.jpeg', 'Drama', 122, 8.4, '2019-10-04', false)
ON CONFLICT (id) DO NOTHING;

-- Theatres
INSERT INTO theatres (id, name, address, city) VALUES
  ('b1111111-1111-1111-1111-111111111111', 'PVR Cinemas - Phoenix Mall', 'Phoenix Marketcity, Whitefield Road, Bangalore', 'Bangalore'),
  ('b2222222-2222-2222-2222-222222222222', 'INOX - Forum Mall', 'Forum Mall, Koramangala, Bangalore', 'Bangalore'),
  ('b3333333-3333-3333-3333-333333333333', 'Cinepolis - Orion Mall', 'Orion Mall, Rajaji Nagar, Bangalore', 'Bangalore')
ON CONFLICT (id) DO NOTHING;

-- Screens
INSERT INTO screens (id, theatre_id, screen_number, rows_count, seats_per_row) VALUES
  ('c1111111-1111-1111-1111-111111111111', 'b1111111-1111-1111-1111-111111111111', 1, 8, 10),
  ('c2222222-2222-2222-2222-222222222222', 'b1111111-1111-1111-1111-111111111111', 2, 10, 12),
  ('c3333333-3333-3333-3333-333333333333', 'b2222222-2222-2222-2222-222222222222', 1, 8, 10),
  ('c4444444-4444-4444-4444-444444444444', 'b2222222-2222-2222-2222-222222222222', 2, 10, 12),
  ('c5555555-5555-5555-5555-555555555555', 'b3333333-3333-3333-3333-333333333333', 1, 8, 10)
ON CONFLICT (id) DO NOTHING;

-- Shows (spread across next 7 days, various times)
INSERT INTO shows (id, movie_id, theatre_id, screen_id, show_date, show_time, price_per_seat) VALUES
  ('d1111111-1111-1111-1111-111111111111', 'a1111111-1111-1111-1111-111111111111', 'b1111111-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111', CURRENT_DATE, '10:00 AM', 250.00),
  ('d2222222-2222-2222-2222-222222222222', 'a1111111-1111-1111-1111-111111111111', 'b1111111-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111', CURRENT_DATE, '03:30 PM', 300.00),
  ('d3333333-3333-3333-3333-333333333333', 'a1111111-1111-1111-1111-111111111111', 'b2222222-2222-2222-2222-222222222222', 'c3333333-3333-3333-3333-333333333333', CURRENT_DATE, '07:00 PM', 280.00),
  ('d4444444-4444-4444-4444-444444444444', 'a2222222-2222-2222-2222-222222222222', 'b1111111-1111-1111-1111-111111111111', 'c2222222-2222-2222-2222-222222222222', CURRENT_DATE, '11:00 AM', 350.00),
  ('d5555555-5555-5555-5555-555555555555', 'a2222222-2222-2222-2222-222222222222', 'b3333333-3333-3333-3333-333333333333', 'c5555555-5555-5555-5555-555555555555', CURRENT_DATE, '06:00 PM', 320.00),
  ('d6666666-6666-6666-6666-666666666666', 'a3333333-3333-3333-3333-333333333333', 'b2222222-2222-2222-2222-222222222222', 'c4444444-4444-4444-4444-444444444444', CURRENT_DATE, '01:00 PM', 270.00),
  ('d7777777-7777-7777-7777-777777777777', 'a3333333-3333-3333-3333-333333333333', 'b1111111-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111', CURRENT_DATE + 1, '09:00 AM', 250.00),
  ('d8888888-8888-8888-8888-888888888888', 'a4444444-4444-4444-4444-444444444444', 'b2222222-2222-2222-2222-222222222222', 'c3333333-3333-3333-3333-333333333333', CURRENT_DATE + 1, '04:00 PM', 280.00),
  ('d9999999-9999-9999-9999-999999999999', 'a5555555-5555-5555-5555-555555555555', 'b3333333-3333-3333-3333-333333333333', 'c5555555-5555-5555-5555-555555555555', CURRENT_DATE + 1, '08:00 PM', 300.00),
  ('e1111111-1111-1111-1111-111111111111', 'a6666666-6666-6666-6666-666666666666', 'b1111111-1111-1111-1111-111111111111', 'c2222222-2222-2222-2222-222222222222', CURRENT_DATE + 2, '02:00 PM', 320.00),
  ('e2222222-2222-2222-2222-222222222222', 'a7777777-7777-7777-7777-777777777777', 'b2222222-2222-2222-2222-222222222222', 'c4444444-4444-4444-4444-444444444444', CURRENT_DATE + 2, '05:30 PM', 270.00),
  ('e3333333-3333-3333-3333-333333333333', 'a8888888-8888-8888-8888-888888888888', 'b3333333-3333-3333-3333-333333333333', 'c5555555-5555-5555-5555-555555555555', CURRENT_DATE + 3, '09:30 PM', 290.00)
ON CONFLICT (id) DO NOTHING;