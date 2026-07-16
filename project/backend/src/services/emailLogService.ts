import { prisma } from '../prisma/client';
import { logger } from '../utils/logger';

/**
 * CRUD helpers for the `email_logs` table.
 * The booking controller creates a 'queued' row; the worker updates it
 * as it retries / succeeds / fails.
 */
export const emailLogService = {
  /**
   * Create a new email log entry with status 'queued'.
   */
  async create(data: { bookingId: string; recipientEmail: string }) {
    return prisma.emailLog.create({
      data: {
        booking_id: data.bookingId,
        recipient_email: data.recipientEmail,
        status: 'queued',
        attempts: 0,
      },
    });
  },

  /**
   * Mark the email as currently retrying.
   */
  async markRetrying(bookingId: string, attempts: number) {
    return prisma.emailLog.update({
      where: { booking_id: bookingId },
      data: {
        status: 'retrying',
        attempts,
        last_attempt_at: new Date(),
      },
    });
  },

  /**
   * Mark the email as successfully sent.
   */
  async markSent(bookingId: string) {
    return prisma.emailLog.update({
      where: { booking_id: bookingId },
      data: {
        status: 'sent',
        last_attempt_at: new Date(),
      },
    });
  },

  /**
   * Mark the email as permanently failed.
   */
  async markFailed(bookingId: string, errorMessage: string) {
    return prisma.emailLog.update({
      where: { booking_id: bookingId },
      data: {
        status: 'failed',
        error_message: errorMessage,
        last_attempt_at: new Date(),
      },
    });
  },

  /**
   * Record an error on the latest attempt (without changing status).
   */
  async recordError(bookingId: string, errorMessage: string) {
    return prisma.emailLog.update({
      where: { booking_id: bookingId },
      data: {
        error_message: errorMessage,
        last_attempt_at: new Date(),
      },
    });
  },

  /**
   * Fetch all email logs (for dashboard / debugging).
   */
  async list(limit = 100) {
    return prisma.emailLog.findMany({
      orderBy: { created_at: 'desc' },
      take: limit,
      include: { booking: true },
    });
  },
};

export default emailLogService;
