"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const admin_1 = require("../middleware/admin");
const email_controller_1 = require("../controllers/email.controller");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
router.get('/', admin_1.requireAdmin, email_controller_1.getEmailLogs);
router.get('/queue-status', admin_1.requireAdmin, email_controller_1.getQueueStatus);
router.get('/booking/:bookingId', email_controller_1.getEmailLogByBookingId);
router.post('/retry/:bookingId', admin_1.requireAdmin, email_controller_1.retryEmail);
exports.default = router;
//# sourceMappingURL=email.routes.js.map