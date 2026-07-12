const crypto = require('crypto');
const { pool } = require('../config/db');
const paymentModel = require('../models/payment.model');
const paystackService = require('../services/payment.service');

function generateReference(orderId) {
  return `LUXE-${orderId}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
}

async function initializePayment(req, res) {
  try {
    const { order_id } = req.body;
    const userId = req.user.id;

    if (!order_id) {
      return res.status(400).json({
        success: false,
        message: 'Order ID is required',
      });
    }

    const orderResult = await pool.query(
      'SELECT id, user_id, total_amount, status FROM orders WHERE id = $1 AND user_id = $2 LIMIT 1',
      [order_id, userId]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    const order = orderResult.rows[0];

    if (order.status === 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Order already paid',
      });
    }

    const userResult = await pool.query(
      'SELECT email FROM users WHERE id = $1 LIMIT 1',
      [userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const reference = generateReference(order.id);
    const paystackResponse = await paystackService.initializePayment(
      userResult.rows[0].email,
      order.total_amount,
      reference,
      { order_id: order.id, user_id: userId }
    );

    await paymentModel.createPayment({
      orderId: order.id,
      userId,
      amount: order.total_amount,
      reference,
      provider: 'paystack',
    });

    return res.json({
      success: true,
      message: 'Payment initialized',
      payment_url: paystackResponse?.data?.authorization_url,
      reference,
      amount: order.total_amount,
    });
  } catch (err) {
    console.error('Initialize payment error:', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

async function verifyPayment(req, res) {
  try {
    const { reference } = req.params;

    const payment = await paymentModel.getByReference(reference);

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found',
      });
    }

    if (payment.status === 'success') {
      return res.json({
        success: true,
        message: 'Payment already verified',
        payment,
      });
    }

    const paystackResponse = await paystackService.verifyPayment(reference);
    const verificationStatus = paystackResponse?.data?.status;
    const paidAmount = paystackResponse?.data?.amount;

    if (verificationStatus === 'success') {
      await paymentModel.updateStatus(reference, 'success');
      await paymentModel.markPaidAt(reference);

      await pool.query(
        `UPDATE orders
         SET status = 'paid',
             updated_at = NOW()
         WHERE id = $1`,
        [payment.order_id]
      );

      return res.json({
        success: true,
        message: 'Payment verified successfully',
        amount: paidAmount / 100,
      });
    }

    await paymentModel.updateStatus(reference, 'failed');

    return res.status(400).json({
      success: false,
      message: 'Payment verification failed',
    });
  } catch (err) {
    console.error('Verify payment error:', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

async function webhook(req, res) {
  try {
    const secret = process.env.PAYSTACK_SECRET_KEY;

    if (!secret) {
      return res.status(500).json({ message: 'PAYSTACK_SECRET_KEY is not configured' });
    }

    if (!req.rawBody) {
      return res.status(400).json({ message: 'Raw webhook body missing' });
    }

    const hash = crypto
      .createHmac('sha512', secret)
      .update(req.rawBody)
      .digest('hex');

    if (hash !== req.headers['x-paystack-signature']) {
      return res.status(401).json({ message: 'Invalid signature' });
    }

    const event = req.body;

    if (event?.event === 'charge.success') {
      const reference = event?.data?.reference;

      if (reference) {
        const payment = await paymentModel.getByReference(reference);

        if (payment) {
          await paymentModel.updateStatus(reference, 'success');
          await paymentModel.markPaidAt(reference);

          await pool.query(
            `UPDATE orders
             SET status = 'paid',
                 updated_at = NOW()
             WHERE id = $1`,
            [payment.order_id]
          );
        }
      }
    }

    return res.sendStatus(200);
  } catch (err) {
    console.error('Webhook error:', err.message);
    return res.sendStatus(500);
  }
}

async function getPaymentByOrder(req, res) {
  try {
    const payment = await paymentModel.getByOrderId(req.params.order_id);

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'No payment found for this order',
      });
    }

    return res.json({ success: true, payment });
  } catch (err) {
    console.error('Get payment error:', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

module.exports = {
  initializePayment,
  verifyPayment,
  webhook,
  getPaymentByOrder,
};
