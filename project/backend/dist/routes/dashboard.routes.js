"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const admin_1 = require("../middleware/admin");
const dashboard_controller_1 = require("../controllers/dashboard.controller");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate, admin_1.requireAdmin);
router.get('/stats', dashboard_controller_1.getDashboardStats);
router.get('/recent-bookings', dashboard_controller_1.getRecentBookings);
router.get('/top-movies', dashboard_controller_1.getTopMovies);
router.get('/revenue', dashboard_controller_1.getRevenueStats);
exports.default = router;
//# sourceMappingURL=dashboard.routes.js.map