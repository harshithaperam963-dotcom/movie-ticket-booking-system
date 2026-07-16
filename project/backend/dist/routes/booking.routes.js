"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const validate_1 = require("../middleware/validate");
const auth_1 = require("../middleware/auth");
const booking_controller_1 = require("../controllers/booking.controller");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
router.post('/', (0, validate_1.validate)(booking_controller_1.createBookingSchema), booking_controller_1.createBooking);
router.get('/', booking_controller_1.getBookings);
router.get('/:id', booking_controller_1.getBookingById);
router.patch('/:id/cancel', booking_controller_1.cancelBooking);
exports.default = router;
//# sourceMappingURL=booking.routes.js.map