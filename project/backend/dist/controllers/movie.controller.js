"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteMovie = exports.updateMovie = exports.getMovieById = exports.getMovies = exports.createMovie = exports.updateMovieSchema = exports.createMovieSchema = void 0;
const zod_1 = require("zod");
const client_1 = require("../prisma/client");
const ApiResponse_1 = require("../utils/ApiResponse");
const logger_1 = require("../utils/logger");
exports.createMovieSchema = zod_1.z.object({
    title: zod_1.z.string().min(1, 'Title is required'),
    description: zod_1.z.string().optional(),
    poster_url: zod_1.z.string().url().optional().or(zod_1.z.literal('')),
    backdrop_url: zod_1.z.string().url().optional().or(zod_1.z.literal('')),
    genre: zod_1.z.string().optional(),
    duration_mins: zod_1.z.number().int().positive().optional(),
    rating: zod_1.z.number().min(0).max(10).optional(),
    release_date: zod_1.z.string().optional(),
    featured: zod_1.z.boolean().optional().default(false),
});
exports.updateMovieSchema = exports.createMovieSchema.partial();
const createMovie = async (req, res) => {
    try {
        const data = req.body;
        const movie = await client_1.prisma.movie.create({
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
        logger_1.logger.info(`[Movie] Created: ${movie.title} (${movie.id})`);
        return ApiResponse_1.ApiResponse.created(res, 'Movie created', movie);
    }
    catch (err) {
        logger_1.logger.error(`[Movie] Create error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Failed to create movie', 500, err.message);
    }
};
exports.createMovie = createMovie;
const getMovies = async (req, res) => {
    try {
        const { featured, search } = req.query;
        const where = {};
        if (featured === 'true')
            where.featured = true;
        if (search && typeof search === 'string') {
            where.title = { contains: search, mode: 'insensitive' };
        }
        const movies = await client_1.prisma.movie.findMany({
            where,
            orderBy: { created_at: 'desc' },
        });
        return ApiResponse_1.ApiResponse.success(res, 'Movies fetched', movies);
    }
    catch (err) {
        logger_1.logger.error(`[Movie] List error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Failed to fetch movies', 500, err.message);
    }
};
exports.getMovies = getMovies;
const getMovieById = async (req, res) => {
    try {
        const { id } = req.params;
        const movie = await client_1.prisma.movie.findUnique({ where: { id } });
        if (!movie) {
            return ApiResponse_1.ApiResponse.notFound(res, 'Movie not found');
        }
        return ApiResponse_1.ApiResponse.success(res, 'Movie fetched', movie);
    }
    catch (err) {
        logger_1.logger.error(`[Movie] Get error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Failed to fetch movie', 500, err.message);
    }
};
exports.getMovieById = getMovieById;
const updateMovie = async (req, res) => {
    try {
        const { id } = req.params;
        const data = req.body;
        const updateData = { ...data };
        if (data.release_date)
            updateData.release_date = new Date(data.release_date);
        const movie = await client_1.prisma.movie.update({
            where: { id },
            data: updateData,
        });
        logger_1.logger.info(`[Movie] Updated: ${movie.id}`);
        return ApiResponse_1.ApiResponse.success(res, 'Movie updated', movie);
    }
    catch (err) {
        logger_1.logger.error(`[Movie] Update error: ${err.message}`);
        if (err.code === 'P2025') {
            return ApiResponse_1.ApiResponse.notFound(res, 'Movie not found');
        }
        return ApiResponse_1.ApiResponse.error(res, 'Failed to update movie', 500, err.message);
    }
};
exports.updateMovie = updateMovie;
const deleteMovie = async (req, res) => {
    try {
        const { id } = req.params;
        await client_1.prisma.movie.delete({ where: { id } });
        logger_1.logger.info(`[Movie] Deleted: ${id}`);
        return ApiResponse_1.ApiResponse.success(res, 'Movie deleted', null);
    }
    catch (err) {
        logger_1.logger.error(`[Movie] Delete error: ${err.message}`);
        if (err.code === 'P2025') {
            return ApiResponse_1.ApiResponse.notFound(res, 'Movie not found');
        }
        return ApiResponse_1.ApiResponse.error(res, 'Failed to delete movie', 500, err.message);
    }
};
exports.deleteMovie = deleteMovie;
//# sourceMappingURL=movie.controller.js.map