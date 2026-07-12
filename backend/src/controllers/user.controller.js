const bcrypt = require('bcryptjs');
const userModel = require('../models/user.model');

// GET /api/users/me
const getProfile = async (req, res) => {
  try {
    const user = await userModel.getUserById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    return res.json({ success: true, user });
  } catch (err) {
    console.error('Get profile error:', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// PUT /api/users/me
const updateProfile = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const fields = {};

    if (name) {
      fields.name = name;
    }

    if (email) {
      const taken = await userModel.emailExists(email, req.user.id);
      if (taken) {
        return res.status(400).json({
          success: false,
          message: 'Email already in use',
        });
      }

      fields.email = email;
    }

    if (password) {
      if (password.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'Password must be at least 6 characters',
        });
      }

      fields.password_hash = await bcrypt.hash(password, 10);
    }

    if (Object.keys(fields).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update',
      });
    }

    const user = await userModel.updateProfile(req.user.id, fields);

    return res.json({
      success: true,
      message: 'Profile updated successfully',
      user,
    });
  } catch (err) {
    console.error('Update profile error:', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// GET /api/users/me/addresses
const getAddresses = async (req, res) => {
  try {
    const addresses = await userModel.getAddresses(req.user.id);
    return res.json({ success: true, addresses });
  } catch (err) {
    console.error('Get addresses error:', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// POST /api/users/me/addresses
const addAddress = async (req, res) => {
  try {
    const {
      full_name,
      phone,
      street,
      city,
      state,
      country,
      postal_code,
      is_default,
    } = req.body;

    if (!full_name || !street || !city || !state) {
      return res.status(400).json({
        success: false,
        message: 'Full name, street, city and state are required',
      });
    }

    const address = await userModel.addAddress(req.user.id, {
      full_name,
      phone,
      street,
      city,
      state,
      country,
      postal_code,
      is_default,
    });

    return res.status(201).json({
      success: true,
      message: 'Address added successfully',
      address,
    });
  } catch (err) {
    console.error('Add address error:', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// PUT /api/users/me/addresses/:id
const updateAddress = async (req, res) => {
  try {
    const address = await userModel.getAddressById(req.params.id, req.user.id);

    if (!address) {
      return res.status(404).json({
        success: false,
        message: 'Address not found',
      });
    }

    const allowedFields = [
      'full_name',
      'phone',
      'street',
      'city',
      'state',
      'country',
      'postal_code',
      'is_default',
    ];

    const fields = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        fields[field] = req.body[field];
      }
    });

    if (Object.keys(fields).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update',
      });
    }

    const updated = await userModel.updateAddress(req.params.id, req.user.id, fields);

    return res.json({
      success: true,
      message: 'Address updated',
      address: updated,
    });
  } catch (err) {
    console.error('Update address error:', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// DELETE /api/users/me/addresses/:id
const deleteAddress = async (req, res) => {
  try {
    const address = await userModel.deleteAddress(req.params.id, req.user.id);

    if (!address) {
      return res.status(404).json({
        success: false,
        message: 'Address not found',
      });
    }

    return res.json({ success: true, message: 'Address deleted' });
  } catch (err) {
    console.error('Delete address error:', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// PUT /api/users/me/addresses/:id/default
const setDefaultAddress = async (req, res) => {
  try {
    const address = await userModel.setDefaultAddress(req.params.id, req.user.id);

    if (!address) {
      return res.status(404).json({
        success: false,
        message: 'Address not found',
      });
    }

    return res.json({
      success: true,
      message: 'Default address updated',
      address,
    });
  } catch (err) {
    console.error('Set default error:', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = {
  getProfile,
  updateProfile,
  getAddresses,
  addAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
};
