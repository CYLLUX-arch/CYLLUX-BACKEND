const { pool } = require('../config/db');
const cartModel = require('../models/cart.model');
const { successResponse, errorResponse } = require('../utils/apiResponse');

function parseQuantity(value, fallback = 1) {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }

  const quantity = Number(value);
  return Number.isInteger(quantity) ? quantity : NaN;
}

async function getProductOrNull(productId) {
  const result = await pool.query(
    `
      SELECT id, name, price, stock_quantity
      FROM products
      WHERE id = $1
      LIMIT 1;
    `,
    [productId]
  );

  return result.rows[0] || null;
}

async function getCart(req, res, next) {
  try {
    const items = await cartModel.getCart(req.user.id);
    const total = items.reduce((sum, item) => sum + Number(item.subtotal || 0), 0);

    return res.json(
      successResponse('Cart fetched successfully', {
        items,
        total: total.toFixed(2),
      })
    );
  } catch (error) {
    return next(error);
  }
}

async function addToCart(req, res, next) {
  try {
    const productId = Number(req.body.product_id ?? req.body.productId);
    const quantity = parseQuantity(req.body.quantity, 1);

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json(errorResponse('Product ID is required'));
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json(errorResponse('Quantity must be at least 1'));
    }

    const product = await getProductOrNull(productId);

    if (!product) {
      return res.status(404).json(errorResponse('Product not found'));
    }

    const existing = await cartModel.findCartItem(req.user.id, productId);
    const nextQuantity = (existing?.quantity || 0) + quantity;

    if (nextQuantity > Number(product.stock_quantity)) {
      return res.status(400).json(errorResponse('Not enough stock'));
    }

    const item = await cartModel.addToCart(req.user.id, productId, quantity);

    return res.status(201).json(
      successResponse('Item added to cart', {
        item,
      })
    );
  } catch (error) {
    return next(error);
  }
}

async function updateQuantity(req, res, next) {
  try {
    const cartId = Number(req.params.id);
    const quantity = parseQuantity(req.body.quantity, NaN);

    if (!Number.isInteger(cartId) || cartId <= 0) {
      return res.status(400).json(errorResponse('Invalid cart item id'));
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json(errorResponse('Quantity must be at least 1'));
    }

    const itemResult = await pool.query(
      `
        SELECT c.id, c.product_id, p.stock_quantity
        FROM cart c
        JOIN products p ON p.id = c.product_id
        WHERE c.id = $1 AND c.user_id = $2
        LIMIT 1;
      `,
      [cartId, req.user.id]
    );

    const currentItem = itemResult.rows[0];

    if (!currentItem) {
      return res.status(404).json(errorResponse('Cart item not found'));
    }

    if (quantity > Number(currentItem.stock_quantity)) {
      return res.status(400).json(errorResponse('Not enough stock'));
    }

    const item = await cartModel.updateQuantity(cartId, req.user.id, quantity);

    return res.json(
      successResponse('Quantity updated', {
        item,
      })
    );
  } catch (error) {
    return next(error);
  }
}

async function removeItem(req, res, next) {
  try {
    const cartId = Number(req.params.id);

    if (!Number.isInteger(cartId) || cartId <= 0) {
      return res.status(400).json(errorResponse('Invalid cart item id'));
    }

    const item = await cartModel.removeItem(cartId, req.user.id);

    if (!item) {
      return res.status(404).json(errorResponse('Cart item not found'));
    }

    return res.json(successResponse('Item removed from cart'));
  } catch (error) {
    return next(error);
  }
}

async function clearCart(req, res, next) {
  try {
    await cartModel.clearCart(req.user.id);
    return res.json(successResponse('Cart cleared'));
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getCart,
  addToCart,
  updateQuantity,
  removeItem,
  clearCart,
};
