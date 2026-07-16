"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.emailLogService = void 0;
const client_1 = require("../prisma/client");
exports.emailLogService = {
    async create(data) {
        return client_1.prisma.emailLog.create({
            data: {
                booking_id: data.bookingId,
                recipient_email: data.recipientEmail,
                status: 'queued',
                attempts: 0,
            },
        });
    },
    async markRetrying(bookingId, attempts) {
        return client_1.prisma.emailLog.update({
            where: { booking_id: bookingId },
            data: {
                status: 'retrying',
                attempts,
                last_attempt_at: new Date(),
            },
        });
    },
    async markSent(bookingId) {
        return client_1.prisma.emailLog.update({
            where: { booking_id: bookingId },
            data: {
                status: 'sent',
                last_attempt_at: new Date(),
            },
        });
    },
    async markFailed(bookingId, errorMessage) {
        return client_1.prisma.emailLog.update({
            where: { booking_id: bookingId },
            data: {
                status: 'failed',
                error_message: errorMessage,
                last_attempt_at: new Date(),
            },
        });
    },
    async recordError(bookingId, errorMessage) {
        return client_1.prisma.emailLog.update({
            where: { booking_id: bookingId },
            data: {
                error_message: errorMessage,
                last_attempt_at: new Date(),
            },
        });
    },
    async list(limit = 100) {
        return client_1.prisma.emailLog.findMany({
            orderBy: { created_at: 'desc' },
            take: limit,
            include: { booking: true },
        });
    },
};
exports.default = exports.emailLogService;
//# sourceMappingURL=emailLogService.js.map