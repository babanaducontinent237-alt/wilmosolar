const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const adminController = require('../controllers/adminController');
const { isAdmin } = require('../middleware/admin');
const { adminLoginValidation } = require('../middleware/validators');

// Login and logout are now handled by the unified auth routes
router.get('/login', authController.getAdminLogin);
router.post('/login', adminLoginValidation, authController.postLogin);
router.get('/logout', adminController.logout);

router.use('/dashboard', isAdmin);
router.use('/volumes', isAdmin);
router.use('/users', isAdmin);
router.use('/withdrawals', isAdmin);
router.use('/deposits', isAdmin);
router.use('/purchases', isAdmin);

router.get('/dashboard', adminController.dashboard);
router.get('/volumes', adminController.volumes);
router.get('/users', adminController.users);
router.get('/users/:phone/referrals', adminController.userReferrals);
router.get('/users/:phone/toggle', adminController.toggleUser);
router.get('/withdrawals', adminController.withdrawals);
router.get('/withdrawals/history', adminController.withdrawalsHistory);
router.post('/withdrawals/:id/confirm', adminController.confirmWithdrawal);
router.post('/withdrawals/:id/reject', adminController.rejectWithdrawal);
router.get('/deposits', adminController.deposits);
router.get('/deposits/history', adminController.depositsHistory);
router.post('/deposits/:id/confirm', adminController.confirmDeposit);
router.post('/deposits/:id/reject', adminController.rejectDeposit);
router.get('/purchases', adminController.purchases);

module.exports = router;
