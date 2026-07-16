"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.startEmailWorker = startEmailWorker;
const bullmq_1 = require("bullmq");
const redis_1 = require("../../config/redis");
const emailQueue_1 = require("../emailQueue");
const emailService_1 = require("../../services/emailService");
const emailLogService_1 = require("../../services/emailLogService");
const logger_1 = require("../../utils/logger");
function startEmailWorker() {
    const worker = new bullmq_1.Worker(emailQueue_1.EMAIL_QUEUE_NAME, async (job) => {
        const { bookingId, to, payload } = job.data;
        const attempt = job.attemptsMade + 1;
        logger_1.logger.info(`[EmailWorker] Processing job ${job.id} for booking ${bookingId} (attempt ${attempt})`);
        if (job.attemptsMade > 0) {
            await emailLogService_1.emailLogService.markRetrying(bookingId, attempt);
            logger_1.logger.warn(`[EmailWorker] Retry attempt ${attempt} for booking ${bookingId}`);
        }
        try {
            await (0, emailService_1.sendBookingConfirmationEmail)(to, payload);
            await emailLogService_1.emailLogService.markSent(bookingId);
            logger_1.logger.info(`[EmailWorker] Email Sent for booking ${bookingId}`);
            return { success: true, bookingId };
        }
        catch (err) {
            await emailLogService_1.emailLogService.recordError(bookingId, err.message || String(err));
            logger_1.logger.error(`[EmailWorker] Attempt ${attempt} failed for booking ${bookingId}: ${err.message}`);
            throw err;
        }
    }, {
        connection: redis_1.redisConnection,
        concurrency: 5,
    });
    worker.on('completed', (job) => {
        if (job) {
            logger_1.logger.info(`[EmailWorker] Job ${job.id} completed for booking ${job.data.bookingId}`);
        }
    });
    worker.on('failed', async (job, err) => {
        if (!job)
            return;
        const { bookingId } = job.data;
        logger_1.logger.error(`[EmailWorker] Job ${job.id} permanently failed for booking ${bookingId} after ${job.attemptsMade} attempts: ${err.message}`);
        try {
            await emailLogService_1.emailLogService.markFailed(bookingId, err.message);
            logger_1.logger.error(`[EmailWorker] Email Failed for booking ${bookingId} — marked as failed`);
        }
        catch (logErr) {
            logger_1.logger.error(`[EmailWorker] Failed to update email log for booking ${bookingId}: ${logErr.message}`);
        }
    });
    worker.on('error', (err) => {
        logger_1.logger.error(`[EmailWorker] Worker error: ${err.message}`);
    });
    logger_1.logger.info(`[EmailWorker] Worker started, listening on queue "${emailQueue_1.EMAIL_QUEUE_NAME}"`);
    return worker;
}
exports.default = startEmailWorker;
//# sourceMappingURL=emailWorker.js.map