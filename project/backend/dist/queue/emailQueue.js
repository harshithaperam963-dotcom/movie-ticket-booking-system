"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.emailQueue = exports.EMAIL_QUEUE_NAME = void 0;
exports.enqueueBookingEmail = enqueueBookingEmail;
const bullmq_1 = require("bullmq");
const redis_1 = require("../config/redis");
const logger_1 = require("../utils/logger");
exports.EMAIL_QUEUE_NAME = 'email-queue';
exports.emailQueue = new bullmq_1.Queue(exports.EMAIL_QUEUE_NAME, {
    connection: redis_1.redisConnection,
    defaultJobOptions: {
        attempts: 3,
        backoff: {
            type: 'exponential',
            delay: 5000,
        },
        removeOnComplete: { count: 100, age: 3600 },
        removeOnFail: { count: 500 },
    },
});
exports.emailQueue.on('error', (err) => {
    logger_1.logger.error(`[EmailQueue] Queue error: ${err.message}`);
});
async function enqueueBookingEmail(data) {
    await exports.emailQueue.add('send-booking-confirmation', data);
    logger_1.logger.info(`[EmailQueue] Job enqueued for booking ${data.bookingId} → ${data.to}`);
}
exports.default = exports.emailQueue;
//# sourceMappingURL=emailQueue.js.map