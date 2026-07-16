import { Request, Response } from 'express';
import { z } from 'zod';
import crypto from 'crypto';
import { prisma } from '../prisma/client';
import { ApiResponse } from '../utils/ApiResponse';
import { logger } from '../utils/logger';
import { emailLogService } from '../services/emailLogService';
import { enqueueBookingEmail } from '../queue/emailQueue';

// ---------------------------------------------------------------------------
// Zod schemas
// ---------------------------------------------------------------------------
export const createBookingSchema = z.object({
  show_id: z.string().uuid('Invalid show_id'),
  customer_name: z.string().min(1, 'Customer name is required'),
  customer_email: z.string().email('Invalid customer email'),
  customer_phone: z.string().optional(),
  seat_numbers: z.array(z.string().min(1)).min(1, 'At least one seat is required'),
  // payment fields
  payment_method: z.string().optional().default('card'),
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatDate(d: Date): string {
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatTime(timeStr: string): string {
  // timeStr like "19:30"
  const [h, m] = timeStr.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

// ---------------------------------------------------------------------------
// Controllers
// ---------------------------------------------------------------------------

/**
 * CRITICAL booking flow:
 *  1. Validate show exists + seats are not already booked
 *  2. Save booking to PostgreSQL
 *  3. Save payment record
 *  4. Create email_log entry with status 'queued'
 *  5. Push email job to BullMQ queue
 *  6. Return success IMMEDIATELY (never wait for email)
 */
export const createBooking = async (req: Request, res: Response) => {
  const {
    show_id,
    customer_name,
    customer_email,
    customer_phone,
    seat_numbers,
    payment_method,
  } = req.body;

  // Use a transaction for steps 1-4 so they're atomic
  try {
    const result = await prisma.$transaction(async (tx) => {
      // 1. Fetch the show with related data
      const show = await tx.show.findUnique({
        where: { id: show_id },
        include: { movie: true, theatre: true, screen: true },
      });

      if (!show) {
        throw new Error('SHOW_NOT_FOUND');
      }

      // 2. Check for already-booked seats (double-booking prevention)
      const existingBookings = await tx.booking.findMany({
        where: { show_id, status: 'confirmed' },
        select: { seat_numbers: true },
      });

      const alreadyBooked = existingBookings
        .flatMap((b) => b.seat_numbers)
        .filter((s) => seat_numbers.includes(s));

      if (alreadyBooked.length > 0) {
        throw new Error(`SEATS_ALREADY_BOOKED:${alreadyBooked.join(', ')}`);
      }

      // 3. Calculate total
      const total_amount = seat_numbers.length * show.price_per_seat;

      // 4. Create booking
      const booking = await tx.booking.create({
        data: {
          user_id: req.user?.userId || null,
          show_id,
          customer_name,
          customer_email,
          customer_phone,
          seat_numbers,
          total_amount,
          status: 'confirmed',
        },
      });

      logger.info(`[Booking] Booking Created: ${booking.id} for show ${show_id}`);

      // 5. Create payment record
      const payment = await tx.payment.create({
        data: {
          booking_id: booking.id,
          payment_id: `PAY_${crypto.randomBytes(8).toString('hex')}`,
          amount: total_amount,
          method: payment_method,
          status: 'success',
        },
      });

      logger.info(`[Booking] Payment saved: ${payment.payment_id} for booking ${booking.id}`);

      // 6. Create email_log entry with status 'queued'
      const emailLog = await tx.emailLog.create({
        data: {
          booking_id: booking.id,
          recipient_email: customer_email,
          status: 'queued',
          attempts: 0,
        },
      });

      logger.info(`[Booking] Email Queued: email_log ${emailLog.id} for booking ${booking.id}`);

      return { booking, payment, show, total_amount };
    });

    // --- Transaction committed. Now enqueue the email (outside the txn) ---

    const { booking, payment, show, total_amount } = result;

    try {
      await enqueueBookingEmail({
        bookingId: booking.id,
        to: customer_email,
        payload: {
          bookingId: booking.id,
          paymentId: payment.payment_id,
          customerName: customer_name,
          movieTitle: show.movie.title,
          theatreName: show.theatre.name,
          screenNumber: show.screen.screen_number,
          showDate: formatDate(show.show_date),
          showTime: formatTime(show.show_time),
          seatNumbers: seat_numbers,
          totalAmount: total_amount,
          posterUrl: show.movie.poster_url,
        },
      });
    } catch (emailErr: any) {
      // Email queue failure should NOT fail the booking response.
      // The email_log row already exists with status 'queued' and can be retried manually.
      logger.error(
        `[Booking] Failed to enqueue email for booking ${booking.id}: ${emailErr.message}`
      );
    }

    logger.info(`[Booking] Booking Success: ${booking.id}`);

    // 7. Return success IMMEDIATELY
    return ApiResponse.created(res, 'Booking created successfully', {
      booking,
      payment,
      emailStatus: 'queued',
    });
  } catch (err: any) {
    if (err.message === 'SHOW_NOT_FOUND') {
      return ApiResponse.notFound(res, 'Show not found');
    }
    if (err.message.startsWith('SEATS_ALREADY_BOOKED:')) {
      const seats = err.message.split(':')[1];
      return ApiResponse.conflict(res, `Seats already booked: ${seats}`);
    }
    logger.error(`[Booking] Create error: ${err.message}`);
    return ApiResponse.error(res, 'Failed to create booking', 500, err.message);
  }
};

/**
 * Get bookings for the authenticated user (or all if admin).
 */
export const getBookings = async (req: Request, res: Response) => {
  try {
    const where: any = {};
    if (!req.user?.is_admin) {
      where.user_id = req.user!.userId;
    }

    const bookings = await prisma.booking.findMany({
      where,
      orderBy: { created_at: 'desc' },
      include: {
        show: { include: { movie: true, theatre: true, screen: true } },
        payment: true,
      },
    });

    return ApiResponse.success(res, 'Bookings fetched', bookings);
  } catch (err: any) {
    logger.error(`[Booking] List error: ${err.message}`);
    return ApiResponse.error(res, 'Failed to fetch bookings', 500, err.message);
  }
};

export const getBookingById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        show: { include: { movie: true, theatre: true, screen: true } },
        payment: true,
        emailLog: true,
      },
    });

    if (!booking) return ApiResponse.notFound(res, 'Booking not found');

    // Non-admin users can only see their own bookings
    if (!req.user?.is_admin && booking.user_id !== req.user?.userId) {
      return ApiResponse.forbidden(res, 'Access denied');
    }

    return ApiResponse.success(res, 'Booking fetched', booking);
  } catch (err: any) {
    logger.error(`[Booking] Get error: ${err.message}`);
    return ApiResponse.error(res, 'Failed to fetch booking', 500, err.message);
  }
};

export const cancelBooking = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const booking = await prisma.booking.findUnique({ where: { id } });

    if (!booking) return ApiResponse.notFound(res, 'Booking not found');
    if (!req.user?.is_admin && booking.user_id !== req.user?.userId) {
      return ApiResponse.forbidden(res, 'Access denied');
    }
    if (booking.status === 'cancelled') {
      return ApiResponse.badRequest(res, 'Booking already cancelled');
    }

    const updated = await prisma.booking.update({
      where: { id },
      data: { status: 'cancelled' },
    });

    logger.info(`[Booking] Cancelled: ${id}`);
    return ApiResponse.success(res, 'Booking cancelled', updated);
  } catch (err: any) {
    logger.error(`[Booking] Cancel error: ${err.message}`);
    return ApiResponse.error(res, 'Failed to cancel booking', 500, err.message);
  }
};
