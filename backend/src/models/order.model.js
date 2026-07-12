const { pool } = require('../config/db');

function runQuery(db, text, params = []) {
  return db.query(text, params);
}

const ORDER_ITEMS_SELECT = `
  COALESCE(
    json_agg(
      json_build_object(
        'product_id', oi.product_id,
        'name', p.name,
        'quantity', oi.quantity,
        'unit_price', oi.unit_price
      )
      ORDER BY oi.id
    ) FILTER (WHERE oi.id IS NOT NULL),
    '[]'::json
  ) AS items
`;

function buildOrderSelect(whereClause = '') {
  return `
    SELECT
      o.id,
      o.user_id,
      o.status,
      o.total_amount,
      o.shipping_address,
      o.created_at,
      o.updated_at,
      u.name AS customer_name,
      u.email,
      ${ORDER_ITEMS_SELECT}
    FROM orders o
    JOIN users u ON u.id = o.user_id
    LEFT JOIN order_items oi ON oi.order_id = o.id
    LEFT JOIN products p ON p.id = oi.product_id
    ${whereClause}
    GROUP BY
      o.id,
      o.user_id,
      o.status,
      o.total_amount,
      o.shipping_address,
      o.created_at,
      o.updated_at,
      u.id,
      u.name,
      u.email
    ORDER BY o.created_at DESC, o.id DESC
  `;
}

async function createOrder(db, { userId, totalAmount, shippingAddress }) {
  const result = await runQuery(
    db,
    `
      INSERT INTO orders (user_id, total_amount, shipping_address)
      VALUES ($1, $2, $3)
      RETURNING *;
    `,
    [userId, totalAmount, shippingAddress]
  );

  return result.rows[0] || null;
}

async function addOrderItem(db, { orderId, productId, quantity, unitPrice }) {
  const result = await runQuery(
    db,
    `
      INSERT INTO order_items (order_id, product_id, quantity, unit_price)
      VALUES ($1, $2, $3, $4)
      RETURNING *;
    `,
    [orderId, productId, quantity, unitPrice]
  );

  return result.rows[0] || null;
}

async function lockProduct(db, productId) {
  const result = await runQuery(
    db,
    `
      SELECT id, name, price, stock_quantity
      FROM products
      WHERE id = $1
      FOR UPDATE;
    `,
    [productId]
  );

  return result.rows[0] || null;
}

async function reduceStock(db, productId, quantity) {
  const result = await runQuery(
    db,
    `
      UPDATE products
      SET stock_quantity = stock_quantity - $2
      WHERE id = $1
        AND stock_quantity >= $2
      RETURNING id, stock_quantity;
    `,
    [productId, quantity]
  );

  return result.rows[0] || null;
}

async function getUserOrders(userId) {
  const result = await pool.query(buildOrderSelect('WHERE o.user_id = $1'), [userId]);
  return result.rows;
}

async function getOrderById(orderId, userId) {
  const result = await pool.query(
    buildOrderSelect('WHERE o.id = $1 AND o.user_id = $2'),
    [orderId, userId]
  );

  return result.rows[0] || null;
}

async function updateStatus(orderId, status) {
  const result = await pool.query(
    `
      UPDATE orders
      SET status = $1,
          updated_at = NOW()
      WHERE id = $2
      RETURNING *;
    `,
    [status, orderId]
  );

  return result.rows[0] || null;
}

async function getAllOrders() {
  const result = await pool.query(buildOrderSelect());
  return result.rows;
}

module.exports = {
  createOrder,
  addOrderItem,
  lockProduct,
  reduceStock,
  getUserOrders,
  getOrderById,
  updateStatus,
  getAllOrders,
};
