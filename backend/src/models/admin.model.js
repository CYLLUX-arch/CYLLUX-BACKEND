const { pool } = require('../config/db');
const orderModel = require('./order.model');

async function getAllUsers() {
  const result = await pool.query(
    `
      SELECT id, name, email, role, created_at
      FROM users
      ORDER BY created_at DESC, id DESC
    `
  );

  return result.rows;
}

async function getUserById(id) {
  const result = await pool.query(
    `
      SELECT id, name, email, role, created_at
      FROM users
      WHERE id = $1
    `,
    [id]
  );

  return result.rows[0] || null;
}

async function updateUserRole(id, role) {
  const result = await pool.query(
    `
      UPDATE users
      SET role = $1
      WHERE id = $2
      RETURNING id, name, email, role, created_at
    `,
    [role, id]
  );

  return result.rows[0] || null;
}

async function deleteUser(id) {
  const result = await pool.query(
    `
      DELETE FROM users
      WHERE id = $1
      RETURNING id, name, email, role, created_at
    `,
    [id]
  );

  return result.rows[0] || null;
}

async function getAllOrders() {
  return orderModel.getAllOrders();
}

async function updateOrderStatus(id, status) {
  return orderModel.updateStatus(id, status);
}

async function getLowStockProducts() {
  const result = await pool.query(
    `
      SELECT id, name, stock_quantity, price
      FROM products
      WHERE stock_quantity <= 5
      ORDER BY stock_quantity ASC, id ASC
    `
  );

  return result.rows;
}

async function getStats() {
  const [
    revenueResult,
    ordersResult,
    usersResult,
    productsResult,
    ordersByStatusResult,
    topProductsResult,
    recentOrdersResult,
    dailyRevenueResult,
    lowStockResult,
  ] = await Promise.all([
    pool.query(
      `
        SELECT COALESCE(SUM(total_amount), 0) AS total_revenue
        FROM orders
        WHERE status = 'paid'
      `
    ),
    pool.query('SELECT COUNT(*) AS total_orders FROM orders'),
    pool.query(
      `
        SELECT COUNT(*) AS total_users
        FROM users
        WHERE role = 'customer'
      `
    ),
    pool.query('SELECT COUNT(*) AS total_products FROM products'),
    pool.query(
      `
        SELECT status, COUNT(*) AS count
        FROM orders
        GROUP BY status
        ORDER BY status
      `
    ),
    pool.query(
      `
        SELECT
          p.id,
          p.name,
          SUM(oi.quantity) AS total_sold,
          SUM(oi.quantity * oi.unit_price) AS total_revenue
        FROM order_items oi
        JOIN products p ON oi.product_id = p.id
        GROUP BY p.id, p.name
        ORDER BY total_sold DESC, p.id DESC
        LIMIT 5
      `
    ),
    pool.query(
      `
        SELECT
          o.id,
          o.status,
          o.total_amount,
          o.created_at,
          u.name AS customer_name
        FROM orders o
        JOIN users u ON o.user_id = u.id
        ORDER BY o.created_at DESC, o.id DESC
        LIMIT 5
      `
    ),
    pool.query(
      `
        SELECT
          DATE(created_at) AS date,
          SUM(total_amount) AS revenue,
          COUNT(*) AS orders
        FROM orders
        WHERE status = 'paid'
          AND created_at >= NOW() - INTERVAL '7 days'
        GROUP BY DATE(created_at)
        ORDER BY date ASC
      `
    ),
    getLowStockProducts(),
  ]);

  return {
    revenue: revenueResult.rows[0]?.total_revenue ?? 0,
    total_orders: ordersResult.rows[0]?.total_orders ?? 0,
    total_users: usersResult.rows[0]?.total_users ?? 0,
    total_products: productsResult.rows[0]?.total_products ?? 0,
    orders_by_status: ordersByStatusResult.rows,
    top_products: topProductsResult.rows,
    recent_orders: recentOrdersResult.rows,
    daily_revenue: dailyRevenueResult.rows,
    low_stock: lowStockResult,
  };
}

module.exports = {
  getAllUsers,
  getUserById,
  updateUserRole,
  deleteUser,
  getAllOrders,
  updateOrderStatus,
  getLowStockProducts,
  getStats,
};
