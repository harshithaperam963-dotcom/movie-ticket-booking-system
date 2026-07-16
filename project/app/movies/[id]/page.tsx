'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import type { TMDBMovieDetail } from '@/lib/types';
import { getMovieDetails, tmdbPosterUrl, tmdbBackdropUrl, languageLabel, formatRuntime } from '@/lib/tmdb';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Star, Clock, Calendar, Film, ArrowLeft, Globe, Tag } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/helpers';
import { toast } from 'sonner';

interface ShowOption {
  date: string;
  time: string;
  theatre: string;
  screen: number;
  price: number;
}

const THEATRES = [
  'PVR Cinemas - Phoenix Mall',
  'INOX - Forum Mall',
  'Cinepolis - Orion Mall',
];

const SHOW_TIMES = ['10:00 AM', '01:30 PM', '04:45 PM', '07:15 PM', '10:00 PM'];

function generateShows(): ShowOption[] {
  const shows: ShowOption[] = [];
  for (let day = 0; day < 5; day++) {
    const date = new Date();
    date.setDate(date.getDate() + day);
    const dateStr = date.toISOString().split('T')[0];

    for (let t = 0; t < SHOW_TIMES.length; t++) {
      shows.push({
        date: dateStr,
        time: SHOW_TIMES[t],
        theatre: THEATRES[t % THEATRES.length],
        screen: (t % 3) + 1,
        price: 200 + (t * 30) + (day * 10),
      });
    }
  }
  return shows;
}

export default function MovieDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const movieId = parseInt(params.id as string, 10);

  const [movie, setMovie] = useState<TMDBMovieDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selectedShow, setSelectedShow] = useState<ShowOption | null>(null);
  const [shows] = useState<ShowOption[]>(generateShows());

  useEffect(() => {
    (async () => {
      try {
        const details = await getMovieDetails(movieId);
        setMovie(details);
      } catch {
        setError(true);
      }
      setLoading(false);
    })();
  }, [movieId]);

  const handleBookNow = () => {
    if (!selectedShow || !movie) return;

    const state = {
      tmdbMovieId: movie.id,
      movieTitle: movie.title,
      moviePosterUrl: tmdbPosterUrl(movie.poster_path, 'w500'),
      movieGenre: movie.genres.map((g) => g.name).join(', '),
      theatreName: selectedShow.theatre,
      screenNumber: selectedShow.screen,
      showDate: selectedShow.date,
      showTime: selectedShow.time,
      pricePerSeat: selectedShow.price,
    };
    sessionStorage.setItem('selectedShow', JSON.stringify(state));
    router.push(`/seats/${movie.id}`);
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !movie) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <Film className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground mb-4">Movie not found or TMDB API key missing.</p>
        <Button asChild><Link href="/movies">Back to Movies</Link></Button>
      </div>
    );
  }

  const cast = movie.credits?.cast?.slice(0, 5) || [];
  const director = movie.credits?.crew?.find((c) => c.job === 'Director');
  const trailer = movie.videos?.results?.find((v) => v.type === 'Trailer' && v.site === 'YouTube');

  const groupedShows = shows.reduce((acc, show) => {
    if (!acc[show.date]) acc[show.date] = [];
    acc[show.date].push(show);
    return acc;
  }, {} as Record<string, ShowOption[]>);

  return (
    <div>
      {/* Backdrop */}
      <div className="relative h-[40vh] min-h-[300px] w-full overflow-hidden">
        <Image
          src={tmdbBackdropUrl(movie.backdrop_path, 'original')}
          alt={movie.title}
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-background/40" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-32 relative z-10">
        <Link href="/movies" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary mb-4 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Movies
        </Link>

        <div className="flex flex-col md:flex-row gap-8">
          {/* Poster */}
          <div className="flex-shrink-0">
            <div className="relative w-48 md:w-64 aspect-[2/3] rounded-xl overflow-hidden shadow-2xl border border-border">
              <Image
                src={tmdbPosterUrl(movie.poster_path, 'w500')}
                alt={movie.title}
                fill
                sizes="(max-width: 768px) 192px, 256px"
                className="object-cover"
              />
            </div>
          </div>

          {/* Details */}
          <div className="flex-1 space-y-4 pt-2">
            <h1 className="text-3xl md:text-4xl font-bold">{movie.title}</h1>
            {movie.tagline && <p className="text-lg text-muted-foreground italic">{movie.tagline}</p>}

            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="secondary" className="flex items-center gap-1">
                <Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" /> {movie.vote_average.toFixed(1)}
              </Badge>
              <Badge variant="outline" className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> {formatRuntime(movie.runtime)}
              </Badge>
              <Badge variant="outline" className="flex items-center gap-1">
                <Globe className="w-3.5 h-3.5" /> {languageLabel(movie.original_language)}
              </Badge>
              {movie.release_date && (
                <Badge variant="outline" className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> {formatDate(movie.release_date)}
                </Badge>
              )}
              {movie.genres.map((g) => (
                <Badge key={g.id} className="bg-primary/20 text-primary hover:bg-primary/30">{g.name}</Badge>
              ))}
            </div>

            <p className="text-muted-foreground leading-relaxed">{movie.overview}</p>

            {/* Cast & Crew */}
            {(cast.length > 0 || director) && (
              <div className="grid grid-cols-2 gap-4 pt-2">
                {director && (
                  <div>
                    <span className="text-xs text-muted-foreground">Director</span>
                    <p className="text-sm font-medium">{director.name}</p>
                  </div>
                )}
                {cast.length > 0 && (
                  <div>
                    <span className="text-xs text-muted-foreground">Starring</span>
                    <p className="text-sm font-medium">{cast.map((c) => c.name).join(', ')}</p>
                  </div>
                )}
              </div>
            )}

            {/* Trailer */}
            {trailer && (
              <div className="pt-2">
                <a
                  href={`https://www.youtube.com/watch?v=${trailer.key}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-primary hover:underline text-sm"
                >
                  <Film className="w-4 h-4" /> Watch Trailer
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Show Timings */}
        <div className="mt-12 mb-8">
          <h2 className="text-2xl font-bold mb-6">Select a Show</h2>

          <div className="space-y-6">
            {Object.entries(groupedShows).map(([date, dateShows]) => (
              <div key={date} className="bg-card rounded-xl border border-border p-5">
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-primary" /> {formatDate(date)}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {dateShows.map((show, idx) => {
                    const isSelected = selectedShow === show;
                    return (
                      <button
                        key={idx}
                        onClick={() => setSelectedShow(show)}
                        className={`text-left p-4 rounded-lg border transition-all ${
                          isSelected
                            ? 'border-primary bg-primary/10 shadow-lg shadow-primary/20'
                            : 'border-border hover:border-primary/50 hover:bg-muted/50'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-semibold text-primary">{show.time}</span>
                          <span className="text-sm text-muted-foreground">{formatCurrency(show.price)}</span>
                        </div>
                        <div className="text-sm text-muted-foreground">{show.theatre}</div>
                        <div className="text-xs text-muted-foreground mt-1">Screen {show.screen}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Book Now Bar */}
          <div className="sticky bottom-0 mt-6 bg-card/95 backdrop-blur-md border border-border rounded-xl p-4 shadow-2xl">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                {selectedShow ? (
                  <div className="text-sm">
                    <span className="text-muted-foreground">Selected: </span>
                    <span className="font-medium">{selectedShow.theatre} · Screen {selectedShow.screen} · {selectedShow.time}</span>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">Select a show to continue</p>
                )}
              </div>
              <Button size="lg" onClick={handleBookNow} disabled={!selectedShow} className="animate-pulse-glow">
                Book Now
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
