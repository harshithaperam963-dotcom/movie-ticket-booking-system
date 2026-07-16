import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { requireAdmin } from '../middleware/admin';
import {
  getPayments,
  getPaymentById,
  getPaymentByBookingId,
  updatePaymentStatus,
} from '../controllers/payment.controller';

const router = Router();

// All payment routes require authentication
router.use(authenticate);

// List payments (user sees own, admin sees all)
router.get('/', getPayments);

// Get payment by id
router.get('/:id', getPaymentById);

// Get payment by booking id
router.get('/booking/:bookingId', getPaymentByBookingId);

// Admin-only: update payment status
router.patch('/:id/status', requireAdmin, updatePaymentStatus);

export default router;
