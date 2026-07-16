import { Worker, Job } from 'bullmq';
import { redisConnection } from '../../config/redis';
import { EMAIL_QUEUE_NAME, EmailJobData } from '../emailQueue';
import { sendBookingConfirmationEmail } from '../../services/emailService';
import { emailLogService } from '../../services/emailLogService';
import { logger } from '../../utils/logger';

/**
 * BullMQ worker that processes booking confirmation email jobs.
 *
 * Lifecycle per job:
 *   1. Log "processing"
 *   2. Update email_logs → status 'retrying' (if attempt > 1) or keep 'queued'
 *   3. Render Handlebars template + send via Nodemailer
 *   4. On success → email_logs status 'sent'
 *   5. On failure → BullMQ retries up to 3 times with exponential backoff
 *      - each retry updates attempts + error_message
 *      - after final failure → email_logs status 'failed'
 */

export function startEmailWorker(): Worker<EmailJobData> {
  const worker = new Worker<EmailJobData>(
    EMAIL_QUEUE_NAME,
    async (job: Job<EmailJobData>) => {
      const { bookingId, to, payload } = job.data;
      const attempt = job.attemptsMade + 1; // 1-based

      logger.info(
        `[EmailWorker] Processing job ${job.id} for booking ${bookingId} (attempt ${attempt})`
      );

      // If this is a retry, mark the log as 'retrying'
      if (job.attemptsMade > 0) {
        await emailLogService.markRetrying(bookingId, attempt);
        logger.warn(`[EmailWorker] Retry attempt ${attempt} for booking ${bookingId}`);
      }

      try {
        await sendBookingConfirmationEmail(to, payload);
        await emailLogService.markSent(bookingId);

        logger.info(`[EmailWorker] Email Sent for booking ${bookingId}`);
        return { success: true, bookingId };
      } catch (err: any) {
        // Record the error but let BullMQ handle the retry
        await emailLogService.recordError(bookingId, err.message || String(err));
        logger.error(
          `[EmailWorker] Attempt ${attempt} failed for booking ${bookingId}: ${err.message}`
        );

        // Re-throw so BullMQ schedules the next attempt (with backoff)
        throw err;
      }
    },
    {
      connection: redisConnection as any,
      concurrency: 5, // process up to 5 emails in parallel
    }
  );

  // --- Worker event handlers -------------------------------------------------

  worker.on('completed', (job: Job<EmailJobData> | undefined) => {
    if (job) {
      logger.info(`[EmailWorker] Job ${job.id} completed for booking ${job.data.bookingId}`);
    }
  });

  worker.on('failed', async (job: Job<EmailJobData> | undefined, err: Error) => {
    if (!job) return;

    const { bookingId } = job.data;
    logger.error(
      `[EmailWorker] Job ${job.id} permanently failed for booking ${bookingId} after ${job.attemptsMade} attempts: ${err.message}`
    );

    // All retries exhausted → mark the email log as 'failed'
    try {
      await emailLogService.markFailed(bookingId, err.message);
      logger.error(`[EmailWorker] Email Failed for booking ${bookingId} — marked as failed`);
    } catch (logErr: any) {
      logger.error(`[EmailWorker] Failed to update email log for booking ${bookingId}: ${logErr.message}`);
    }
  });

  worker.on('error', (err: Error) => {
    logger.error(`[EmailWorker] Worker error: ${err.message}`);
  });

  logger.info(`[EmailWorker] Worker started, listening on queue "${EMAIL_QUEUE_NAME}"`);

  return worker;
}

export default startEmailWorker;
