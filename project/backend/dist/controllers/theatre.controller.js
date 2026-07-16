"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getScreensByTheatre = exports.createScreen = exports.deleteTheatre = exports.updateTheatre = exports.getTheatreById = exports.getTheatres = exports.createTheatre = exports.createScreenSchema = exports.updateTheatreSchema = exports.createTheatreSchema = void 0;
const zod_1 = require("zod");
const client_1 = require("../prisma/client");
const ApiResponse_1 = require("../utils/ApiResponse");
const logger_1 = require("../utils/logger");
exports.createTheatreSchema = zod_1.z.object({
    name: zod_1.z.string().min(1, 'Theatre name is required'),
    address: zod_1.z.string().optional(),
    city: zod_1.z.string().optional(),
});
exports.updateTheatreSchema = exports.createTheatreSchema.partial();
exports.createScreenSchema = zod_1.z.object({
    theatre_id: zod_1.z.string().uuid('Invalid theatre_id'),
    screen_number: zod_1.z.number().int().positive(),
    rows_count: zod_1.z.number().int().positive(),
    seats_per_row: zod_1.z.number().int().positive(),
});
const createTheatre = async (req, res) => {
    try {
        const { name, address, city } = req.body;
        const theatre = await client_1.prisma.theatre.create({
            data: { name, address, city },
        });
        logger_1.logger.info(`[Theatre] Created: ${theatre.name} (${theatre.id})`);
        return ApiResponse_1.ApiResponse.created(res, 'Theatre created', theatre);
    }
    catch (err) {
        logger_1.logger.error(`[Theatre] Create error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Failed to create theatre', 500, err.message);
    }
};
exports.createTheatre = createTheatre;
const getTheatres = async (req, res) => {
    try {
        const theatres = await client_1.prisma.theatre.findMany({
            orderBy: { created_at: 'desc' },
            include: { screens: true },
        });
        return ApiResponse_1.ApiResponse.success(res, 'Theatres fetched', theatres);
    }
    catch (err) {
        logger_1.logger.error(`[Theatre] List error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Failed to fetch theatres', 500, err.message);
    }
};
exports.getTheatres = getTheatres;
const getTheatreById = async (req, res) => {
    try {
        const { id } = req.params;
        const theatre = await client_1.prisma.theatre.findUnique({
            where: { id },
            include: { screens: true },
        });
        if (!theatre)
            return ApiResponse_1.ApiResponse.notFound(res, 'Theatre not found');
        return ApiResponse_1.ApiResponse.success(res, 'Theatre fetched', theatre);
    }
    catch (err) {
        logger_1.logger.error(`[Theatre] Get error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Failed to fetch theatre', 500, err.message);
    }
};
exports.getTheatreById = getTheatreById;
const updateTheatre = async (req, res) => {
    try {
        const { id } = req.params;
        const theatre = await client_1.prisma.theatre.update({ where: { id }, data: req.body });
        logger_1.logger.info(`[Theatre] Updated: ${theatre.id}`);
        return ApiResponse_1.ApiResponse.success(res, 'Theatre updated', theatre);
    }
    catch (err) {
        logger_1.logger.error(`[Theatre] Update error: ${err.message}`);
        if (err.code === 'P2025')
            return ApiResponse_1.ApiResponse.notFound(res, 'Theatre not found');
        return ApiResponse_1.ApiResponse.error(res, 'Failed to update theatre', 500, err.message);
    }
};
exports.updateTheatre = updateTheatre;
const deleteTheatre = async (req, res) => {
    try {
        const { id } = req.params;
        await client_1.prisma.theatre.delete({ where: { id } });
        logger_1.logger.info(`[Theatre] Deleted: ${id}`);
        return ApiResponse_1.ApiResponse.success(res, 'Theatre deleted', null);
    }
    catch (err) {
        logger_1.logger.error(`[Theatre] Delete error: ${err.message}`);
        if (err.code === 'P2025')
            return ApiResponse_1.ApiResponse.notFound(res, 'Theatre not found');
        return ApiResponse_1.ApiResponse.error(res, 'Failed to delete theatre', 500, err.message);
    }
};
exports.deleteTheatre = deleteTheatre;
const createScreen = async (req, res) => {
    try {
        const { theatre_id, screen_number, rows_count, seats_per_row } = req.body;
        const theatre = await client_1.prisma.theatre.findUnique({ where: { id: theatre_id } });
        if (!theatre)
            return ApiResponse_1.ApiResponse.notFound(res, 'Theatre not found');
        const screen = await client_1.prisma.screen.create({
            data: { theatre_id, screen_number, rows_count, seats_per_row },
        });
        logger_1.logger.info(`[Screen] Created: screen ${screen.screen_number} for theatre ${theatre_id}`);
        return ApiResponse_1.ApiResponse.created(res, 'Screen created', screen);
    }
    catch (err) {
        logger_1.logger.error(`[Screen] Create error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Failed to create screen', 500, err.message);
    }
};
exports.createScreen = createScreen;
const getScreensByTheatre = async (req, res) => {
    try {
        const { theatreId } = req.params;
        const screens = await client_1.prisma.screen.findMany({
            where: { theatre_id: theatreId },
            orderBy: { screen_number: 'asc' },
        });
        return ApiResponse_1.ApiResponse.success(res, 'Screens fetched', screens);
    }
    catch (err) {
        logger_1.logger.error(`[Screen] List error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Failed to fetch screens', 500, err.message);
    }
};
exports.getScreensByTheatre = getScreensByTheatre;
//# sourceMappingURL=theatre.controller.js.map