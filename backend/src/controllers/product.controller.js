const productModel = require('../models/product.model');

// GET /api/products
const getAllProducts = async (req, res) => {
  try {
    const { search, category_id, sort } = req.query;

    const products = await productModel.getAllProducts({
      search,
      category_id,
      sort
    });

    res.json({
      success: true,
      count: products.length,
      products
    });
  } catch (err) {
    console.error('Get products error:', err.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// GET /api/products/:id
const getProductById = async (req, res) => {
  try {
    const product = await productModel.getProductById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    res.json({ success: true, product });
  } catch (err) {
    console.error('Get product error:', err.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// POST /api/products (admin only)
const createProduct = async (req, res) => {
  try {
    const {
      name,
      description,
      price,
      compare_at_price,
      stock_quantity,
      category_id,
      image_url
    } = req.body;

    // Validate required fields
    if (!name || !price) {
      return res.status(400).json({
        success: false,
        message: 'Name and price are required'
      });
    }

    if (price <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Price must be greater than 0'
      });
    }

    if (stock_quantity < 0) {
      return res.status(400).json({
        success: false,
        message: 'Stock quantity cannot be negative'
      });
    }

    const product = await productModel.createProduct({
      name,
      description,
      price,
      compare_at_price: compare_at_price || null,
      stock_quantity: stock_quantity || 0,
      category_id: category_id || null,
      image_url: image_url || null
    });

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      product
    });
  } catch (err) {
    console.error('Create product error:', err.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// PUT /api/products/:id (admin only)
const updateProduct = async (req, res) => {
  try {
    const exists = await productModel.productExists(req.params.id);
    if (!exists) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    const allowedFields = [
      'name', 'description', 'price',
      'compare_at_price', 'stock_quantity', 'category_id', 'image_url'
    ];

    // Only update fields that were sent
    const fields = {};
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        fields[field] = req.body[field];
      }
    });

    if (Object.keys(fields).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    const product = await productModel.updateProduct(req.params.id, fields);

    res.json({
      success: true,
      message: 'Product updated successfully',
      product
    });
  } catch (err) {
    console.error('Update product error:', err.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// DELETE /api/products/:id (admin only)
const deleteProduct = async (req, res) => {
  try {
    const product = await productModel.deleteProduct(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    res.json({
      success: true,
      message: 'Product deleted successfully'
    });
  } catch (err) {
    console.error('Delete product error:', err.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct
};
