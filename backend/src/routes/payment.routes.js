const express = require('express');
const protect = require('../middlewares/auth.middleware');
const {
  initializePayment,
  verifyPayment,
  webhook,
  getPaymentByOrder,
} = require('../controllers/payment.controller');

const router = express.Router();

router.post('/webhook', webhook);

router.post('/initialize', protect, initializePayment);
router.get('/verify/:reference', protect, verifyPayment);
router.get('/order/:order_id', protect, getPaymentByOrder);

module.exports = router;
