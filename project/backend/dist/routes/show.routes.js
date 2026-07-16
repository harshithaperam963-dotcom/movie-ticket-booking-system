"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const validate_1 = require("../middleware/validate");
const auth_1 = require("../middleware/auth");
const admin_1 = require("../middleware/admin");
const show_controller_1 = require("../controllers/show.controller");
const router = (0, express_1.Router)();
router.get('/', show_controller_1.getShows);
router.get('/:id', show_controller_1.getShowById);
router.get('/:id/seats', show_controller_1.getBookedSeats);
router.post('/', auth_1.authenticate, admin_1.requireAdmin, (0, validate_1.validate)(show_controller_1.createShowSchema), show_controller_1.createShow);
router.put('/:id', auth_1.authenticate, admin_1.requireAdmin, (0, validate_1.validate)(show_controller_1.updateShowSchema), show_controller_1.updateShow);
router.delete('/:id', auth_1.authenticate, admin_1.requireAdmin, show_controller_1.deleteShow);
exports.default = router;
//# sourceMappingURL=show.routes.js.map