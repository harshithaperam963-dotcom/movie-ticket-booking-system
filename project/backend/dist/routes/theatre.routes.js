"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const validate_1 = require("../middleware/validate");
const auth_1 = require("../middleware/auth");
const admin_1 = require("../middleware/admin");
const theatre_controller_1 = require("../controllers/theatre.controller");
const router = (0, express_1.Router)();
router.get('/', theatre_controller_1.getTheatres);
router.get('/:id', theatre_controller_1.getTheatreById);
router.get('/:theatreId/screens', theatre_controller_1.getScreensByTheatre);
router.post('/', auth_1.authenticate, admin_1.requireAdmin, (0, validate_1.validate)(theatre_controller_1.createTheatreSchema), theatre_controller_1.createTheatre);
router.put('/:id', auth_1.authenticate, admin_1.requireAdmin, (0, validate_1.validate)(theatre_controller_1.updateTheatreSchema), theatre_controller_1.updateTheatre);
router.delete('/:id', auth_1.authenticate, admin_1.requireAdmin, theatre_controller_1.deleteTheatre);
router.post('/screens', auth_1.authenticate, admin_1.requireAdmin, (0, validate_1.validate)(theatre_controller_1.createScreenSchema), theatre_controller_1.createScreen);
exports.default = router;
//# sourceMappingURL=theatre.routes.js.map