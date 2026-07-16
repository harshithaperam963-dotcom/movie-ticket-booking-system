import { Router } from 'express';
import { validate } from '../middleware/validate';
import { authenticate } from '../middleware/auth';
import { requireAdmin } from '../middleware/admin';
import {
  createShowSchema,
  updateShowSchema,
  createShow,
  getShows,
  getShowById,
  updateShow,
  deleteShow,
  getBookedSeats,
} from '../controllers/show.controller';

const router = Router();

// Public: list + get by id + booked seats
router.get('/', getShows);
router.get('/:id', getShowById);
router.get('/:id/seats', getBookedSeats);

// Admin-only
router.post('/', authenticate, requireAdmin, validate(createShowSchema), createShow);
router.put('/:id', authenticate, requireAdmin, validate(updateShowSchema), updateShow);
router.delete('/:id', authenticate, requireAdmin, deleteShow);

export default router;
