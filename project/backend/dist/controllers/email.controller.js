"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getQueueStatus = exports.retryEmail = exports.getEmailLogByBookingId = exports.getEmailLogs = void 0;
const client_1 = require("../prisma/client");
const ApiResponse_1 = require("../utils/ApiResponse");
const logger_1 = require("../utils/logger");
const emailLogService_1 = require("../services/emailLogService");
const emailQueue_1 = require("../queue/emailQueue");
const getEmailLogs = async (req, res) => {
    try {
        const { status } = req.query;
        let logs;
        if (status && typeof status === 'string') {
            logs = await client_1.prisma.emailLog.findMany({
                where: { status },
                orderBy: { created_at: 'desc' },
                take: 200,
                include: { booking: true },
            });
        }
        else {
            logs = await emailLogService_1.emailLogService.list(200);
        }
        return ApiResponse_1.ApiResponse.success(res, 'Email logs fetched', logs);
    }
    catch (err) {
        logger_1.logger.error(`[EmailLog] List error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Failed to fetch email logs', 500, err.message);
    }
};
exports.getEmailLogs = getEmailLogs;
const getEmailLogByBookingId = async (req, res) => {
    try {
        const { bookingId } = req.params;
        const log = await client_1.prisma.emailLog.findUnique({
            where: { booking_id: bookingId },
            include: { booking: true },
        });
        if (!log)
            return ApiResponse_1.ApiResponse.notFound(res, 'Email log not found for this booking');
        return ApiResponse_1.ApiResponse.success(res, 'Email log fetched', log);
    }
    catch (err) {
        logger_1.logger.error(`[EmailLog] Get error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Failed to fetch email log', 500, err.message);
    }
};
exports.getEmailLogByBookingId = getEmailLogByBookingId;
const retryEmail = async (req, res) => {
    try {
        const { bookingId } = req.params;
        const log = await client_1.prisma.emailLog.findUnique({
            where: { booking_id: bookingId },
            include: {
                booking: {
                    include: { show: { include: { movie: true, theatre: true, screen: true } } },
                },
            },
        });
        if (!log)
            return ApiResponse_1.ApiResponse.notFound(res, 'Email log not found');
        const booking = log.booking;
        const show = booking.show;
        const payment = await client_1.prisma.payment.findUnique({ where: { booking_id: bookingId } });
        await client_1.prisma.emailLog.update({
            where: { booking_id: bookingId },
            data: { status: 'queued', error_message: null, last_attempt_at: new Date() },
        });
        await emailQueue_1.emailQueue.add('send-booking-confirmation', {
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
        });
        logger_1.logger.info(`[EmailLog] Manual retry queued for booking ${bookingId}`);
        return ApiResponse_1.ApiResponse.success(res, 'Email retry queued', null);
    }
    catch (err) {
        logger_1.logger.error(`[EmailLog] Retry error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Failed to retry email', 500, err.message);
    }
};
exports.retryEmail = retryEmail;
const getQueueStatus = async (req, res) => {
    try {
        const counts = await emailQueue_1.emailQueue.getJobCounts('waiting', 'active', 'completed', 'failed', 'delayed', 'paused');
        return ApiResponse_1.ApiResponse.success(res, 'Queue status fetched', {
            waiting: counts.waiting,
            active: counts.active,
            completed: counts.completed,
            failed: counts.failed,
            delayed: counts.delayed,
            paused: counts.paused,
        });
    }
    catch (err) {
        logger_1.logger.error(`[EmailLog] Queue status error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Failed to fetch queue status', 500, err.message);
    }
};
exports.getQueueStatus = getQueueStatus;
//# sourceMappingURL=email.controller.js.map