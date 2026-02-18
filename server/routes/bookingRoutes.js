import express from 'express';
import {
  getAvailableTrainers,
  getAvailableDatesForTrainer,
  getAvailableSlotsForDate,
  createBooking,
  getBookings,
  updateBookingStatus,
  deleteBooking
} from '../controllers/bookingController.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

// All booking routes require authentication
router.use(authMiddleware);

// Get available trainers (for managers/affiliates)
router.get('/trainers', getAvailableTrainers);

// Get available dates for a trainer
router.get('/trainers/:trainerId/dates', getAvailableDatesForTrainer);

// Get available slots for a trainer on a specific date
router.get('/trainers/:trainerId/slots', getAvailableSlotsForDate);

// Create a new booking
router.post('/', createBooking);

// Get bookings (role-based)
router.get('/', getBookings);

// Update booking status
router.put('/:bookingId/status', updateBookingStatus);

// Delete booking
router.delete('/:bookingId', deleteBooking);

export default router;
