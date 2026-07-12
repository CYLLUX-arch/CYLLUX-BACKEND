const {
  listCategories,
  getCategoryById,
  getCategoryBySlug,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../models/category.model');
const { successResponse, errorResponse } = require('../utils/apiResponse');

function normalizeSlug(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function buildCategoryPayload(body) {
  const payload = {};

  if (body.name !== undefined) {
    payload.name = String(body.name).trim();
  }

  if (body.slug !== undefined) {
    const slug = normalizeSlug(body.slug);
    if (slug) {
      payload.slug = slug;
    }
  } else if (body.name !== undefined) {
    const slug = normalizeSlug(body.name);
    if (slug) {
      payload.slug = slug;
    }
  }

  if (body.description !== undefined) {
    const description = String(body.description).trim();
    payload.description = description.length > 0 ? description : null;
  }

  if (body.isActive !== undefined) {
    payload.isActive = Boolean(body.isActive);
  }

  return payload;
}

function isUniqueConstraintError(error) {
  return error && error.code === '23505';
}

async function index(req, res, next) {
  try {
    const includeInactive = req.query.includeInactive === 'true';
    const categories = await listCategories({ includeInactive });
    return res.json(successResponse('Categories fetched successfully', categories));
  } catch (error) {
    return next(error);
  }
}

async function show(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json(errorResponse('Invalid category id'));
    }

    const category = await getCategoryById(id);
    if (!category) {
      return res.status(404).json(errorResponse('Category not found'));
    }

    return res.json(successResponse('Category fetched successfully', category));
  } catch (error) {
    return next(error);
  }
}

async function store(req, res, next) {
  try {
    const payload = buildCategoryPayload(req.body);
    if (!payload.slug) {
      return res.status(400).json(errorResponse('Category name must include letters or numbers'));
    }

    const existing = await getCategoryBySlug(payload.slug);

    if (existing) {
      return res.status(409).json(errorResponse('Category slug already exists'));
    }

    const category = await createCategory(payload);
    return res.status(201).json(successResponse('Category created successfully', category));
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return res.status(409).json(errorResponse('Category already exists'));
    }

    return next(error);
  }
}

async function update(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json(errorResponse('Invalid category id'));
    }

    const current = await getCategoryById(id);
    if (!current) {
      return res.status(404).json(errorResponse('Category not found'));
    }

    const payload = buildCategoryPayload(req.body);

    if (Object.prototype.hasOwnProperty.call(req.body, 'name') && !payload.slug) {
      return res.status(400).json(errorResponse('Category name must include letters or numbers'));
    }

    if (payload.slug && payload.slug !== current.slug) {
      const duplicate = await getCategoryBySlug(payload.slug);
      if (duplicate && duplicate.id !== id) {
        return res.status(409).json(errorResponse('Category slug already exists'));
      }
    }

    const category = await updateCategory(id, payload);
    return res.json(successResponse('Category updated successfully', category));
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return res.status(409).json(errorResponse('Category already exists'));
    }

    return next(error);
  }
}

async function destroy(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json(errorResponse('Invalid category id'));
    }

    const category = await deleteCategory(id);
    if (!category) {
      return res.status(404).json(errorResponse('Category not found'));
    }

    return res.json(successResponse('Category deleted successfully', category));
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  index,
  show,
  store,
  update,
  destroy,
};
