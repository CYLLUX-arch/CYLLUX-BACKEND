const express = require('express');
const categoryController = require('../controllers/category.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const requireAdmin = require('../middlewares/requireAdmin.middleware');
const validate = require('../middlewares/validate.middleware');
const { categoryCreateSchema, categoryUpdateSchema } = require('../validators/category.validator');

const router = express.Router();

router.get('/', categoryController.index);
router.get('/:id', categoryController.show);
router.post('/', authMiddleware, requireAdmin, validate(categoryCreateSchema), categoryController.store);
router.patch('/:id', authMiddleware, requireAdmin, validate(categoryUpdateSchema), categoryController.update);
router.delete('/:id', authMiddleware, requireAdmin, categoryController.destroy);

module.exports = router;
