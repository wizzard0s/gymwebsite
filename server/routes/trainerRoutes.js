import express from 'express';
import {
  getTrainerAvailability,
  updateTrainerAvailability,
  getTrainerSlotConfig,
  updateTrainerSlotConfig,
  toggleTrainerSlot,
  getBookingMask,
  updateBookingMask
} from '../controllers/trainerController.js';

const router = express.Router();

// Trainer availability endpoints
router.get('/:trainerId/availability', getTrainerAvailability);
router.put('/:trainerId/availability', updateTrainerAvailability);

// Trainer slot configuration endpoints
router.get('/:trainerId/slots', getTrainerSlotConfig);
router.put('/:trainerId/slots/:slotId', updateTrainerSlotConfig);
router.patch('/:trainerId/slots/:slotId/toggle', toggleTrainerSlot);

// Booking mask endpoints
router.get('/:trainerId/booking-mask', getBookingMask);
router.put('/:trainerId/booking-mask', updateBookingMask);

export default router;

