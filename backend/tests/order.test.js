const request = require('supertest');
const app = require('../src/app');
const { pool } = require('../src/config/db');
const { prepareDatabase, closeDatabase } = require('./helpers/setup');

let customerToken;
let productId;
let orderId;

describe('Order Routes', () => {
  beforeAll(async () => {
    await prepareDatabase();

    const reg = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Buyer',
        email: 'buyer@test.com',
        password: 'buyer123',
      });
    customerToken = reg.body.data.token;

    const category = await pool.query(
      `INSERT INTO categories (name, slug, description)
       VALUES ('Decor', 'decor', 'Decor products')
       RETURNING id`
    );

    const product = await pool.query(
      `INSERT INTO products (name, price, stock_quantity, category_id, description)
       VALUES ('Wall Art', 25000, 20, $1, 'Decor wall art')
       RETURNING id`,
      [category.rows[0].id]
    );
    productId = product.rows[0].id;
  });

  afterAll(async () => {
    await closeDatabase();
  });

  describe('POST /api/orders', () => {
    it('should create an order', async () => {
      const res = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          items: [{ product_id: productId, quantity: 2 }],
          shipping_address: '12 Lagos Street, Abuja',
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.order).toBeDefined();
      orderId = res.body.data.order.id;
    });

    it('should not create order without token', async () => {
      const res = await request(app).post('/api/orders').send({
        items: [{ product_id: productId, quantity: 1 }],
        shipping_address: '12 Lagos Street, Abuja',
      });

      expect(res.statusCode).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/orders', () => {
    it('should get my orders', async () => {
      const res = await request(app)
        .get('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body.data.orders)).toBe(true);
    });

    it('should get single order', async () => {
      const res = await request(app)
        .get(`/api/orders/${orderId}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.data.order.id).toBe(orderId);
    });
  });
});
