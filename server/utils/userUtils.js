const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const User = require('../models/User');
// const { createUserFromEmail } = require('../utils/userUtils'); // Tạm bỏ cái này nếu làm Login thường

// --- Helper Functions ---
const generateToken = (userId, role) => {
  return jwt.sign(
    { userId, role }, // Thêm role vào token để tiện phân quyền sau này
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );
};

const sendTokenResponse = (user, statusCode, res, message = 'Success') => {
  const token = generateToken(user._id, user.role);
  const userData = user.getPublicData(); // Hàm này bạn đã viết trong User Model

  res.status(statusCode).json({
    success: true,
    message,
    data: { token, user: userData }
  });
};

// --- Main Controllers ---

// @desc    Register new user
// @route   POST /api/auth/register
const register = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

    const { email, password, phone, tutorProfile } = req.body;

    // Check user tồn tại
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email đã được sử dụng' });
    }

    // Tạo user mới (Password sẽ tự hash nhờ pre-save hook trong Model)
    const user = new User({
      email,
      password,
      'profile.phone': phone,
      tutorProfile
    });

    await user.save();
    sendTokenResponse(user, 201, res, 'Đăng ký thành công');

  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Login user (Email & Password)
// @route   POST /api/auth/login
const login = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

    const { email, password } = req.body;

    // 1. Tìm user (kèm password field vì select: false)
    const user = await User.findByEmailWithPassword(email);

    if (!user) {
      return res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không đúng' });
    }

    // 2. CHECK PASSWORD (Phần quan trọng nhất bạn bị thiếu)
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không đúng' });
    }

    // 3. Check Active
    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Tài khoản đã bị khóa' });
    }

    sendTokenResponse(user, 200, res, 'Đăng nhập thành công');

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server' });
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
  register, // Đổi tên từ verifyEmail thành register cho đúng chuẩn
  login,
  getMe,
  // ... export các hàm khác
};