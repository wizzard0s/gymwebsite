import express from 'express';
import {
  getAllCurrencies,
  getCurrencyByCode,
  createCurrency,
  updateCurrency,
  deactivateCurrency,
  getCurrencyStats
} from '../controllers/currencyController.js';
import { authMiddleware, authorize } from '../middleware/auth.js';

const router = express.Router();

// Public routes - no auth required
router.get('/', getAllCurrencies);
router.get('/code/:code', getCurrencyByCode);

// Admin only routes
router.use(authMiddleware);

router.post('/', authorize(['admin']), createCurrency);
router.put('/:id', authorize(['admin']), updateCurrency);
router.delete('/:id', authorize(['admin']), deactivateCurrency);
router.get('/stats/overview', authorize(['admin']), getCurrencyStats);

export default router;
