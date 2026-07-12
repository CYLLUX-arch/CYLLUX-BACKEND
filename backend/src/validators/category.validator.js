const Joi = require('joi');

const categoryCreateSchema = Joi.object({
  name: Joi.string().min(2).max(120).required(),
  slug: Joi.string()
    .pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(140)
    .optional(),
  description: Joi.string().allow('').max(500).optional(),
  isActive: Joi.boolean().optional(),
});

const categoryUpdateSchema = Joi.object({
  name: Joi.string().min(2).max(120).optional(),
  slug: Joi.string()
    .pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(140)
    .optional(),
  description: Joi.string().allow('').max(500).optional(),
  isActive: Joi.boolean().optional(),
}).min(1);

module.exports = {
  categoryCreateSchema,
  categoryUpdateSchema,
};
