"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.cancelBooking = exports.getBookingById = exports.getBookings = exports.createBooking = exports.createBookingSchema = void 0;
const zod_1 = require("zod");
const crypto_1 = __importDefault(require("crypto"));
const client_1 = require("../prisma/client");
const ApiResponse_1 = require("../utils/ApiResponse");
const logger_1 = require("../utils/logger");
const emailQueue_1 = require("../queue/emailQueue");
exports.createBookingSchema = zod_1.z.object({
    show_id: zod_1.z.string().uuid('Invalid show_id'),
    customer_name: zod_1.z.string().min(1, 'Customer name is required'),
    customer_email: zod_1.z.string().email('Invalid customer email'),
    customer_phone: zod_1.z.string().optional(),
    seat_numbers: zod_1.z.array(zod_1.z.string().min(1)).min(1, 'At least one seat is required'),
    payment_method: zod_1.z.string().optional().default('card'),
});
function formatDate(d) {
    return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}
function formatTime(timeStr) {
    const [h, m] = timeStr.split(':').map(Number);
    const period = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 === 0 ? 12 : h % 12;
    return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}
const createBooking = async (req, res) => {
    const { show_id, customer_name, customer_email, customer_phone, seat_numbers, payment_method, } = req.body;
    try {
        const result = await client_1.prisma.$transaction(async (tx) => {
            const show = await tx.show.findUnique({
                where: { id: show_id },
                include: { movie: true, theatre: true, screen: true },
            });
            if (!show) {
                throw new Error('SHOW_NOT_FOUND');
            }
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
            const total_amount = seat_numbers.length * show.price_per_seat;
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
            logger_1.logger.info(`[Booking] Booking Created: ${booking.id} for show ${show_id}`);
            const payment = await tx.payment.create({
                data: {
                    booking_id: booking.id,
                    payment_id: `PAY_${crypto_1.default.randomBytes(8).toString('hex')}`,
                    amount: total_amount,
                    method: payment_method,
                    status: 'success',
                },
            });
            logger_1.logger.info(`[Booking] Payment saved: ${payment.payment_id} for booking ${booking.id}`);
            const emailLog = await tx.emailLog.create({
                data: {
                    booking_id: booking.id,
                    recipient_email: customer_email,
                    status: 'queued',
                    attempts: 0,
                },
            });
            logger_1.logger.info(`[Booking] Email Queued: email_log ${emailLog.id} for booking ${booking.id}`);
            return { booking, payment, show, total_amount };
        });
        const { booking, payment, show, total_amount } = result;
        try {
            await (0, emailQueue_1.enqueueBookingEmail)({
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
        }
        catch (emailErr) {
            logger_1.logger.error(`[Booking] Failed to enqueue email for booking ${booking.id}: ${emailErr.message}`);
        }
        logger_1.logger.info(`[Booking] Booking Success: ${booking.id}`);
        return ApiResponse_1.ApiResponse.created(res, 'Booking created successfully', {
            booking,
            payment,
            emailStatus: 'queued',
        });
    }
    catch (err) {
        if (err.message === 'SHOW_NOT_FOUND') {
            return ApiResponse_1.ApiResponse.notFound(res, 'Show not found');
        }
        if (err.message.startsWith('SEATS_ALREADY_BOOKED:')) {
            const seats = err.message.split(':')[1];
            return ApiResponse_1.ApiResponse.conflict(res, `Seats already booked: ${seats}`);
        }
        logger_1.logger.error(`[Booking] Create error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Failed to create booking', 500, err.message);
    }
};
exports.createBooking = createBooking;
const getBookings = async (req, res) => {
    try {
        const where = {};
        if (!req.user?.is_admin) {
            where.user_id = req.user.userId;
        }
        const bookings = await client_1.prisma.booking.findMany({
            where,
            orderBy: { created_at: 'desc' },
            include: {
                show: { include: { movie: true, theatre: true, screen: true } },
                payment: true,
            },
        });
        return ApiResponse_1.ApiResponse.success(res, 'Bookings fetched', bookings);
    }
    catch (err) {
        logger_1.logger.error(`[Booking] List error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Failed to fetch bookings', 500, err.message);
    }
};
exports.getBookings = getBookings;
const getBookingById = async (req, res) => {
    try {
        const { id } = req.params;
        const booking = await client_1.prisma.booking.findUnique({
            where: { id },
            include: {
                show: { include: { movie: true, theatre: true, screen: true } },
                payment: true,
                emailLog: true,
            },
        });
        if (!booking)
            return ApiResponse_1.ApiResponse.notFound(res, 'Booking not found');
        if (!req.user?.is_admin && booking.user_id !== req.user?.userId) {
            return ApiResponse_1.ApiResponse.forbidden(res, 'Access denied');
        }
        return ApiResponse_1.ApiResponse.success(res, 'Booking fetched', booking);
    }
    catch (err) {
        logger_1.logger.error(`[Booking] Get error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Failed to fetch booking', 500, err.message);
    }
};
exports.getBookingById = getBookingById;
const cancelBooking = async (req, res) => {
    try {
        const { id } = req.params;
        const booking = await client_1.prisma.booking.findUnique({ where: { id } });
        if (!booking)
            return ApiResponse_1.ApiResponse.notFound(res, 'Booking not found');
        if (!req.user?.is_admin && booking.user_id !== req.user?.userId) {
            return ApiResponse_1.ApiResponse.forbidden(res, 'Access denied');
        }
        if (booking.status === 'cancelled') {
            return ApiResponse_1.ApiResponse.badRequest(res, 'Booking already cancelled');
        }
        const updated = await client_1.prisma.booking.update({
            where: { id },
            data: { status: 'cancelled' },
        });
        logger_1.logger.info(`[Booking] Cancelled: ${id}`);
        return ApiResponse_1.ApiResponse.success(res, 'Booking cancelled', updated);
    }
    catch (err) {
        logger_1.logger.error(`[Booking] Cancel error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Failed to cancel booking', 500, err.message);
    }
};
exports.cancelBooking = cancelBooking;
//# sourceMappingURL=booking.controller.js.map