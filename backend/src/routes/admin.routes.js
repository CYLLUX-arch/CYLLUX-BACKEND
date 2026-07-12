const express = require('express');
const protect = require('../middlewares/auth.middleware');
const isAdmin = require('../middlewares/role.middleware');
const {
  getDashboardStats,
  getAllUsers,
  getUserById,
  updateUserRole,
  deleteUser,
  getAllOrders,
  updateOrderStatus,
  getLowStockProducts,
} = require('../controllers/admin.controller');

const router = express.Router();

router.use(protect, isAdmin);

router.get('/stats', getDashboardStats);

router.get('/users', getAllUsers);
router.get('/users/:id', getUserById);
router.put('/users/:id/role', updateUserRole);
router.delete('/users/:id', deleteUser);

router.get('/orders', getAllOrders);
router.put('/orders/:id/status', updateOrderStatus);

router.get('/products/low-stock', getLowStockProducts);

module.exports = router;
