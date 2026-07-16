import { Queue } from 'bullmq';
import { redisConnection } from '../config/redis';
import { logger } from '../utils/logger';

/**
 * BullMQ queue for booking confirmation emails.
 * The worker in `queue/workers/emailWorker.ts` consumes from this queue.
 */

export const EMAIL_QUEUE_NAME = 'email-queue';

export interface EmailJobData {
  bookingId: string;
  to: string;
  payload: {
    bookingId: string;
    paymentId: string;
    customerName: string;
    movieTitle: string;
    theatreName: string;
    screenNumber: number;
    showDate: string;
    showTime: string;
    seatNumbers: string[];
    totalAmount: number;
    posterUrl?: string | null;
  };
}

// Cast the connection to avoid a type mismatch between the top-level ioredis
// and the copy bundled inside bullmq's node_modules.
export const emailQueue = new Queue<EmailJobData>(EMAIL_QUEUE_NAME, {
  connection: redisConnection as any,
  defaultJobOptions: {
    attempts: 3, // 3 retries with exponential backoff
    backoff: {
      type: 'exponential',
      delay: 5000, // 5s, 10s, 20s
    },
    removeOnComplete: { count: 100, age: 3600 }, // keep last 100 completed jobs for 1h
    removeOnFail: { count: 500 }, // keep last 500 failed jobs for debugging
  },
});

emailQueue.on('error', (err: Error) => {
  logger.error(`[EmailQueue] Queue error: ${err.message}`);
});

/**
 * Helper to enqueue a booking confirmation email.
 */
export async function enqueueBookingEmail(data: EmailJobData): Promise<void> {
  await emailQueue.add('send-booking-confirmation', data as any);
  logger.info(`[EmailQueue] Job enqueued for booking ${data.bookingId} → ${data.to}`);
}

export default emailQueue;
