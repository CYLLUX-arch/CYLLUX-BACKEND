const { pool } = require('../config/db');

async function listCategories({ includeInactive = false } = {}) {
  const query = includeInactive
    ? 'SELECT * FROM categories ORDER BY created_at DESC, id DESC'
    : 'SELECT * FROM categories WHERE is_active = TRUE ORDER BY created_at DESC, id DESC';

  const result = await pool.query(query);
  return result.rows;
}

async function getCategoryById(id) {
  const result = await pool.query('SELECT * FROM categories WHERE id = $1 LIMIT 1', [id]);
  return result.rows[0] || null;
}

async function getCategoryBySlug(slug) {
  const result = await pool.query('SELECT * FROM categories WHERE slug = $1 LIMIT 1', [slug]);
  return result.rows[0] || null;
}

async function createCategory({ name, slug, description = null, isActive = true }) {
  const result = await pool.query(
    `
      INSERT INTO categories (name, slug, description, is_active)
      VALUES ($1, $2, $3, $4)
      RETURNING *;
    `,
    [name, slug, description, isActive]
  );

  return result.rows[0];
}

async function updateCategory(id, fields) {
  const updates = [];
  const values = [];
  let index = 1;

  if (fields.name !== undefined) {
    updates.push(`name = $${index++}`);
    values.push(fields.name);
  }

  if (fields.slug !== undefined) {
    updates.push(`slug = $${index++}`);
    values.push(fields.slug);
  }

  if (fields.description !== undefined) {
    updates.push(`description = $${index++}`);
    values.push(fields.description);
  }

  if (fields.isActive !== undefined) {
    updates.push(`is_active = $${index++}`);
    values.push(fields.isActive);
  }

  if (updates.length === 0) {
    return getCategoryById(id);
  }

  updates.push(`updated_at = NOW()`);
  values.push(id);

  const result = await pool.query(
    `
      UPDATE categories
      SET ${updates.join(', ')}
      WHERE id = $${index}
      RETURNING *;
    `,
    values
  );

  return result.rows[0] || null;
}

async function deleteCategory(id) {
  const result = await pool.query('DELETE FROM categories WHERE id = $1 RETURNING *', [id]);
  return result.rows[0] || null;
}

module.exports = {
  listCategories,
  getCategoryById,
  getCategoryBySlug,
  createCategory,
  updateCategory,
  deleteCategory,
};
