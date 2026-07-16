"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const admin_1 = require("../middleware/admin");
const payment_controller_1 = require("../controllers/payment.controller");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
router.get('/', payment_controller_1.getPayments);
router.get('/:id', payment_controller_1.getPaymentById);
router.get('/booking/:bookingId', payment_controller_1.getPaymentByBookingId);
router.patch('/:id/status', admin_1.requireAdmin, payment_controller_1.updatePaymentStatus);
exports.default = router;
//# sourceMappingURL=payment.routes.js.map