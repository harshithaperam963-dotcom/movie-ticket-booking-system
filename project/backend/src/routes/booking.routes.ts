import { Router } from 'express';
import { validate } from '../middleware/validate';
import { authenticate } from '../middleware/auth';
import {
  createBookingSchema,
  createBooking,
  getBookings,
  getBookingById,
  cancelBooking,
} from '../controllers/booking.controller';

const router = Router();

// All booking routes require authentication
router.use(authenticate);

// Create a booking (the critical flow)
router.post('/', validate(createBookingSchema), createBooking);

// List bookings (user sees own, admin sees all)
router.get('/', getBookings);

// Get a single booking
router.get('/:id', getBookingById);

// Cancel a booking
router.patch('/:id/cancel', cancelBooking);

export default router;
