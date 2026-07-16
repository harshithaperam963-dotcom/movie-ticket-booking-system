import { Request, Response } from 'express';
import { prisma } from '../prisma/client';
import { ApiResponse } from '../utils/ApiResponse';
import { logger } from '../utils/logger';
import { emailLogService } from '../services/emailLogService';
import { emailQueue } from '../queue/emailQueue';

// ---------------------------------------------------------------------------
// Controllers
// ---------------------------------------------------------------------------

/**
 * List all email logs (admin only).
 */
export const getEmailLogs = async (req: Request, res: Response) => {
  try {
    const { status } = req.query;
    let logs;
    if (status && typeof status === 'string') {
      logs = await prisma.emailLog.findMany({
        where: { status },
        orderBy: { created_at: 'desc' },
        take: 200,
        include: { booking: true },
      });
    } else {
      logs = await emailLogService.list(200);
    }
    return ApiResponse.success(res, 'Email logs fetched', logs);
  } catch (err: any) {
    logger.error(`[EmailLog] List error: ${err.message}`);
    return ApiResponse.error(res, 'Failed to fetch email logs', 500, err.message);
  }
};

/**
 * Get a single email log by booking ID.
 */
export const getEmailLogByBookingId = async (req: Request, res: Response) => {
  try {
    const { bookingId } = req.params;
    const log = await prisma.emailLog.findUnique({
      where: { booking_id: bookingId },
      include: { booking: true },
    });

    if (!log) return ApiResponse.notFound(res, 'Email log not found for this booking');

    return ApiResponse.success(res, 'Email log fetched', log);
  } catch (err: any) {
    logger.error(`[EmailLog] Get error: ${err.message}`);
    return ApiResponse.error(res, 'Failed to fetch email log', 500, err.message);
  }
};

/**
 * Manually re-queue a failed email for a given booking.
 * Resets the email_log status to 'queued' and adds a new job to the queue.
 */
export const retryEmail = async (req: Request, res: Response) => {
  try {
    const { bookingId } = req.params;

    const log = await prisma.emailLog.findUnique({
      where: { booking_id: bookingId },
      include: {
        booking: {
          include: { show: { include: { movie: true, theatre: true, screen: true } } },
        },
      },
    });

    if (!log) return ApiResponse.notFound(res, 'Email log not found');

    const booking = log.booking;
    const show = booking.show;
    const payment = await prisma.payment.findUnique({ where: { booking_id: bookingId } });

    // Reset the log
    await prisma.emailLog.update({
      where: { booking_id: bookingId },
      data: { status: 'queued', error_message: null, last_attempt_at: new Date() },
    });

    // Re-enqueue with full payload
    await emailQueue.add('send-booking-confirmation', {
      bookingId: booking.id,
      to: log.recipient_email,
      payload: {
        bookingId: booking.id,
        paymentId: payment?.payment_id || 'N/A',
        customerName: booking.customer_name,
        movieTitle: show.movie.title,
        theatreName: show.theatre.name,
        screenNumber: show.screen.screen_number,
        showDate: show.show_date.toISOString().split('T')[0],
        showTime: show.show_time,
        seatNumbers: booking.seat_numbers,
        totalAmount: booking.total_amount,
        posterUrl: show.movie.poster_url,
      },
    } as any);

    logger.info(`[EmailLog] Manual retry queued for booking ${bookingId}`);
    return ApiResponse.success(res, 'Email retry queued', null);
  } catch (err: any) {
    logger.error(`[EmailLog] Retry error: ${err.message}`);
    return ApiResponse.error(res, 'Failed to retry email', 500, err.message);
  }
};

/**
 * Queue health check — returns queue counts.
 */
export const getQueueStatus = async (req: Request, res: Response) => {
  try {
    const counts = await emailQueue.getJobCounts(
      'waiting',
      'active',
      'completed',
      'failed',
      'delayed',
      'paused'
    );

    return ApiResponse.success(res, 'Queue status fetched', {
      waiting: counts.waiting,
      active: counts.active,
      completed: counts.completed,
      failed: counts.failed,
      delayed: counts.delayed,
      paused: counts.paused,
    });
  } catch (err: any) {
    logger.error(`[EmailLog] Queue status error: ${err.message}`);
    return ApiResponse.error(res, 'Failed to fetch queue status', 500, err.message);
  }
};
