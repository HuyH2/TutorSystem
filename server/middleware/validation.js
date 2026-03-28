const { body } = require('express-validator');

const validateRegister = [
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email')
    .matches(/^[^\s@]+@hcmut\.edu\.vn$/)
    .withMessage('Email must be a valid HCMUT email address (@hcmut.edu.vn)'),
  
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one lowercase letter, one uppercase letter, and one number'),
  
  body('firstName')
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('First name is required and must not exceed 50 characters'),
  
  body('lastName')
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Last name is required and must not exceed 50 characters'),
  
  body('studentId')
    .matches(/^\d{7}$/)
    .withMessage('Student ID must be exactly 7 digits'),
  
  body('phone')
    .optional()
    .matches(/^(\+84|0)[3|5|7|8|9][0-9]{8}$/)
    .withMessage('Please enter a valid Vietnamese phone number'),
  
  body('role')
    .optional()
    .isIn(['student', 'tutor'])
    .withMessage('Role must be either student or tutor')
];

const validateLogin = [
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email')
    .matches(/^[^\s@]+@hcmut\.edu\.vn$/)
    .withMessage('Email must be a valid HCMUT email address (@hcmut.edu.vn)'),
  
  body('password')
    .isLength({ min: 1 })
    .withMessage('Password is required')
];

const validateEmailOnly = [
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email')
    .matches(/^[^\s@]+@hcmut\.edu\.vn$/)
    .withMessage('Email must be a valid HCMUT email address (@hcmut.edu.vn)')
];

const validateUpdateProfile = [
  body('firstName')
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('First name must not exceed 50 characters'),
  
  body('lastName')
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Last name must not exceed 50 characters'),
  
  body('phone')
    .optional()
    .matches(/^(\+84|0)[3|5|7|8|9][0-9]{8}$/)
    .withMessage('Please enter a valid Vietnamese phone number')
];

const validateChangePassword = [
  body('currentPassword')
    .isLength({ min: 1 })
    .withMessage('Current password is required'),
  
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('New password must contain at least one lowercase letter, one uppercase letter, and one number')
];

module.exports = {
  validateLogin,
  validateUpdateProfile,
  validateChangePassword
};