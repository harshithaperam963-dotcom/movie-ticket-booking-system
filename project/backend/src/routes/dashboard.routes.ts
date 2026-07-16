import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { requireAdmin } from '../middleware/admin';
import {
  getDashboardStats,
  getRecentBookings,
  getTopMovies,
  getRevenueStats,
} from '../controllers/dashboard.controller';

const router = Router();

// All dashboard routes require admin authentication
router.use(authenticate, requireAdmin);

router.get('/stats', getDashboardStats);
router.get('/recent-bookings', getRecentBookings);
router.get('/top-movies', getTopMovies);
router.get('/revenue', getRevenueStats);

export default router;
