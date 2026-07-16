import { Router } from 'express';
import { validate } from '../middleware/validate';
import { authenticate } from '../middleware/auth';
import { requireAdmin } from '../middleware/admin';
import {
  createMovieSchema,
  updateMovieSchema,
  createMovie,
  getMovies,
  getMovieById,
  updateMovie,
  deleteMovie,
} from '../controllers/movie.controller';

const router = Router();

// Public: list + get by id
router.get('/', getMovies);
router.get('/:id', getMovieById);

// Admin-only: create / update / delete
router.post('/', authenticate, requireAdmin, validate(createMovieSchema), createMovie);
router.put('/:id', authenticate, requireAdmin, validate(updateMovieSchema), updateMovie);
router.delete('/:id', authenticate, requireAdmin, deleteMovie);

export default router;
