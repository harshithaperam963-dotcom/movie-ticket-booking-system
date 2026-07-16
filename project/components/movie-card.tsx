'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Star, Clock } from 'lucide-react';
import type { TMDBMovie } from '@/lib/types';
import { tmdbPosterUrl, tmdbBackdropUrl, languageLabel, formatRuntime } from '@/lib/tmdb';

interface MovieCardProps {
  movie: TMDBMovie;
  href?: string;
}

export default function MovieCard({ movie, href }: MovieCardProps) {
  const linkHref = href || `/movies/${movie.id}`;

  return (
    <Link href={linkHref} className="group block">
      <div className="relative aspect-[2/3] rounded-xl overflow-hidden bg-muted transition-all duration-300 group-hover:scale-[1.03] group-hover:shadow-2xl group-hover:shadow-primary/20">
        <Image
          src={tmdbPosterUrl(movie.poster_path, 'w500')}
          alt={movie.title}
          fill
          sizes="(max-width: 768px) 50vw, (max-width: 1200px) 25vw, 20vw"
          className="object-cover transition-transform duration-500 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />

        <div className="absolute top-3 left-3 flex items-center gap-1 bg-black/70 backdrop-blur-sm px-2 py-1 rounded-md">
          <Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
          <span className="text-xs font-semibold text-white">{movie.vote_average.toFixed(1)}</span>
        </div>

        <div className="absolute top-3 right-3 bg-primary/90 backdrop-blur-sm px-2 py-1 rounded-md">
          <span className="text-xs font-semibold text-white">{languageLabel(movie.original_language)}</span>
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-4">
          <h3 className="text-white font-bold text-base leading-tight line-clamp-2 mb-1">
            {movie.title}
          </h3>
          {movie.release_date && (
            <div className="text-xs text-white/70">
              {new Date(movie.release_date).getFullYear()}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
