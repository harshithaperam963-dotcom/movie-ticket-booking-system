"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getBookedSeats = exports.deleteShow = exports.updateShow = exports.getShowById = exports.getShows = exports.createShow = exports.updateShowSchema = exports.createShowSchema = void 0;
const zod_1 = require("zod");
const client_1 = require("../prisma/client");
const ApiResponse_1 = require("../utils/ApiResponse");
const logger_1 = require("../utils/logger");
exports.createShowSchema = zod_1.z.object({
    movie_id: zod_1.z.string().uuid('Invalid movie_id'),
    theatre_id: zod_1.z.string().uuid('Invalid theatre_id'),
    screen_id: zod_1.z.string().uuid('Invalid screen_id'),
    show_date: zod_1.z.string(),
    show_time: zod_1.z.string(),
    price_per_seat: zod_1.z.number().positive('Price must be positive'),
});
exports.updateShowSchema = exports.createShowSchema.partial();
const createShow = async (req, res) => {
    try {
        const { movie_id, theatre_id, screen_id, show_date, show_time, price_per_seat } = req.body;
        const [movie, theatre, screen] = await Promise.all([
            client_1.prisma.movie.findUnique({ where: { id: movie_id } }),
            client_1.prisma.theatre.findUnique({ where: { id: theatre_id } }),
            client_1.prisma.screen.findUnique({ where: { id: screen_id } }),
        ]);
        if (!movie)
            return ApiResponse_1.ApiResponse.notFound(res, 'Movie not found');
        if (!theatre)
            return ApiResponse_1.ApiResponse.notFound(res, 'Theatre not found');
        if (!screen)
            return ApiResponse_1.ApiResponse.notFound(res, 'Screen not found');
        if (screen.theatre_id !== theatre_id) {
            return ApiResponse_1.ApiResponse.badRequest(res, 'Screen does not belong to the specified theatre');
        }
        const show = await client_1.prisma.show.create({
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
        logger_1.logger.info(`[Show] Created: ${show.id} for movie ${movie.title}`);
        return ApiResponse_1.ApiResponse.created(res, 'Show created', show);
    }
    catch (err) {
        logger_1.logger.error(`[Show] Create error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Failed to create show', 500, err.message);
    }
};
exports.createShow = createShow;
const getShows = async (req, res) => {
    try {
        const { movieId, theatreId, date } = req.query;
        const where = {};
        if (movieId)
            where.movie_id = movieId;
        if (theatreId)
            where.theatre_id = theatreId;
        if (date) {
            const start = new Date(date);
            const end = new Date(start);
            end.setDate(end.getDate() + 1);
            where.show_date = { gte: start, lt: end };
        }
        const shows = await client_1.prisma.show.findMany({
            where,
            orderBy: { show_date: 'asc' },
            include: { movie: true, theatre: true, screen: true },
        });
        return ApiResponse_1.ApiResponse.success(res, 'Shows fetched', shows);
    }
    catch (err) {
        logger_1.logger.error(`[Show] List error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Failed to fetch shows', 500, err.message);
    }
};
exports.getShows = getShows;
const getShowById = async (req, res) => {
    try {
        const { id } = req.params;
        const show = await client_1.prisma.show.findUnique({
            where: { id },
            include: { movie: true, theatre: true, screen: true },
        });
        if (!show)
            return ApiResponse_1.ApiResponse.notFound(res, 'Show not found');
        return ApiResponse_1.ApiResponse.success(res, 'Show fetched', show);
    }
    catch (err) {
        logger_1.logger.error(`[Show] Get error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Failed to fetch show', 500, err.message);
    }
};
exports.getShowById = getShowById;
const updateShow = async (req, res) => {
    try {
        const { id } = req.params;
        const data = { ...req.body };
        if (data.show_date)
            data.show_date = new Date(data.show_date);
        const show = await client_1.prisma.show.update({ where: { id }, data, include: { movie: true, theatre: true, screen: true } });
        logger_1.logger.info(`[Show] Updated: ${show.id}`);
        return ApiResponse_1.ApiResponse.success(res, 'Show updated', show);
    }
    catch (err) {
        logger_1.logger.error(`[Show] Update error: ${err.message}`);
        if (err.code === 'P2025')
            return ApiResponse_1.ApiResponse.notFound(res, 'Show not found');
        return ApiResponse_1.ApiResponse.error(res, 'Failed to update show', 500, err.message);
    }
};
exports.updateShow = updateShow;
const deleteShow = async (req, res) => {
    try {
        const { id } = req.params;
        await client_1.prisma.show.delete({ where: { id } });
        logger_1.logger.info(`[Show] Deleted: ${id}`);
        return ApiResponse_1.ApiResponse.success(res, 'Show deleted', null);
    }
    catch (err) {
        logger_1.logger.error(`[Show] Delete error: ${err.message}`);
        if (err.code === 'P2025')
            return ApiResponse_1.ApiResponse.notFound(res, 'Show not found');
        return ApiResponse_1.ApiResponse.error(res, 'Failed to delete show', 500, err.message);
    }
};
exports.deleteShow = deleteShow;
const getBookedSeats = async (req, res) => {
    try {
        const { id } = req.params;
        const bookings = await client_1.prisma.booking.findMany({
            where: { show_id: id, status: 'confirmed' },
            select: { seat_numbers: true },
        });
        const bookedSeats = bookings.flatMap((b) => b.seat_numbers);
        return ApiResponse_1.ApiResponse.success(res, 'Booked seats fetched', { bookedSeats });
    }
    catch (err) {
        logger_1.logger.error(`[Show] Booked seats error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Failed to fetch booked seats', 500, err.message);
    }
};
exports.getBookedSeats = getBookedSeats;
//# sourceMappingURL=show.controller.js.map