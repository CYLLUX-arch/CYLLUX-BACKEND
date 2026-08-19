const { pool } = require('../config/db');

async function findUserByEmail(email) {
  const result = await pool.query(
    'SELECT id, name, email, password_hash, role, avatar_url, created_at FROM users WHERE email = $1 LIMIT 1',
    [email]
  );
  return result.rows[0] || null;
}

async function createUser({ name, email, passwordHash, role = 'customer', avatarUrl = null }) {
  const result = await pool.query(
    `INSERT INTO users (name, email, password_hash, role, avatar_url)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, name, email, role, avatar_url, created_at`,
    [name, email, passwordHash, role, avatarUrl]
  );

  return result.rows[0];
}

async function getUserById(id) {
  const result = await pool.query(
    'SELECT id, name, email, role, avatar_url, created_at FROM users WHERE id = $1',
    [id]
  );
  return result.rows[0] || null;
}

async function updateProfile(id, fields) {
  const keys = Object.keys(fields);
  const values = Object.values(fields);

  if (keys.length === 0) {
    return getUserById(id);
  }

  const setClause = keys
    .map((key, index) => `${key} = $${index + 1}`)
    .join(', ');

  const result = await pool.query(
    `UPDATE users SET ${setClause} WHERE id = $${keys.length + 1}
     RETURNING id, name, email, role, avatar_url, created_at`,
    [...values, id]
  );

  return result.rows[0] || null;
}

async function emailExists(email, excludeId) {
  const result = await pool.query(
    'SELECT id FROM users WHERE email = $1 AND id != $2',
    [email, excludeId]
  );
  return result.rows.length > 0;
}

async function getAddresses(userId) {
  const result = await pool.query(
    'SELECT * FROM addresses WHERE user_id = $1 ORDER BY is_default DESC, created_at DESC',
    [userId]
  );
  return result.rows;
}

async function getAddressById(id, userId) {
  const result = await pool.query(
    'SELECT * FROM addresses WHERE id = $1 AND user_id = $2',
    [id, userId]
  );
  return result.rows[0] || null;
}

async function addAddress(userId, data) {
  if (data.is_default) {
    await pool.query(
      'UPDATE addresses SET is_default = false WHERE user_id = $1',
      [userId]
    );
  }

  const result = await pool.query(
    `INSERT INTO addresses
      (user_id, full_name, phone, street, city, state, country, postal_code, is_default)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING *`,
    [
      userId,
      data.full_name,
      data.phone,
      data.street,
      data.city,
      data.state,
      data.country || 'Nigeria',
      data.postal_code,
      data.is_default || false,
    ]
  );

  return result.rows[0] || null;
}

async function updateAddress(id, userId, data) {
  if (data.is_default) {
    await pool.query(
      'UPDATE addresses SET is_default = false WHERE user_id = $1',
      [userId]
    );
  }

  const keys = Object.keys(data);
  const values = Object.values(data);

  if (keys.length === 0) {
    return getAddressById(id, userId);
  }

  const setClause = keys
    .map((key, index) => `${key} = $${index + 1}`)
    .join(', ');

  const result = await pool.query(
    `UPDATE addresses
     SET ${setClause}
     WHERE id = $${keys.length + 1} AND user_id = $${keys.length + 2}
     RETURNING *`,
    [...values, id, userId]
  );

  return result.rows[0] || null;
}

async function deleteAddress(id, userId) {
  const result = await pool.query(
    'DELETE FROM addresses WHERE id = $1 AND user_id = $2 RETURNING *',
    [id, userId]
  );
  return result.rows[0] || null;
}

async function setDefaultAddress(id, userId) {
  await pool.query(
    'UPDATE addresses SET is_default = false WHERE user_id = $1',
    [userId]
  );

  const result = await pool.query(
    `UPDATE addresses
     SET is_default = true
     WHERE id = $1 AND user_id = $2
     RETURNING *`,
    [id, userId]
  );

  return result.rows[0] || null;
}

module.exports = {
  findUserByEmail,
  createUser,
  getUserById,
  updateProfile,
  emailExists,
  getAddresses,
  getAddressById,
  addAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
};
