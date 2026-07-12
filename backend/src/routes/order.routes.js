const express = require('express');
const authMiddleware = require('../middlewares/auth.middleware');
const requireAdmin = require('../middlewares/requireAdmin.middleware');
const orderController = require('../controllers/order.controller');

const router = express.Router();

router.post('/', authMiddleware, orderController.placeOrder);
router.get('/', authMiddleware, orderController.getUserOrders);
router.put('/:id/status', authMiddleware, requireAdmin, orderController.updateOrderStatus);
router.get('/admin/all', authMiddleware, requireAdmin, orderController.getAllOrders);
router.get('/:id', authMiddleware, orderController.getOrderById);

module.exports = router;
