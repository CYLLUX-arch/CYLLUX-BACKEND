const { pool } = require('../config/db');
const cartModel = require('../models/cart.model');
const orderModel = require('../models/order.model');
const { successResponse, errorResponse } = require('../utils/apiResponse');

const VALID_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function normalizeItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return { error: 'At least one order item is required' };
  }

  const mergedItems = new Map();

  for (const item of items) {
    const productId = Number(item.product_id ?? item.productId ?? item.id);
    const quantity = Number(item.quantity ?? item.qty);

    if (!Number.isInteger(productId) || productId <= 0) {
      return { error: 'Each order item must include a valid product id' };
    }

    if (!Number.isInteger(quantity) || quantity <= 0) {
      return { error: 'Each order item must include a valid quantity' };
    }

    mergedItems.set(productId, (mergedItems.get(productId) || 0) + quantity);
  }

  return {
    items: Array.from(mergedItems.entries()).map(([productId, quantity]) => ({
      productId,
      quantity,
    })),
  };
}

function getShippingAddress(body) {
  return String(body.shipping_address || body.shippingAddress || '').trim();
}

function getItemsFromBody(body) {
  return body.items || body.cartItems || body.cart || [];
}

// POST /api/orders
async function placeOrder(req, res, next) {
  let client;
  let transactionStarted = false;

  try {
    client = await pool.connect();

    const userId = req.user.id;
    const shippingAddress = getShippingAddress(req.body);
    const explicitItems = getItemsFromBody(req.body);
    let usedSavedCart = false;

    if (!shippingAddress) {
      return res.status(400).json(errorResponse('Shipping address is required'));
    }

    let itemsResult;

    if (explicitItems.length > 0) {
      itemsResult = normalizeItems(explicitItems);
    } else {
      const cartItems = await cartModel.getCart(userId, client);

      if (cartItems.length === 0) {
        return res.status(400).json(errorResponse('Your cart is empty'));
      }

      itemsResult = normalizeItems(cartItems);
      usedSavedCart = true;
    }

    if (itemsResult.error) {
      return res.status(400).json(errorResponse(itemsResult.error));
    }

    const items = itemsResult.items;

    await client.query('BEGIN');
    transactionStarted = true;

    const preparedItems = [];
    let totalAmount = 0;

    for (const item of items) {
      const product = await orderModel.lockProduct(client, item.productId);

      if (!product) {
        throw httpError(404, `Product not found: ${item.productId}`);
      }

      if (Number(product.stock_quantity) < item.quantity) {
        throw httpError(400, `Not enough stock for ${product.name}`);
      }

      const unitPrice = Number(product.price);
      preparedItems.push({
        productId: product.id,
        quantity: item.quantity,
        unitPrice,
      });
      totalAmount += unitPrice * item.quantity;
    }

    const order = await orderModel.createOrder(client, {
      userId,
      totalAmount: totalAmount.toFixed(2),
      shippingAddress,
    });

    for (const item of preparedItems) {
      await orderModel.addOrderItem(client, {
        orderId: order.id,
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      });

      const stockResult = await orderModel.reduceStock(client, item.productId, item.quantity);
      if (!stockResult) {
        throw httpError(400, 'Unable to reserve stock for this order');
      }
    }

    if (usedSavedCart) {
      await cartModel.clearCart(userId, client);
    }

    await client.query('COMMIT');
    transactionStarted = false;

    const orderDetails = await orderModel.getOrderById(order.id, userId);

    return res.status(201).json(
      successResponse('Order placed successfully', {
        order: orderDetails || order,
      })
    );
  } catch (error) {
    if (client && transactionStarted) {
      await client.query('ROLLBACK');
    }

    if (error.statusCode) {
      return res.status(error.statusCode).json(errorResponse(error.message));
    }

    return next(error);
  } finally {
    if (client) {
      client.release();
    }
  }
}

// GET /api/orders
async function getUserOrders(req, res, next) {
  try {
    const orders = await orderModel.getUserOrders(req.user.id);
    return res.json(successResponse('Orders fetched successfully', { orders }));
  } catch (error) {
    return next(error);
  }
}

// GET /api/orders/:id
async function getOrderById(req, res, next) {
  try {
    const orderId = Number(req.params.id);

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json(errorResponse('Invalid order id'));
    }

    const order = await orderModel.getOrderById(orderId, req.user.id);

    if (!order) {
      return res.status(404).json(errorResponse('Order not found'));
    }

    return res.json(successResponse('Order fetched successfully', { order }));
  } catch (error) {
    return next(error);
  }
}

// PUT /api/orders/:id/status
async function updateOrderStatus(req, res, next) {
  try {
    const orderId = Number(req.params.id);
    const { status } = req.body;

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json(errorResponse('Invalid order id'));
    }

    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json(
        errorResponse(`Status must be one of: ${VALID_STATUSES.join(', ')}`)
      );
    }

    const order = await orderModel.updateStatus(orderId, status);

    if (!order) {
      return res.status(404).json(errorResponse('Order not found'));
    }

    return res.json(successResponse('Order status updated successfully', { order }));
  } catch (error) {
    return next(error);
  }
}

// GET /api/orders/admin/all
async function getAllOrders(req, res, next) {
  try {
    const orders = await orderModel.getAllOrders();
    return res.json(
      successResponse('Orders fetched successfully', {
        count: orders.length,
        orders,
      })
    );
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  placeOrder,
  getUserOrders,
  getOrderById,
  updateOrderStatus,
  getAllOrders,
};
