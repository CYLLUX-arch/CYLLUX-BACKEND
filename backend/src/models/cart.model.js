const { pool } = require('../config/db');

function runQuery(db, text, params = []) {
  return db.query(text, params);
}

function getCartQuery() {
  return `
      SELECT
      c.id,
      c.user_id,
      c.product_id,
      c.quantity,
      p.name,
      p.price,
      p.stock_quantity AS stock_quantity,
      COALESCE(p.image_url, '') AS image_url,
      COALESCE(p.image_url, '') AS image,
      (c.quantity * p.price) AS subtotal
    FROM cart c
    JOIN products p ON p.id = c.product_id
    WHERE c.user_id = $1
    ORDER BY c.created_at DESC, c.id DESC
  `;
}

async function getCart(userId, db = pool) {
  const result = await runQuery(db, getCartQuery(), [userId]);
  return result.rows;
}

async function findCartItem(userId, productId, db = pool) {
  const result = await runQuery(
    db,
    `
      SELECT id, user_id, product_id, quantity
      FROM cart
      WHERE user_id = $1 AND product_id = $2
      LIMIT 1;
    `,
    [userId, productId]
  );

  return result.rows[0] || null;
}

async function addToCart(userId, productId, quantity, db = pool) {
  const existing = await findCartItem(userId, productId, db);

  if (existing) {
    const result = await runQuery(
      db,
      `
        UPDATE cart
        SET quantity = quantity + $1
        WHERE id = $2 AND user_id = $3
        RETURNING *;
      `,
      [quantity, existing.id, userId]
    );

    return result.rows[0] || null;
  }

  const result = await runQuery(
    db,
    `
      INSERT INTO cart (user_id, product_id, quantity)
      VALUES ($1, $2, $3)
      RETURNING *;
    `,
    [userId, productId, quantity]
  );

  return result.rows[0] || null;
}

async function updateQuantity(cartId, userId, quantity, db = pool) {
  const result = await runQuery(
    db,
    `
      UPDATE cart
      SET quantity = $1
      WHERE id = $2 AND user_id = $3
      RETURNING *;
    `,
    [quantity, cartId, userId]
  );

  return result.rows[0] || null;
}

async function removeItem(cartId, userId, db = pool) {
  const result = await runQuery(
    db,
    `
      DELETE FROM cart
      WHERE id = $1 AND user_id = $2
      RETURNING *;
    `,
    [cartId, userId]
  );

  return result.rows[0] || null;
}

async function clearCart(userId, db = pool) {
  await runQuery(db, 'DELETE FROM cart WHERE user_id = $1', [userId]);
}

module.exports = {
  getCart,
  findCartItem,
  addToCart,
  updateQuantity,
  removeItem,
  clearCart,
};
