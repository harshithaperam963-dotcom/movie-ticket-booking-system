import type { TMDBMovie, TMDBMovieDetail, TMDBGenre } from './types';

const TMDB_API_KEY = process.env.NEXT_PUBLIC_TMDB_API_KEY || '';
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
export const TMDB_IMG_BASE = 'https://image.tmdb.org/t/p';

export function tmdbPosterUrl(path: string | null, size: 'w200' | 'w500' | 'original' = 'w500'): string {
  if (!path) return 'https://images.pexels.com/photos/313699/pexels-photo-313699.jpeg';
  return `${TMDB_IMG_BASE}/${size}${path}`;
}

export function tmdbBackdropUrl(path: string | null, size: 'w780' | 'w1280' | 'original' = 'w1280'): string {
  if (!path) return 'https://images.pexels.com/photos/2873486/pexels-photo-2873486.jpeg';
  return `${TMDB_IMG_BASE}/${size}${path}`;
}

export const LANGUAGES = [
  { code: 'te', label: 'Telugu' },
  { code: 'hi', label: 'Hindi' },
  { code: 'ta', label: 'Tamil' },
  { code: 'kn', label: 'Kannada' },
  { code: 'ml', label: 'Malayalam' },
  { code: 'en', label: 'English' },
] as const;

export const GENRES: TMDBGenre[] = [
  { id: 28, name: 'Action' },
  { id: 12, name: 'Adventure' },
  { id: 16, name: 'Animation' },
  { id: 35, name: 'Comedy' },
  { id: 80, name: 'Crime' },
  { id: 18, name: 'Drama' },
  { id: 10751, name: 'Family' },
  { id: 14, name: 'Fantasy' },
  { id: 36, name: 'History' },
  { id: 27, name: 'Horror' },
  { id: 10402, name: 'Music' },
  { id: 9648, name: 'Mystery' },
  { id: 10749, name: 'Romance' },
  { id: 878, name: 'Sci-Fi' },
  { id: 53, name: 'Thriller' },
  { id: 10752, name: 'War' },
  { id: 37, name: 'Western' },
];

const genreMap = new Map(GENRES.map((g) => [g.id, g.name]));

export function genreNamesFromIds(ids: number[]): string[] {
  return ids.map((id) => genreMap.get(id)).filter((n): n is string => !!n);
}

export function genreNameFromId(id: number): string {
  return genreMap.get(id) || 'Unknown';
}

export function languageLabel(code: string): string {
  return LANGUAGES.find((l) => l.code === code)?.label || code.toUpperCase();
}

async function tmdbFetch<T>(endpoint: string, params: Record<string, string> = {}): Promise<T> {
  const url = new URL(`${TMDB_BASE_URL}${endpoint}`);
  url.searchParams.set('api_key', TMDB_API_KEY);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  const res = await fetch(url.toString(), { next: { revalidate: 300 } });
  if (!res.ok) {
    throw new Error(`TMDB API error: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function getTrendingMovies(language?: string): Promise<TMDBMovie[]> {
  const params: Record<string, string> = {};
  if (language) params.language = language;
  const data = await tmdbFetch<{ results: TMDBMovie[] }>('/trending/movie/week', params);
  return data.results;
}

export async function getMoviesByLanguage(language: string, genreId?: number, page = 1): Promise<{ results: TMDBMovie[]; total_pages: number; page: number }> {
  const params: Record<string, string> = {
    sort_by: 'popularity.desc',
    'vote_count.gte': '10',
    page: String(page),
  };
  if (language) params.with_original_language = language;
  if (genreId) params.with_genres = String(genreId);
  const data = await tmdbFetch<{ results: TMDBMovie[]; total_pages: number; page: number }>('/discover/movie', params);
  return data;
}

export async function getMovieDetails(movieId: number): Promise<TMDBMovieDetail> {
  return tmdbFetch<TMDBMovieDetail>(`/movie/${movieId}`, {
    append_to_response: 'credits,videos,images',
    include_image_language: 'en,null',
  });
}

export async function searchMovies(query: string, language?: string): Promise<TMDBMovie[]> {
  const params: Record<string, string> = { query };
  if (language) params.language = language;
  const data = await tmdbFetch<{ results: TMDBMovie[] }>('/search/movie', params);
  return data.results;
}

export function formatRuntime(mins: number | null): string {
  if (!mins) return 'N/A';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}
