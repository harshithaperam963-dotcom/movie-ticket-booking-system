import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { requireAdmin } from '../middleware/admin';
import {
  getEmailLogs,
  getEmailLogByBookingId,
  retryEmail,
  getQueueStatus,
} from '../controllers/email.controller';

const router = Router();

// All email log routes require authentication
router.use(authenticate);

// Admin-only: list email logs + queue status
router.get('/', requireAdmin, getEmailLogs);
router.get('/queue-status', requireAdmin, getQueueStatus);
router.get('/booking/:bookingId', getEmailLogByBookingId);

// Admin-only: manually retry a failed email
router.post('/retry/:bookingId', requireAdmin, retryEmail);

export default router;
