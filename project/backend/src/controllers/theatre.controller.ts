import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma/client';
import { ApiResponse } from '../utils/ApiResponse';
import { logger } from '../utils/logger';

// ---------------------------------------------------------------------------
// Zod schemas
// ---------------------------------------------------------------------------
export const createTheatreSchema = z.object({
  name: z.string().min(1, 'Theatre name is required'),
  address: z.string().optional(),
  city: z.string().optional(),
});

export const updateTheatreSchema = createTheatreSchema.partial();

export const createScreenSchema = z.object({
  theatre_id: z.string().uuid('Invalid theatre_id'),
  screen_number: z.number().int().positive(),
  rows_count: z.number().int().positive(),
  seats_per_row: z.number().int().positive(),
});

// ---------------------------------------------------------------------------
// Theatre controllers
// ---------------------------------------------------------------------------

export const createTheatre = async (req: Request, res: Response) => {
  try {
    const { name, address, city } = req.body;
    const theatre = await prisma.theatre.create({
      data: { name, address, city },
    });
    logger.info(`[Theatre] Created: ${theatre.name} (${theatre.id})`);
    return ApiResponse.created(res, 'Theatre created', theatre);
  } catch (err: any) {
    logger.error(`[Theatre] Create error: ${err.message}`);
    return ApiResponse.error(res, 'Failed to create theatre', 500, err.message);
  }
};

export const getTheatres = async (req: Request, res: Response) => {
  try {
    const theatres = await prisma.theatre.findMany({
      orderBy: { created_at: 'desc' },
      include: { screens: true },
    });
    return ApiResponse.success(res, 'Theatres fetched', theatres);
  } catch (err: any) {
    logger.error(`[Theatre] List error: ${err.message}`);
    return ApiResponse.error(res, 'Failed to fetch theatres', 500, err.message);
  }
};

export const getTheatreById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const theatre = await prisma.theatre.findUnique({
      where: { id },
      include: { screens: true },
    });
    if (!theatre) return ApiResponse.notFound(res, 'Theatre not found');
    return ApiResponse.success(res, 'Theatre fetched', theatre);
  } catch (err: any) {
    logger.error(`[Theatre] Get error: ${err.message}`);
    return ApiResponse.error(res, 'Failed to fetch theatre', 500, err.message);
  }
};

export const updateTheatre = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const theatre = await prisma.theatre.update({ where: { id }, data: req.body });
    logger.info(`[Theatre] Updated: ${theatre.id}`);
    return ApiResponse.success(res, 'Theatre updated', theatre);
  } catch (err: any) {
    logger.error(`[Theatre] Update error: ${err.message}`);
    if (err.code === 'P2025') return ApiResponse.notFound(res, 'Theatre not found');
    return ApiResponse.error(res, 'Failed to update theatre', 500, err.message);
  }
};

export const deleteTheatre = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.theatre.delete({ where: { id } });
    logger.info(`[Theatre] Deleted: ${id}`);
    return ApiResponse.success(res, 'Theatre deleted', null);
  } catch (err: any) {
    logger.error(`[Theatre] Delete error: ${err.message}`);
    if (err.code === 'P2025') return ApiResponse.notFound(res, 'Theatre not found');
    return ApiResponse.error(res, 'Failed to delete theatre', 500, err.message);
  }
};

// ---------------------------------------------------------------------------
// Screen controllers
// ---------------------------------------------------------------------------

export const createScreen = async (req: Request, res: Response) => {
  try {
    const { theatre_id, screen_number, rows_count, seats_per_row } = req.body;

    const theatre = await prisma.theatre.findUnique({ where: { id: theatre_id } });
    if (!theatre) return ApiResponse.notFound(res, 'Theatre not found');

    const screen = await prisma.screen.create({
      data: { theatre_id, screen_number, rows_count, seats_per_row },
    });
    logger.info(`[Screen] Created: screen ${screen.screen_number} for theatre ${theatre_id}`);
    return ApiResponse.created(res, 'Screen created', screen);
  } catch (err: any) {
    logger.error(`[Screen] Create error: ${err.message}`);
    return ApiResponse.error(res, 'Failed to create screen', 500, err.message);
  }
};

export const getScreensByTheatre = async (req: Request, res: Response) => {
  try {
    const { theatreId } = req.params;
    const screens = await prisma.screen.findMany({
      where: { theatre_id: theatreId },
      orderBy: { screen_number: 'asc' },
    });
    return ApiResponse.success(res, 'Screens fetched', screens);
  } catch (err: any) {
    logger.error(`[Screen] List error: ${err.message}`);
    return ApiResponse.error(res, 'Failed to fetch screens', 500, err.message);
  }
};
