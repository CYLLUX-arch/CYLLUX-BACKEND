const express = require('express');
const protect = require('../middlewares/auth.middleware');
const isAdmin = require('../middlewares/requireAdmin.middleware');
const validate = require('../middlewares/validate.middleware');
const {
  productCreateSchema,
  productUpdateSchema,
} = require('../validators/product.validator');
const {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/product.controller');

const router = express.Router();

router.get('/', getAllProducts);
router.get('/:id', getProductById);
router.post('/', protect, isAdmin, validate(productCreateSchema), createProduct);
router.put('/:id', protect, isAdmin, validate(productUpdateSchema), updateProduct);
router.delete('/:id', protect, isAdmin, deleteProduct);

module.exports = router;
