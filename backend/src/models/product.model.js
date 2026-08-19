const { pool } = require('../config/db');

const productModel = {

  // Get all products with optional search and filter
  getAllProducts: async ({ search, category_id, sort }) => {
    let query = `
      SELECT products.*, categories.name AS category_name
      FROM products
      LEFT JOIN categories ON products.category_id = categories.id
      WHERE 1=1
    `;
    const values = [];
    let count = 1;

    if (search) {
      query += ` AND (products.name ILIKE $${count} OR products.description ILIKE $${count})`;
      values.push(`%${search}%`);
      count++;
    }

    if (category_id) {
      query += ` AND products.category_id = $${count}`;
      values.push(category_id);
      count++;
    }

    if (sort === 'price_asc') query += ' ORDER BY products.price ASC';
    else if (sort === 'price_desc') query += ' ORDER BY products.price DESC';
    else if (sort === 'newest') query += ' ORDER BY products.created_at DESC';
    else query += ' ORDER BY products.created_at DESC';

    const result = await pool.query(query, values);
    return result.rows;
  },

  // Get single product by id
  getProductById: async (id) => {
    const result = await pool.query(
      `SELECT products.*, categories.name AS category_name
       FROM products
       LEFT JOIN categories ON products.category_id = categories.id
       WHERE products.id = $1`,
      [id]
    );
    return result.rows[0];
  },

  // Create product
  createProduct: async ({ name, description, price, compare_at_price, stock_quantity, category_id, image_url }) => {
    const result = await pool.query(
      `INSERT INTO products 
        (name, description, price, compare_at_price, stock_quantity, category_id, image_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [name, description, price, compare_at_price, stock_quantity, category_id, image_url]
    );
    return result.rows[0];
  },

  // Update product
  updateProduct: async (id, fields) => {
    const keys = Object.keys(fields);
    const values = Object.values(fields);

    const setClause = keys
      .map((key, index) => `${key} = $${index + 1}`)
      .join(', ');

    const result = await pool.query(
      `UPDATE products SET ${setClause} WHERE id = $${keys.length + 1} RETURNING *`,
      [...values, id]
    );
    return result.rows[0];
  },

  // Delete product
  deleteProduct: async (id) => {
    const result = await pool.query(
      'DELETE FROM products WHERE id = $1 RETURNING *',
      [id]
    );
    return result.rows[0];
  },

  // Check if product exists
  productExists: async (id) => {
    const result = await pool.query(
      'SELECT id FROM products WHERE id = $1',
      [id]
    );
    return result.rows.length > 0;
  }

};

module.exports = productModel;
