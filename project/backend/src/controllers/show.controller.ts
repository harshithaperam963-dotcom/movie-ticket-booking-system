import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma/client';
import { ApiResponse } from '../utils/ApiResponse';
import { logger } from '../utils/logger';

// ---------------------------------------------------------------------------
// Zod schemas
// ---------------------------------------------------------------------------
export const createShowSchema = z.object({
  movie_id: z.string().uuid('Invalid movie_id'),
  theatre_id: z.string().uuid('Invalid theatre_id'),
  screen_id: z.string().uuid('Invalid screen_id'),
  show_date: z.string(), // ISO date string e.g. "2025-01-15"
  show_time: z.string(), // e.g. "19:30"
  price_per_seat: z.number().positive('Price must be positive'),
});

export const updateShowSchema = createShowSchema.partial();

// ---------------------------------------------------------------------------
// Controllers
// ---------------------------------------------------------------------------

export const createShow = async (req: Request, res: Response) => {
  try {
    const { movie_id, theatre_id, screen_id, show_date, show_time, price_per_seat } = req.body;

    // Validate references exist
    const [movie, theatre, screen] = await Promise.all([
      prisma.movie.findUnique({ where: { id: movie_id } }),
      prisma.theatre.findUnique({ where: { id: theatre_id } }),
      prisma.screen.findUnique({ where: { id: screen_id } }),
    ]);

    if (!movie) return ApiResponse.notFound(res, 'Movie not found');
    if (!theatre) return ApiResponse.notFound(res, 'Theatre not found');
    if (!screen) return ApiResponse.notFound(res, 'Screen not found');

    if (screen.theatre_id !== theatre_id) {
      return ApiResponse.badRequest(res, 'Screen does not belong to the specified theatre');
    }

    const show = await prisma.show.create({
      data: {
        movie_id,
        theatre_id,
        screen_id,
        show_date: new Date(show_date),
        show_time,
        price_per_seat,
      },
      include: { movie: true, theatre: true, screen: true },
    });

    logger.info(`[Show] Created: ${show.id} for movie ${movie.title}`);
    return ApiResponse.created(res, 'Show created', show);
  } catch (err: any) {
    logger.error(`[Show] Create error: ${err.message}`);
    return ApiResponse.error(res, 'Failed to create show', 500, err.message);
  }
};

export const getShows = async (req: Request, res: Response) => {
  try {
    const { movieId, theatreId, date } = req.query;

    const where: any = {};
    if (movieId) where.movie_id = movieId;
    if (theatreId) where.theatre_id = theatreId;
    if (date) {
      const start = new Date(date as string);
      const end = new Date(start);
      end.setDate(end.getDate() + 1);
      where.show_date = { gte: start, lt: end };
    }

    const shows = await prisma.show.findMany({
      where,
      orderBy: { show_date: 'asc' },
      include: { movie: true, theatre: true, screen: true },
    });

    return ApiResponse.success(res, 'Shows fetched', shows);
  } catch (err: any) {
    logger.error(`[Show] List error: ${err.message}`);
    return ApiResponse.error(res, 'Failed to fetch shows', 500, err.message);
  }
};

export const getShowById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const show = await prisma.show.findUnique({
      where: { id },
      include: { movie: true, theatre: true, screen: true },
    });

    if (!show) return ApiResponse.notFound(res, 'Show not found');

    return ApiResponse.success(res, 'Show fetched', show);
  } catch (err: any) {
    logger.error(`[Show] Get error: ${err.message}`);
    return ApiResponse.error(res, 'Failed to fetch show', 500, err.message);
  }
};

export const updateShow = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const data = { ...req.body };
    if (data.show_date) data.show_date = new Date(data.show_date);

    const show = await prisma.show.update({ where: { id }, data, include: { movie: true, theatre: true, screen: true } });
    logger.info(`[Show] Updated: ${show.id}`);
    return ApiResponse.success(res, 'Show updated', show);
  } catch (err: any) {
    logger.error(`[Show] Update error: ${err.message}`);
    if (err.code === 'P2025') return ApiResponse.notFound(res, 'Show not found');
    return ApiResponse.error(res, 'Failed to update show', 500, err.message);
  }
};

export const deleteShow = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.show.delete({ where: { id } });
    logger.info(`[Show] Deleted: ${id}`);
    return ApiResponse.success(res, 'Show deleted', null);
  } catch (err: any) {
    logger.error(`[Show] Delete error: ${err.message}`);
    if (err.code === 'P2025') return ApiResponse.notFound(res, 'Show not found');
    return ApiResponse.error(res, 'Failed to delete show', 500, err.message);
  }
};

/**
 * Returns the list of seats already booked for a show so the frontend
 * can render them as unavailable.
 */
export const getBookedSeats = async (req: Request, res: Response) => {
  try {
    const { id } = req.params; // show id
    const bookings = await prisma.booking.findMany({
      where: { show_id: id, status: 'confirmed' },
      select: { seat_numbers: true },
    });

    const bookedSeats = bookings.flatMap((b) => b.seat_numbers);
    return ApiResponse.success(res, 'Booked seats fetched', { bookedSeats });
  } catch (err: any) {
    logger.error(`[Show] Booked seats error: ${err.message}`);
    return ApiResponse.error(res, 'Failed to fetch booked seats', 500, err.message);
  }
};
