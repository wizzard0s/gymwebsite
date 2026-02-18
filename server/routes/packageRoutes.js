import express from 'express';
import {
  createPackage,
  getAllPackages,
  updatePackage,
  deletePackage,
  assignPackageToTrainer,
  getTrainerPackages,
  createSale,
  getAffiliateSales,
  markSaleAsPaid,
  getTrainerSoldPackages,
  getPendingAffiliateCommissions,
  markCommissionAsPaid,
  getCommissionPayoutHistory,
  getAffiliatePendingSales,
  getTrainersWithPackages,
  updateTrainerPackageAssignment
} from '../controllers/packageController.js';
import { authMiddleware, authorize } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(authMiddleware);

// =============== ADMIN/MANAGER ONLY - Package Management ===============
router.post('/', authorize(['admin', 'manager']), createPackage);
router.get('/', authorize(['admin', 'manager']), getAllPackages);
router.put('/:id', authorize(['admin', 'manager']), updatePackage);
router.patch('/:id', authorize(['admin', 'manager']), updatePackage);
router.delete('/:id', authorize(['admin', 'manager']), deletePackage);

// =============== ADMIN/MANAGER ONLY - Assign Packages to Trainers ===============
router.get('/trainers/assignments/list', authorize(['admin', 'manager']), getTrainersWithPackages);
router.post('/assign', authorize(['admin', 'manager']), assignPackageToTrainer);
router.patch('/assignment/:id', authorize(['admin', 'manager']), updateTrainerPackageAssignment);

// =============== AFFILIATE - Get Packages for Trainer & Create Sales ===============
router.get('/trainers/:trainerId/available', authorize(['affiliate']), getTrainerPackages);
router.post('/sales', authorize(['affiliate']), createSale);
router.get('/sales/my', authorize(['affiliate']), getAffiliateSales);

// =============== TRAINER - View Sold Packages & Mark as Paid ===============
router.get('/trainer/sold', authorize(['trainer']), getTrainerSoldPackages);
router.put('/sales/:saleId/mark-paid', authorize(['trainer']), markSaleAsPaid);

// =============== ADMIN/MANAGER - Commission Management ===============
router.get('/commissions/pending', authorize(['admin', 'manager']), getPendingAffiliateCommissions);
router.post('/commissions/mark-paid/:affiliateId', authorize(['admin', 'manager']), markCommissionAsPaid);
router.get('/commissions/history', authorize(['admin', 'manager']), getCommissionPayoutHistory);
router.get('/affiliate/:affiliateId/pending-sales', authorize(['admin', 'manager']), getAffiliatePendingSales);

export default router;
