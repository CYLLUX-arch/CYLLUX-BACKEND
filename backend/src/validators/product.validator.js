const Joi = require('joi');

const productCreateSchema = Joi.object({
  name: Joi.string().trim().min(2).max(200).required(),
  description: Joi.string().trim().allow('').optional(),
  price: Joi.number().greater(0).required(),
  compare_at_price: Joi.number().greater(0).optional(),
  stock_quantity: Joi.number().integer().min(0).optional(),
  category_id: Joi.number().integer().positive().allow(null).optional(),
  image_url: Joi.string().trim().allow('').optional(),
});

const productUpdateSchema = Joi.object({
  name: Joi.string().trim().min(2).max(200).optional(),
  description: Joi.string().trim().allow('').optional(),
  price: Joi.number().greater(0).optional(),
  compare_at_price: Joi.number().greater(0).optional(),
  stock_quantity: Joi.number().integer().min(0).optional(),
  category_id: Joi.number().integer().positive().allow(null).optional(),
  image_url: Joi.string().trim().allow('').optional(),
}).or('name', 'description', 'price', 'compare_at_price', 'stock_quantity', 'category_id', 'image_url');

module.exports = {
  productCreateSchema,
  productUpdateSchema,
};
