const { pool } = require('../config/db');

async function createPayment({ orderId, userId, amount, reference, provider = 'paystack' }) {
  const result = await pool.query(
    `INSERT INTO payments (order_id, user_id, amount, reference, provider)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [orderId, userId, amount, reference, provider]
  );

  return result.rows[0] || null;
}

async function getByReference(reference) {
  const result = await pool.query(
    'SELECT * FROM payments WHERE reference = $1 LIMIT 1',
    [reference]
  );
  return result.rows[0] || null;
}

async function updateStatus(reference, status) {
  const result = await pool.query(
    `UPDATE payments
     SET status = $1
     WHERE reference = $2
     RETURNING *`,
    [status, reference]
  );

  return result.rows[0] || null;
}

async function markPaidAt(reference) {
  const result = await pool.query(
    `UPDATE payments
     SET paid_at = COALESCE(paid_at, NOW())
     WHERE reference = $1
     RETURNING *`,
    [reference]
  );

  return result.rows[0] || null;
}

async function getByOrderId(orderId) {
  const result = await pool.query(
    'SELECT * FROM payments WHERE order_id = $1 ORDER BY created_at DESC, id DESC LIMIT 1',
    [orderId]
  );
  return result.rows[0] || null;
}

module.exports = {
  createPayment,
  getByReference,
  updateStatus,
  markPaidAt,
  getByOrderId,
};
