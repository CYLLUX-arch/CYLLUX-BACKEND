const adminModel = require('../models/admin.model');

function parseId(id) {
  const value = Number(id);
  return Number.isInteger(value) && value > 0 ? value : null;
}

// GET /api/admin/stats
async function getDashboardStats(req, res) {
  try {
    const stats = await adminModel.getStats();
    return res.json({ success: true, stats });
  } catch (err) {
    console.error('Stats error:', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

// GET /api/admin/users
async function getAllUsers(req, res) {
  try {
    const users = await adminModel.getAllUsers();
    return res.json({
      success: true,
      count: users.length,
      users,
    });
  } catch (err) {
    console.error('Get users error:', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

// GET /api/admin/users/:id
async function getUserById(req, res) {
  try {
    const userId = parseId(req.params.id);

    if (!userId) {
      return res.status(400).json({ success: false, message: 'Invalid user id' });
    }

    const user = await adminModel.getUserById(userId);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    return res.json({ success: true, user });
  } catch (err) {
    console.error('Get user error:', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

// PUT /api/admin/users/:id/role
async function updateUserRole(req, res) {
  try {
    const userId = parseId(req.params.id);
    const { role } = req.body;
    const validRoles = ['customer', 'admin'];

    if (!userId) {
      return res.status(400).json({ success: false, message: 'Invalid user id' });
    }

    if (!validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Role must be customer or admin',
      });
    }

    if (userId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Cannot change your own role',
      });
    }

    const user = await adminModel.updateUserRole(userId, role);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    return res.json({
      success: true,
      message: `User role updated to ${role}`,
      user,
    });
  } catch (err) {
    console.error('Update role error:', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

// DELETE /api/admin/users/:id
async function deleteUser(req, res) {
  try {
    const userId = parseId(req.params.id);

    if (!userId) {
      return res.status(400).json({ success: false, message: 'Invalid user id' });
    }

    if (userId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete your own account',
      });
    }

    const user = await adminModel.deleteUser(userId);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    return res.json({ success: true, message: 'User deleted successfully' });
  } catch (err) {
    console.error('Delete user error:', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

// GET /api/admin/orders
async function getAllOrders(req, res) {
  try {
    const orders = await adminModel.getAllOrders();
    return res.json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (err) {
    console.error('Get all orders error:', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

// PUT /api/admin/orders/:id/status
async function updateOrderStatus(req, res) {
  try {
    const orderId = parseId(req.params.id);
    const { status } = req.body;
    const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled', 'paid'];

    if (!orderId) {
      return res.status(400).json({ success: false, message: 'Invalid order id' });
    }

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${validStatuses.join(', ')}`,
      });
    }

    const order = await adminModel.updateOrderStatus(orderId, status);

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    return res.json({
      success: true,
      message: 'Order status updated',
      order,
    });
  } catch (err) {
    console.error('Update order error:', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

// GET /api/admin/products/low-stock
async function getLowStockProducts(req, res) {
  try {
    const products = await adminModel.getLowStockProducts();
    return res.json({
      success: true,
      count: products.length,
      products,
    });
  } catch (err) {
    console.error('Low stock error:', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

module.exports = {
  getDashboardStats,
  getAllUsers,
  getUserById,
  updateUserRole,
  deleteUser,
  getAllOrders,
  updateOrderStatus,
  getLowStockProducts,
};
