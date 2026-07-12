const express = require('express');
const authMiddleware = require('../middlewares/auth.middleware');
const cartController = require('../controllers/cart.controller');

const router = express.Router();

router.use(authMiddleware);

router.get('/', cartController.getCart);
router.post('/', cartController.addToCart);
router.put('/:id', cartController.updateQuantity);
router.delete('/clear', cartController.clearCart);
router.delete('/:id', cartController.removeItem);

module.exports = router;
