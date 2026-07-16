"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const validate_1 = require("../middleware/validate");
const auth_1 = require("../middleware/auth");
const admin_1 = require("../middleware/admin");
const movie_controller_1 = require("../controllers/movie.controller");
const router = (0, express_1.Router)();
router.get('/', movie_controller_1.getMovies);
router.get('/:id', movie_controller_1.getMovieById);
router.post('/', auth_1.authenticate, admin_1.requireAdmin, (0, validate_1.validate)(movie_controller_1.createMovieSchema), movie_controller_1.createMovie);
router.put('/:id', auth_1.authenticate, admin_1.requireAdmin, (0, validate_1.validate)(movie_controller_1.updateMovieSchema), movie_controller_1.updateMovie);
router.delete('/:id', auth_1.authenticate, admin_1.requireAdmin, movie_controller_1.deleteMovie);
exports.default = router;
//# sourceMappingURL=movie.routes.js.map