import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma/client';
import { ApiResponse } from '../utils/ApiResponse';
import { logger } from '../utils/logger';

// ---------------------------------------------------------------------------
// Zod schemas
// ---------------------------------------------------------------------------
export const createMovieSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  poster_url: z.string().url().optional().or(z.literal('')),
  backdrop_url: z.string().url().optional().or(z.literal('')),
  genre: z.string().optional(),
  duration_mins: z.number().int().positive().optional(),
  rating: z.number().min(0).max(10).optional(),
  release_date: z.string().optional(), // ISO date string
  featured: z.boolean().optional().default(false),
});

export const updateMovieSchema = createMovieSchema.partial();

// ---------------------------------------------------------------------------
// Controllers
// ---------------------------------------------------------------------------

export const createMovie = async (req: Request, res: Response) => {
  try {
    const data = req.body;

    const movie = await prisma.movie.create({
      data: {
        title: data.title,
        description: data.description,
        poster_url: data.poster_url || null,
        backdrop_url: data.backdrop_url || null,
        genre: data.genre,
        duration_mins: data.duration_mins,
        rating: data.rating,
        release_date: data.release_date ? new Date(data.release_date) : null,
        featured: data.featured ?? false,
      },
    });

    logger.info(`[Movie] Created: ${movie.title} (${movie.id})`);
    return ApiResponse.created(res, 'Movie created', movie);
  } catch (err: any) {
    logger.error(`[Movie] Create error: ${err.message}`);
    return ApiResponse.error(res, 'Failed to create movie', 500, err.message);
  }
};

export const getMovies = async (req: Request, res: Response) => {
  try {
    const { featured, search } = req.query;

    const where: any = {};
    if (featured === 'true') where.featured = true;
    if (search && typeof search === 'string') {
      where.title = { contains: search, mode: 'insensitive' };
    }

    const movies = await prisma.movie.findMany({
      where,
      orderBy: { created_at: 'desc' },
    });

    return ApiResponse.success(res, 'Movies fetched', movies);
  } catch (err: any) {
    logger.error(`[Movie] List error: ${err.message}`);
    return ApiResponse.error(res, 'Failed to fetch movies', 500, err.message);
  }
};

export const getMovieById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const movie = await prisma.movie.findUnique({ where: { id } });

    if (!movie) {
      return ApiResponse.notFound(res, 'Movie not found');
    }

    return ApiResponse.success(res, 'Movie fetched', movie);
  } catch (err: any) {
    logger.error(`[Movie] Get error: ${err.message}`);
    return ApiResponse.error(res, 'Failed to fetch movie', 500, err.message);
  }
};

export const updateMovie = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const data = req.body;

    const updateData: any = { ...data };
    if (data.release_date) updateData.release_date = new Date(data.release_date);

    const movie = await prisma.movie.update({
      where: { id },
      data: updateData,
    });

    logger.info(`[Movie] Updated: ${movie.id}`);
    return ApiResponse.success(res, 'Movie updated', movie);
  } catch (err: any) {
    logger.error(`[Movie] Update error: ${err.message}`);
    if (err.code === 'P2025') {
      return ApiResponse.notFound(res, 'Movie not found');
    }
    return ApiResponse.error(res, 'Failed to update movie', 500, err.message);
  }
};

export const deleteMovie = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.movie.delete({ where: { id } });

    logger.info(`[Movie] Deleted: ${id}`);
    return ApiResponse.success(res, 'Movie deleted', null);
  } catch (err: any) {
    logger.error(`[Movie] Delete error: ${err.message}`);
    if (err.code === 'P2025') {
      return ApiResponse.notFound(res, 'Movie not found');
    }
    return ApiResponse.error(res, 'Failed to delete movie', 500, err.message);
  }
};
