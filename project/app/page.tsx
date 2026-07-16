'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import type { TMDBMovie } from '@/lib/types';
import { getTrendingMovies, tmdbBackdropUrl, languageLabel, genreNamesFromIds } from '@/lib/tmdb';
import MovieCard from '@/components/movie-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, ChevronRight, Play, Star, Clock, Calendar, Globe } from 'lucide-react';

export default function HomePage() {
  const router = useRouter();
  const [trending, setTrending] = useState<TMDBMovie[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const movies = await getTrendingMovies();
        setTrending(movies);
      } catch {
        setError(true);
      }
      setLoading(false);
    })();
  }, []);

  const featured = trending[0];
  const topMovies = trending.slice(0, 10);
  const restMovies = trending.slice(10);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/movies?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
            <Search className="w-8 h-8 text-destructive" />
          </div>
          <h2 className="text-xl font-bold mb-2">TMDB API Key Required</h2>
          <p className="text-muted-foreground text-sm mb-4">
            Add your free TMDB API key to <code className="bg-muted px-1.5 py-0.5 rounded text-xs">.env</code> as{' '}
            <code className="bg-muted px-1.5 py-0.5 rounded text-xs">NEXT_PUBLIC_TMDB_API_KEY</code>.
            Get one at <Link href="https://www.themoviedb.org/settings/api" className="text-primary underline" target="_blank">themoviedb.org/settings/api</Link>.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Hero Banner */}
      {featured && (
        <section className="relative h-[70vh] min-h-[500px] w-full overflow-hidden">
          <Image
            src={tmdbBackdropUrl(featured.backdrop_path, 'original')}
            alt={featured.title}
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/70 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />

          <div className="relative h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center">
            <div className="max-w-xl space-y-4 animate-fade-in">
              <div className="inline-flex items-center gap-2 bg-primary/20 text-primary px-3 py-1 rounded-full text-sm font-medium">
                <Play className="w-3.5 h-3.5 fill-primary" /> Trending Now
              </div>
              <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-balance">
                {featured.title}
              </h1>
              <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap">
                <span className="flex items-center gap-1">
                  <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" /> {featured.vote_average.toFixed(1)}
                </span>
                <span className="flex items-center gap-1">
                  <Globe className="w-4 h-4" /> {languageLabel(featured.original_language)}
                </span>
                {featured.release_date && (
                  <span className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" /> {new Date(featured.release_date).getFullYear()}
                  </span>
                )}
                <span className="px-2 py-0.5 bg-primary/20 text-primary rounded font-medium">
                  {genreNamesFromIds(featured.genre_ids).slice(0, 2).join(', ')}
                </span>
              </div>
              <p className="text-muted-foreground text-base line-clamp-3">{featured.overview}</p>
              <div className="flex gap-3 pt-2">
                <Button asChild size="lg" className="animate-pulse-glow">
                  <Link href={`/movies/${featured.id}`}>Book Now</Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href={`/movies/${featured.id}`}>View Details</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Search Bar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-12 relative z-10">
        <div className="bg-card border border-border rounded-2xl shadow-2xl p-2">
          <form onSubmit={handleSearch} className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search for movies..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-12 h-14 text-base border-0 bg-transparent focus-visible:ring-0"
            />
          </form>
        </div>
      </section>

      {/* Trending Movies */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold">Trending This Week</h2>
          <Link href="/movies" className="text-primary text-sm font-medium flex items-center gap-1 hover:gap-2 transition-all">
            View All <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
          {topMovies.map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
          ))}
        </div>
      </section>

      {/* More Movies */}
      {restMovies.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <h2 className="text-2xl font-bold mb-6">More to Explore</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
            {restMovies.map((movie) => (
              <MovieCard key={movie.id} movie={movie} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
