'use client';

import { useEffect, useState, Suspense, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import type { TMDBMovie } from '@/lib/types';
import { getMoviesByLanguage, searchMovies, LANGUAGES, GENRES, languageLabel } from '@/lib/tmdb';
import MovieCard from '@/components/movie-card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, Film, Loader2, Globe, Tag } from 'lucide-react';

function MoviesContent() {
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get('search') || '';
  const initialGenre = searchParams.get('genre') || '';

  const [movies, setMovies] = useState<TMDBMovie[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [activeLanguage, setActiveLanguage] = useState<string>('');
  const [activeGenre, setActiveGenre] = useState<number | null>(
    initialGenre ? GENRES.find((g) => g.name === initialGenre)?.id ?? null : null
  );
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isSearch, setIsSearch] = useState(false);

  const fetchMovies = useCallback(async (lang: string, genre: number | null, pageNum: number, search: string, append = false) => {
    if (!append) setLoading(true);
    else setLoadingMore(true);

    try {
      if (search.trim()) {
        const results = await searchMovies(search, lang || undefined);
        setMovies(append ? [...movies, ...results] : results);
        setTotalPages(1);
        setIsSearch(true);
      } else {
        const data = await getMoviesByLanguage(lang || 'en', genre || undefined, pageNum);
        setMovies(append ? [...movies, ...data.results] : data.results);
        setTotalPages(data.total_pages);
        setIsSearch(false);
      }
    } catch {
      setMovies([]);
    }

    if (!append) setLoading(false);
    else setLoadingMore(false);
  }, [movies]);

  useEffect(() => {
    fetchMovies(activeLanguage, activeGenre, 1, initialSearch);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleLanguageChange = (lang: string) => {
    const newLang = activeLanguage === lang ? '' : lang;
    setActiveLanguage(newLang);
    setPage(1);
    fetchMovies(newLang, activeGenre, 1, searchQuery);
  };

  const handleGenreChange = (genreId: number) => {
    const newGenre = activeGenre === genreId ? null : genreId;
    setActiveGenre(newGenre);
    setPage(1);
    fetchMovies(activeLanguage, newGenre, 1, searchQuery);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchMovies(activeLanguage, activeGenre, 1, searchQuery);
  };

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchMovies(activeLanguage, activeGenre, nextPage, searchQuery, true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Explore Movies</h1>
        <p className="text-muted-foreground">Browse movies by language and genre from TMDB</p>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Search movies by title..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleSearch(e as any); }}
          className="pl-9"
        />
      </div>

      {/* Language Filter */}
      <div className="mb-4">
        <div className="flex items-center gap-2 mb-2 text-sm text-muted-foreground">
          <Globe className="w-4 h-4" /> Language
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button
            variant={activeLanguage === '' ? 'default' : 'outline'}
            size="sm"
            onClick={() => handleLanguageChange('')}
          >
            All
          </Button>
          {LANGUAGES.map((lang) => (
            <Button
              key={lang.code}
              variant={activeLanguage === lang.code ? 'default' : 'outline'}
              size="sm"
              onClick={() => handleLanguageChange(lang.code)}
            >
              {lang.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Genre Filter */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-2 text-sm text-muted-foreground">
          <Tag className="w-4 h-4" /> Genre
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button
            variant={activeGenre === null ? 'default' : 'outline'}
            size="sm"
            onClick={() => handleGenreChange(0)}
          >
            All
          </Button>
          {GENRES.map((genre) => (
            <Button
              key={genre.id}
              variant={activeGenre === genre.id ? 'default' : 'outline'}
              size="sm"
              onClick={() => handleGenreChange(genre.id)}
            >
              {genre.name}
            </Button>
          ))}
        </div>
      </div>

      {/* Active Filters Summary */}
      {(activeLanguage || activeGenre) && (
        <div className="mb-4 text-sm text-muted-foreground">
          Showing {isSearch ? 'search results' : 'movies'} for{' '}
          {activeLanguage && <span className="text-primary font-medium">{languageLabel(activeLanguage)}</span>}
          {activeLanguage && activeGenre && ' · '}
          {activeGenre && <span className="text-primary font-medium">{GENRES.find((g) => g.id === activeGenre)?.name}</span>}
        </div>
      )}

      {/* Movies Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="aspect-[2/3] rounded-xl animate-shimmer" />
          ))}
        </div>
      ) : movies.length === 0 ? (
        <div className="text-center py-20">
          <Film className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">No movies found. Try different filters.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
            {movies.map((movie) => (
              <MovieCard key={movie.id} movie={movie} />
            ))}
          </div>

          {/* Load More */}
          {!isSearch && page < totalPages && (
            <div className="text-center mt-8">
              <Button onClick={handleLoadMore} variant="outline" size="lg" disabled={loadingMore}>
                {loadingMore ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Load More
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function MoviesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <MoviesContent />
    </Suspense>
  );
}
