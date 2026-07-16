"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRevenueStats = exports.getTopMovies = exports.getRecentBookings = exports.getDashboardStats = void 0;
const client_1 = require("../prisma/client");
const ApiResponse_1 = require("../utils/ApiResponse");
const logger_1 = require("../utils/logger");
const getDashboardStats = async (req, res) => {
    try {
        const [totalUsers, totalMovies, totalTheatres, totalShows, totalBookings, confirmedBookings, cancelledBookings, revenueResult, emailStats,] = await Promise.all([
            client_1.prisma.user.count(),
            client_1.prisma.movie.count(),
            client_1.prisma.theatre.count(),
            client_1.prisma.show.count(),
            client_1.prisma.booking.count(),
            client_1.prisma.booking.count({ where: { status: 'confirmed' } }),
            client_1.prisma.booking.count({ where: { status: 'cancelled' } }),
            client_1.prisma.payment.aggregate({ _sum: { amount: true }, where: { status: 'success' } }),
            client_1.prisma.emailLog.groupBy({
                by: ['status'],
                _count: { status: true },
            }),
        ]);
        const emailDelivery = {
            queued: 0,
            retrying: 0,
            sent: 0,
            failed: 0,
        };
        emailStats.forEach((s) => {
            emailDelivery[s.status] = s._count.status;
        });
        return ApiResponse_1.ApiResponse.success(res, 'Dashboard stats fetched', {
            counts: {
                users: totalUsers,
                movies: totalMovies,
                theatres: totalTheatres,
                shows: totalShows,
                bookings: totalBookings,
                confirmedBookings,
                cancelledBookings,
            },
            revenue: revenueResult._sum.amount || 0,
            emailDelivery,
        });
    }
    catch (err) {
        logger_1.logger.error(`[Dashboard] Stats error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Failed to fetch dashboard stats', 500, err.message);
    }
};
exports.getDashboardStats = getDashboardStats;
const getRecentBookings = async (req, res) => {
    try {
        const bookings = await client_1.prisma.booking.findMany({
            orderBy: { created_at: 'desc' },
            take: 10,
            include: {
                show: { include: { movie: true, theatre: true, screen: true } },
                payment: true,
            },
        });
        return ApiResponse_1.ApiResponse.success(res, 'Recent bookings fetched', bookings);
    }
    catch (err) {
        logger_1.logger.error(`[Dashboard] Recent bookings error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Failed to fetch recent bookings', 500, err.message);
    }
};
exports.getRecentBookings = getRecentBookings;
const getTopMovies = async (req, res) => {
    try {
        const topMovies = await client_1.prisma.booking.groupBy({
            by: ['show_id'],
            where: { status: 'confirmed' },
            _count: { show_id: true },
            orderBy: { _count: { show_id: 'desc' } },
            take: 5,
        });
        const enriched = await Promise.all(topMovies.map(async (item) => {
            const show = await client_1.prisma.show.findUnique({
                where: { id: item.show_id },
                include: { movie: true },
            });
            return {
                movieId: show?.movie.id,
                movieTitle: show?.movie.title,
                posterUrl: show?.movie.poster_url,
                bookingsCount: item._count.show_id,
            };
        }));
        return ApiResponse_1.ApiResponse.success(res, 'Top movies fetched', enriched);
    }
    catch (err) {
        logger_1.logger.error(`[Dashboard] Top movies error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Failed to fetch top movies', 500, err.message);
    }
};
exports.getTopMovies = getTopMovies;
const getRevenueStats = async (req, res) => {
    try {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        const payments = await client_1.prisma.payment.findMany({
            where: {
                status: 'success',
                created_at: { gte: sevenDaysAgo },
            },
            select: { amount: true, created_at: true },
        });
        const byDate = {};
        payments.forEach((p) => {
            const dateKey = p.created_at.toISOString().split('T')[0];
            byDate[dateKey] = (byDate[dateKey] || 0) + p.amount;
        });
        const revenue = Object.entries(byDate)
            .map(([date, amount]) => ({ date, amount }))
            .sort((a, b) => a.date.localeCompare(b.date));
        return ApiResponse_1.ApiResponse.success(res, 'Revenue stats fetched', revenue);
    }
    catch (err) {
        logger_1.logger.error(`[Dashboard] Revenue error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Failed to fetch revenue stats', 500, err.message);
    }
};
exports.getRevenueStats = getRevenueStats;
//# sourceMappingURL=dashboard.controller.js.map