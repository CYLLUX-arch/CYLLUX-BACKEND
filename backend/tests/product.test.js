const request = require('supertest');
const app = require('../src/app');
const { pool } = require('../src/config/db');
const { prepareDatabase, closeDatabase } = require('./helpers/setup');

let adminToken;
let customerToken;
let categoryId;
let productId;

describe('Product Routes', () => {
  beforeAll(async () => {
    await prepareDatabase();

    await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Admin',
        email: 'admin@test.com',
        password: 'admin123',
      });

    await pool.query(
      `UPDATE users
       SET role = 'admin'
       WHERE email = 'admin@test.com'`
    );

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'admin@test.com',
        password: 'admin123',
      });
    adminToken = adminLogin.body.data.token;

    const customerReg = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Customer',
        email: 'customer@test.com',
        password: 'customer123',
      });
    customerToken = customerReg.body.data.token;

    const category = await pool.query(
      `INSERT INTO categories (name, slug, description)
       VALUES ('Furniture', 'furniture', 'Furniture products')
       RETURNING id`
    );
    categoryId = category.rows[0].id;
  });

  afterAll(async () => {
    await closeDatabase();
  });

  describe('POST /api/products', () => {
    it('admin should create a product', async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Luxury Sofa',
          description: 'A very comfy sofa',
          price: 150000,
          stock_quantity: 10,
          category_id: categoryId,
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.product.name).toBe('Luxury Sofa');
      productId = res.body.product.id;
    });

    it('customer should not create a product', async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          name: 'Fake Product',
          price: 5000,
          stock_quantity: 1,
          category_id: categoryId,
        });

      expect(res.statusCode).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('should not create product without token', async () => {
      const res = await request(app)
        .post('/api/products')
        .send({
          name: 'No Auth Product',
          price: 1000,
        });

      expect(res.statusCode).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/products', () => {
    it('should get all products', async () => {
      const res = await request(app).get('/api/products');

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.products)).toBe(true);
    });

    it('should get single product by ID', async () => {
      const res = await request(app).get(`/api/products/${productId}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.product.id).toBe(productId);
    });

    it('should return 404 for non-existent product', async () => {
      const res = await request(app).get('/api/products/99999');

      expect(res.statusCode).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  describe('PUT /api/products/:id', () => {
    it('admin should update a product', async () => {
      const res = await request(app)
        .put(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ price: 200000 });

      expect(res.statusCode).toBe(200);
      expect(res.body.product.price).toBe('200000.00');
    });
  });

  describe('DELETE /api/products/:id', () => {
    it('admin should delete a product', async () => {
      const res = await request(app)
        .delete(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });
});
