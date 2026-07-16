import { Router } from 'express';
import { validate } from '../middleware/validate';
import { authenticate } from '../middleware/auth';
import { requireAdmin } from '../middleware/admin';
import {
  createTheatreSchema,
  updateTheatreSchema,
  createScreenSchema,
  createTheatre,
  getTheatres,
  getTheatreById,
  updateTheatre,
  deleteTheatre,
  createScreen,
  getScreensByTheatre,
} from '../controllers/theatre.controller';

const router = Router();

// Public: list + get by id
router.get('/', getTheatres);
router.get('/:id', getTheatreById);
router.get('/:theatreId/screens', getScreensByTheatre);

// Admin-only
router.post('/', authenticate, requireAdmin, validate(createTheatreSchema), createTheatre);
router.put('/:id', authenticate, requireAdmin, validate(updateTheatreSchema), updateTheatre);
router.delete('/:id', authenticate, requireAdmin, deleteTheatre);

// Screens (admin only)
router.post('/screens', authenticate, requireAdmin, validate(createScreenSchema), createScreen);

export default router;
