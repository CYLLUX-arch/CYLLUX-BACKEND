const { Pool } = require('pg');
const { initializeDatabase, pool } = require('../../src/config/db');

async function ensureTestDatabase() {
  if (process.env.NODE_ENV !== 'test') {
    return;
  }

  const bootstrapPool = new Pool({
    host: process.env.PGHOST || 'localhost',
    port: Number(process.env.PGPORT || 5432),
    user: process.env.PGUSER || 'postgres',
    password: process.env.PGPASSWORD || '',
    database: 'postgres',
  });

  try {
    const result = await bootstrapPool.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [process.env.PGDATABASE || 'luxe_test']
    );

    if (result.rowCount === 0) {
      await bootstrapPool.query(`CREATE DATABASE "${process.env.PGDATABASE || 'luxe_test'}"`);
    }
  } finally {
    await bootstrapPool.end();
  }
}

async function clearDatabase() {
  await pool.query(`
    TRUNCATE TABLE
      order_items,
      payments,
      cart,
      orders,
      products,
      categories,
      addresses,
      users
    RESTART IDENTITY CASCADE;
  `);
}

async function prepareDatabase() {
  await ensureTestDatabase();
  await initializeDatabase();
  await clearDatabase();
}

async function closeDatabase() {
  await pool.end();
}

module.exports = {
  ensureTestDatabase,
  clearDatabase,
  prepareDatabase,
  closeDatabase,
};
