const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const User = require('../models/User');
// const { createUserFromEmail } = require('../utils/userUtils'); // Tạm bỏ cái này nếu làm Login thường

// --- Helper Functions ---
// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );
};

// Send response with token
const sendTokenResponse = (user, statusCode, res, message = 'Success') => {
  const token = generateToken(user._id);
  
  // Remove password from output
  const userData = user.getPublicData();
  
  res.status(statusCode).json({
    success: true,
    message,
    data: {
      token,
      user: userData
    }
  });
};

// --- Main Controllers ---



// @desc    Login user with email and password
// @route   POST /api/auth/login
const login = async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const { email, password } = req.body;

    // Find user with password field
    const user = await User.findByEmailWithPassword(email);
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Verify password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Account has been deactivated. Please contact administrator.'
      });
    }

    // Send success response with token
    sendTokenResponse(user, 200, res, 'Login successful');

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during login',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId); // req.user có được từ middleware
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    res.status(200).json({ success: true, data: { user: user.getPublicData() } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ... Các hàm updateProfile, changePassword giữ nguyên như cũ của bạn ...

module.exports = {
  login,
  getMe,
  updateProfile: getMe, // Placeholder - you can implement these later
  changePassword: getMe, // Placeholder - you can implement these later
  logout: (req, res) => {
    res.status(200).json({
      success: true,
      message: 'Logged out successfully. Please remove token from client.'
    });
  }
};