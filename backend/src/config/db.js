const { Pool } = require('pg');
require('./loadEnv')();

const defaultCategories = [
  {
    name: 'General',
    slug: 'general',
    description: 'Default category for products added without a specific category.',
  },
  {
    name: 'Couch',
    slug: 'seating',
    description: 'Seating products such as sofas and lounge chairs.',
  },
  {
    name: 'LED Lights',
    slug: 'lighting',
    description: 'Lighting products including smart bulbs and fixtures.',
  },
  {
    name: 'Ceramics',
    slug: 'ceramics',
    description: 'Ceramic dinnerware and homeware.',
  },
  {
    name: 'Tables',
    slug: 'tables',
    description: 'Side tables, coffee tables, and other table furniture.',
  },
  {
    name: 'Fridge',
    slug: 'appliances',
    description: 'Large home appliances and kitchen equipment.',
  },
  {
    name: 'TVs',
    slug: 'tvs',
    description: 'Televisions and entertainment displays.',
  },
  {
    name: 'Wallpaper',
    slug: 'wallpaper',
    description: 'Decorative wall coverings and accent wall products.',
  },
  {
    name: 'Sink',
    slug: 'sink',
    description: 'Kitchen and utility sinks.',
  },
  {
    name: 'Fancy Doors',
    slug: 'doors',
    description: 'Entry doors and premium interior doors.',
  },
  {
    name: 'Camera',
    slug: 'camera',
    description: 'Cameras and creator gear.',
  },
];

const defaultProducts = [
  {
    name: 'Article Hanson Sofa',
    categorySlug: 'seating',
    price: 800,
    stock_quantity: 8,
    description: 'A clean, mid-century style 2-seater sofa with soft chenille upholstery and a compact footprint.',
    image_url: 'https://www.preciselighting.ng/cdn/shop/files/ModularFabricSectionalSofa-studio_white-1771944285661_1.png?v=1778145202&width=823',
  },
  {
    name: 'Philips Hue A19 Starter Kit',
    categorySlug: 'lighting',
    price: 97.49,
    stock_quantity: 20,
    description: 'Two smart LED bulbs with the Hue Bridge for app control, color tuning, and scene automation.',
    image_url: 'https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?w=1200&q=80',
  },
  {
    name: 'IKEA FÄRGKLAR Dinnerware Set',
    categorySlug: 'ceramics',
    price: 59.99,
    stock_quantity: 15,
    description: 'An 18-piece ceramic dinnerware set with a smooth finish that works for everyday dining.',
    image_url: 'https://images.unsplash.com/photo-1502005229762-cf1b2da7c5d6?w=1200&q=80',
  },
  {
    name: 'IKEA LACK Side Table',
    categorySlug: 'tables',
    price: 7.99,
    stock_quantity: 40,
    description: 'A lightweight side table that works as a compact living room table, nightstand, or accent piece.',
    image_url: 'https://images.unsplash.com/photo-1494526585095-c41746248156?w=1200&q=80',
  },
  {
    name: 'Samsung Bespoke AI 4-Door French Door',
    categorySlug: 'appliances',
    price: 3599,
    stock_quantity: 3,
    description: 'A premium smart refrigerator with flexible storage, beverage center features, and a sleek finish.',
    image_url: 'https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?w=1200&q=80',
  },
  {
    name: 'TCL QM6K 65-inch TV',
    categorySlug: 'tvs',
    price: 499.99,
    stock_quantity: 10,
    description: 'A 65-inch Mini-LED TV with strong brightness, 4K resolution, and gaming-friendly features.',
    image_url: 'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?w=1200&q=80',
  },
  {
    name: 'Better Homes & Gardens Wallpaper',
    categorySlug: 'wallpaper',
    price: 30,
    stock_quantity: 25,
    description: 'A peel-and-stick wallpaper roll for quick accent walls, rental upgrades, and room refreshes.',
    image_url: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=1200&q=80',
  },
  {
    name: 'Kohler Cursiva Single Bowl Sink',
    categorySlug: 'sink',
    price: 399,
    stock_quantity: 12,
    description: 'A contemporary kitchen sink with a deep basin and premium stainless-steel construction.',
    image_url: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?w=1200&q=80',
  },
  {
    name: 'Feather River Smart Glass Front Door',
    categorySlug: 'doors',
    price: 798,
    stock_quantity: 4,
    description: 'A modern smart glass front door with privacy control and a polished architectural look.',
    image_url: 'https://images.unsplash.com/photo-1529421308418-eab98863cee7?w=1200&q=80',
  },
  {
    name: 'Canon EOS R50 V',
    categorySlug: 'camera',
    price: 649,
    stock_quantity: 7,
    description: 'A compact creator camera with 4K video, fast autofocus, and a lightweight mirrorless body.',
    image_url: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=1200&q=80',
  },
];

function buildConnectionConfig() {
  if (process.env.DATABASE_URL) {
    return {
      connectionString: process.env.DATABASE_URL,
      ssl: {
        rejectUnauthorized: false,
      },
    };
  }

  return {
    host: process.env.PGHOST || 'localhost',
    port: Number(process.env.PGPORT || 5432),
    user: process.env.PGUSER || 'postgres',
    password: process.env.PGPASSWORD || '$alphabet$',
    database: process.env.PGDATABASE || 'postgres',
  };
}

const pool = new Pool(buildConnectionConfig());

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL error', err);
});

async function testConnection() {
  const result = await pool.query('SELECT version() AS version');
  return result.rows[0]?.version || null;
}

