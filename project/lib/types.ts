export interface TMDBMovie {
  id: number;
  title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  genre_ids: number[];
  release_date: string | null;
  vote_average: number;
  vote_count: number;
  original_language: string;
  original_title: string;
  popularity: number;
}

export interface TMDBGenre {
  id: number;
  name: string;
}

export interface TMDBMovieDetail extends TMDBMovie {
  runtime: number | null;
  genres: TMDBGenre[];
  tagline: string | null;
  status: string;
  budget: number;
  revenue: number;
  production_companies: { id: number; name: string }[];
  spoken_languages: { english_name: string; iso_639_1: string; name: string }[];
  credits?: {
    cast: { id: number; name: string; character: string; profile_path: string | null }[];
    crew: { id: number; name: string; job: string }[];
  };
  images?: {
    backdrops: { file_path: string }[];
  };
  videos?: {
    results: { id: string; key: string; name: string; site: string; type: string }[];
  };
}

export interface Booking {
  id: string;
  user_id: string;
  show_id: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  seat_numbers: string[];
  total_amount: number;
  status: string;
  created_at: string;
  tmdb_movie_id: number | null;
  movie_title: string;
  movie_poster_url: string;
  movie_genre: string;
  theatre_name: string;
  screen_number: number;
  show_date: string | null;
  show_time: string;
  price_per_seat: number;
  payment?: Payment;
  email_logs?: EmailLog[];
}

export interface Payment {
  id: string;
  booking_id: string;
  payment_id: string;
  amount: number;
  method: string;
  status: string;
  created_at: string;
}

export interface EmailLog {
  id: string;
  booking_id: string;
  recipient_email: string;
  status: 'queued' | 'sent' | 'failed' | 'retrying';
  attempts: number;
  error_message: string | null;
  last_attempt_at: string | null;
  created_at: string;
  booking?: Booking;
}

export interface Profile {
  id: string;
  full_name: string;
  phone: string;
  is_admin: boolean;
  created_at: string;
}
