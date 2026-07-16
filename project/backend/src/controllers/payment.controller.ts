import { Request, Response } from 'express';
import { prisma } from '../prisma/client';
import { ApiResponse } from '../utils/ApiResponse';
import { logger } from '../utils/logger';

// ---------------------------------------------------------------------------
// Controllers
// ---------------------------------------------------------------------------

/**
 * Get all payments (admin) or payments for the authenticated user's bookings.
 */
export const getPayments = async (req: Request, res: Response) => {
  try {
    let where: any = {};

    if (!req.user?.is_admin) {
      // Non-admin: only payments for their own bookings
      where = { booking: { user_id: req.user!.userId } };
    }

    const payments = await prisma.payment.findMany({
      where,
      orderBy: { created_at: 'desc' },
      include: { booking: true },
    });

    return ApiResponse.success(res, 'Payments fetched', payments);
  } catch (err: any) {
    logger.error(`[Payment] List error: ${err.message}`);
    return ApiResponse.error(res, 'Failed to fetch payments', 500, err.message);
  }
};

export const getPaymentById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const payment = await prisma.payment.findUnique({
      where: { id },
      include: { booking: true },
    });

    if (!payment) return ApiResponse.notFound(res, 'Payment not found');

    if (!req.user?.is_admin && payment.booking.user_id !== req.user?.userId) {
      return ApiResponse.forbidden(res, 'Access denied');
    }

    return ApiResponse.success(res, 'Payment fetched', payment);
  } catch (err: any) {
    logger.error(`[Payment] Get error: ${err.message}`);
    return ApiResponse.error(res, 'Failed to fetch payment', 500, err.message);
  }
};

/**
 * Get payment by booking ID.
 */
export const getPaymentByBookingId = async (req: Request, res: Response) => {
  try {
    const { bookingId } = req.params;
    const payment = await prisma.payment.findUnique({
      where: { booking_id: bookingId },
      include: { booking: true },
    });

    if (!payment) return ApiResponse.notFound(res, 'Payment not found for this booking');

    if (!req.user?.is_admin && payment.booking.user_id !== req.user?.userId) {
      return ApiResponse.forbidden(res, 'Access denied');
    }

    return ApiResponse.success(res, 'Payment fetched', payment);
  } catch (err: any) {
    logger.error(`[Payment] Get by booking error: ${err.message}`);
    return ApiResponse.error(res, 'Failed to fetch payment', 500, err.message);
  }
};

/**
 * Manually update payment status (admin only).
 */
export const updatePaymentStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['success', 'failed', 'pending'];
    if (!validStatuses.includes(status)) {
      return ApiResponse.badRequest(res, 'Invalid status. Allowed: success, failed, pending');
    }

    const payment = await prisma.payment.update({
      where: { id },
      data: { status },
    });

    logger.info(`[Payment] Status updated: ${payment.id} → ${status}`);
    return ApiResponse.success(res, 'Payment status updated', payment);
  } catch (err: any) {
    logger.error(`[Payment] Update status error: ${err.message}`);
    if (err.code === 'P2025') return ApiResponse.notFound(res, 'Payment not found');
    return ApiResponse.error(res, 'Failed to update payment status', 500, err.message);
  }
};
