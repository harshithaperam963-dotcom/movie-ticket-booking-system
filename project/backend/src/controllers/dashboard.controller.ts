import { Request, Response } from 'express';
import { prisma } from '../prisma/client';
import { ApiResponse } from '../utils/ApiResponse';
import { logger } from '../utils/logger';

/**
 * Admin dashboard stats.
 * Returns counts, revenue, recent bookings, and email delivery stats.
 */
export const getDashboardStats = async (req: Request, res: Response) => {
  try {
    const [
      totalUsers,
      totalMovies,
      totalTheatres,
      totalShows,
      totalBookings,
      confirmedBookings,
      cancelledBookings,
      revenueResult,
      emailStats,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.movie.count(),
      prisma.theatre.count(),
      prisma.show.count(),
      prisma.booking.count(),
      prisma.booking.count({ where: { status: 'confirmed' } }),
      prisma.booking.count({ where: { status: 'cancelled' } }),
      prisma.payment.aggregate({ _sum: { amount: true }, where: { status: 'success' } }),
      prisma.emailLog.groupBy({
        by: ['status'],
        _count: { status: true },
      }),
    ]);

    // Format email stats into an object { sent: N, failed: N, queued: N, retrying: N }
    const emailDelivery: Record<string, number> = {
      queued: 0,
      retrying: 0,
      sent: 0,
      failed: 0,
    };
    emailStats.forEach((s) => {
      emailDelivery[s.status] = s._count.status;
    });

    return ApiResponse.success(res, 'Dashboard stats fetched', {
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
  } catch (err: any) {
    logger.error(`[Dashboard] Stats error: ${err.message}`);
    return ApiResponse.error(res, 'Failed to fetch dashboard stats', 500, err.message);
  }
};

/**
 * Recent bookings (last 10).
 */
export const getRecentBookings = async (req: Request, res: Response) => {
  try {
    const bookings = await prisma.booking.findMany({
      orderBy: { created_at: 'desc' },
      take: 10,
      include: {
        show: { include: { movie: true, theatre: true, screen: true } },
        payment: true,
      },
    });

    return ApiResponse.success(res, 'Recent bookings fetched', bookings);
  } catch (err: any) {
    logger.error(`[Dashboard] Recent bookings error: ${err.message}`);
    return ApiResponse.error(res, 'Failed to fetch recent bookings', 500, err.message);
  }
};

/**
 * Top movies by number of bookings.
 */
export const getTopMovies = async (req: Request, res: Response) => {
  try {
    const topMovies = await prisma.booking.groupBy({
      by: ['show_id'],
      where: { status: 'confirmed' },
      _count: { show_id: true },
      orderBy: { _count: { show_id: 'desc' } },
      take: 5,
    });

    // Enrich with movie + show details
    const enriched = await Promise.all(
      topMovies.map(async (item) => {
        const show = await prisma.show.findUnique({
          where: { id: item.show_id },
          include: { movie: true },
        });
        return {
          movieId: show?.movie.id,
          movieTitle: show?.movie.title,
          posterUrl: show?.movie.poster_url,
          bookingsCount: item._count.show_id,
        };
      })
    );

    return ApiResponse.success(res, 'Top movies fetched', enriched);
  } catch (err: any) {
    logger.error(`[Dashboard] Top movies error: ${err.message}`);
    return ApiResponse.error(res, 'Failed to fetch top movies', 500, err.message);
  }
};

/**
 * Revenue over time (last 7 days, grouped by day).
 */
export const getRevenueStats = async (req: Request, res: Response) => {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const payments = await prisma.payment.findMany({
      where: {
        status: 'success',
        created_at: { gte: sevenDaysAgo },
      },
      select: { amount: true, created_at: true },
    });

    // Group by date
    const byDate: Record<string, number> = {};
    payments.forEach((p) => {
      const dateKey = p.created_at.toISOString().split('T')[0];
      byDate[dateKey] = (byDate[dateKey] || 0) + p.amount;
    });

    const revenue = Object.entries(byDate)
      .map(([date, amount]) => ({ date, amount }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return ApiResponse.success(res, 'Revenue stats fetched', revenue);
  } catch (err: any) {
    logger.error(`[Dashboard] Revenue error: ${err.message}`);
    return ApiResponse.error(res, 'Failed to fetch revenue stats', 500, err.message);
  }
};
