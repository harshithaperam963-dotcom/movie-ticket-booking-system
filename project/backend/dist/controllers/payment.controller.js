"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updatePaymentStatus = exports.getPaymentByBookingId = exports.getPaymentById = exports.getPayments = void 0;
const client_1 = require("../prisma/client");
const ApiResponse_1 = require("../utils/ApiResponse");
const logger_1 = require("../utils/logger");
const getPayments = async (req, res) => {
    try {
        let where = {};
        if (!req.user?.is_admin) {
            where = { booking: { user_id: req.user.userId } };
        }
        const payments = await client_1.prisma.payment.findMany({
            where,
            orderBy: { created_at: 'desc' },
            include: { booking: true },
        });
        return ApiResponse_1.ApiResponse.success(res, 'Payments fetched', payments);
    }
    catch (err) {
        logger_1.logger.error(`[Payment] List error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Failed to fetch payments', 500, err.message);
    }
};
exports.getPayments = getPayments;
const getPaymentById = async (req, res) => {
    try {
        const { id } = req.params;
        const payment = await client_1.prisma.payment.findUnique({
            where: { id },
            include: { booking: true },
        });
        if (!payment)
            return ApiResponse_1.ApiResponse.notFound(res, 'Payment not found');
        if (!req.user?.is_admin && payment.booking.user_id !== req.user?.userId) {
            return ApiResponse_1.ApiResponse.forbidden(res, 'Access denied');
        }
        return ApiResponse_1.ApiResponse.success(res, 'Payment fetched', payment);
    }
    catch (err) {
        logger_1.logger.error(`[Payment] Get error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Failed to fetch payment', 500, err.message);
    }
};
exports.getPaymentById = getPaymentById;
const getPaymentByBookingId = async (req, res) => {
    try {
        const { bookingId } = req.params;
        const payment = await client_1.prisma.payment.findUnique({
            where: { booking_id: bookingId },
            include: { booking: true },
        });
        if (!payment)
            return ApiResponse_1.ApiResponse.notFound(res, 'Payment not found for this booking');
        if (!req.user?.is_admin && payment.booking.user_id !== req.user?.userId) {
            return ApiResponse_1.ApiResponse.forbidden(res, 'Access denied');
        }
        return ApiResponse_1.ApiResponse.success(res, 'Payment fetched', payment);
    }
    catch (err) {
        logger_1.logger.error(`[Payment] Get by booking error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Failed to fetch payment', 500, err.message);
    }
};
exports.getPaymentByBookingId = getPaymentByBookingId;
const updatePaymentStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const validStatuses = ['success', 'failed', 'pending'];
        if (!validStatuses.includes(status)) {
            return ApiResponse_1.ApiResponse.badRequest(res, 'Invalid status. Allowed: success, failed, pending');
        }
        const payment = await client_1.prisma.payment.update({
            where: { id },
            data: { status },
        });
        logger_1.logger.info(`[Payment] Status updated: ${payment.id} → ${status}`);
        return ApiResponse_1.ApiResponse.success(res, 'Payment status updated', payment);
    }
    catch (err) {
        logger_1.logger.error(`[Payment] Update status error: ${err.message}`);
        if (err.code === 'P2025')
            return ApiResponse_1.ApiResponse.notFound(res, 'Payment not found');
        return ApiResponse_1.ApiResponse.error(res, 'Failed to update payment status', 500, err.message);
    }
};
exports.updatePaymentStatus = updatePaymentStatus;
//# sourceMappingURL=payment.controller.js.map