async function migrateProductSchema() {
  const columnResult = await pool.query(`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'products'
  `);

  const columns = new Set(columnResult.rows.map((row) => row.column_name));

  if (columns.has('stock')) {
    await pool.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS stock_quantity INTEGER;');
    await pool.query('UPDATE products SET stock_quantity = COALESCE(stock, stock_quantity, 0);');
  } else {
    await pool.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS stock_quantity INTEGER;');
    await pool.query('UPDATE products SET stock_quantity = COALESCE(stock_quantity, 0);');
  }

  await pool.query('ALTER TABLE products ALTER COLUMN stock_quantity SET DEFAULT 0;');

  if (columns.has('images')) {
    await pool.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS image_url TEXT;');
    await pool.query(`
      UPDATE products
      SET image_url = COALESCE(
        image_url,
        CASE
          WHEN images IS NOT NULL AND array_length(images, 1) > 0 THEN images[1]
          ELSE NULL
        END
      );
    `);
  } else {
    await pool.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS image_url TEXT;');
  }

  await pool.query('ALTER TABLE products ALTER COLUMN name TYPE VARCHAR(200);');
  await pool.query('ALTER TABLE products ALTER COLUMN description DROP NOT NULL;');
  await pool.query('ALTER TABLE products ALTER COLUMN price TYPE NUMERIC(10, 2) USING price::NUMERIC(10, 2);');
  await pool.query('ALTER TABLE products ALTER COLUMN category_id DROP NOT NULL;');
  await pool.query('ALTER TABLE products ALTER COLUMN stock_quantity SET DEFAULT 0;');
  await pool.query('ALTER TABLE products ALTER COLUMN created_at SET DEFAULT NOW();');
  await pool.query('ALTER TABLE products DROP CONSTRAINT IF EXISTS products_category_id_fkey;');
  await pool.query(`
    ALTER TABLE products
    ADD CONSTRAINT products_category_id_fkey
    FOREIGN KEY (category_id)
    REFERENCES categories(id)
    ON DELETE SET NULL;
  `);
  await pool.query('ALTER TABLE products DROP COLUMN IF EXISTS slug;');
  await pool.query('ALTER TABLE products DROP COLUMN IF EXISTS brand;');
  await pool.query('ALTER TABLE products DROP COLUMN IF EXISTS stock;');
  await pool.query('ALTER TABLE products DROP COLUMN IF EXISTS images;');
  await pool.query('ALTER TABLE products DROP COLUMN IF EXISTS is_active;');
  await pool.query('ALTER TABLE products DROP COLUMN IF EXISTS updated_at;');
}

async function initializeDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(150) UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role VARCHAR(20) DEFAULT 'customer',
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS addresses (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      full_name VARCHAR(100) NOT NULL,
      phone VARCHAR(20),
      street VARCHAR(255) NOT NULL,
      city VARCHAR(100) NOT NULL,
      state VARCHAR(100) NOT NULL,
      country VARCHAR(100) DEFAULT 'Nigeria',
      postal_code VARCHAR(20),
      is_default BOOLEAN DEFAULT false,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS categories (
      id SERIAL PRIMARY KEY,
      name VARCHAR(120) NOT NULL UNIQUE,
      slug VARCHAR(140) NOT NULL UNIQUE,
      description TEXT,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS products (
      id SERIAL PRIMARY KEY,
      name VARCHAR(200) NOT NULL,
      description TEXT,
      price NUMERIC(10, 2) NOT NULL,
      stock_quantity INTEGER DEFAULT 0,
      category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
      image_url TEXT,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS orders (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status VARCHAR(50) NOT NULL DEFAULT 'pending',
      total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
      shipping_address TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS payments (
      id SERIAL PRIMARY KEY,
      order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      amount NUMERIC(10, 2) NOT NULL,
      reference VARCHAR(255) UNIQUE NOT NULL,
      status VARCHAR(50) DEFAULT 'pending',
      provider VARCHAR(50) DEFAULT 'paystack',
      paid_at TIMESTAMP,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS order_items (
      id SERIAL PRIMARY KEY,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id),
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0)
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS cart (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await migrateProductSchema();

  if (process.env.NODE_ENV !== 'test') {
    for (const category of defaultCategories) {
      await pool.query(
        `
          INSERT INTO categories (name, slug, description, is_active)
          VALUES ($1, $2, $3, TRUE)
          ON CONFLICT (slug) DO NOTHING;
        `,
        [category.name, category.slug, category.description]
      );
    }

    const productCountResult = await pool.query('SELECT COUNT(*)::INT AS count FROM products;');

    if (Number(productCountResult.rows[0]?.count || 0) === 0) {
      for (const product of defaultProducts) {
        const categoryResult = await pool.query(
          'SELECT id FROM categories WHERE slug = $1 LIMIT 1',
          [product.categorySlug]
        );

        if (categoryResult.rows.length === 0) {
          continue;
        }

        const existingProduct = await pool.query(
          'SELECT 1 FROM products WHERE name = $1 LIMIT 1',
          [product.name]
        );

        if (existingProduct.rows.length > 0) {
          continue;
        }

        await pool.query(
          `
            INSERT INTO products (
              name,
              description,
              price,
              stock_quantity,
              category_id,
              image_url
            )
            VALUES ($1, $2, $3, $4, $5, $6);
          `,
          [
            product.name,
            product.description,
            product.price,
            product.stock_quantity,
            categoryResult.rows[0].id,
            product.image_url,
          ]
        );
      }
    }
  }
}

module.exports = {
  pool,
  testConnection,
  initializeDatabase,
};
