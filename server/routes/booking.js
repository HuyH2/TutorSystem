const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { protect: auth } = require('../middleware/auth');
const {
  createBooking,
  getMyBookings,
  getTutorBookingRequests,
  getBookingById,
  updateBookingStatus,
  cancelBooking,
  rateBooking
} = require('../controllers/bookingController');

// Validation middleware for booking creation
const bookingValidation = [
  body('courseId')
    .notEmpty()
    .isMongoId()
    .withMessage('Valid course ID is required'),
  body('startDate')
    .isISO8601()
    .withMessage('Valid start date is required')
    .custom((value) => {
      const startDate = new Date(value);
      const now = new Date();
      if (startDate <= now) {
        throw new Error('Start date must be in the future');
      }
      return true;
    }),
  body('sessions')
    .optional()
    .isInt({ min: 1, max: 20 })
    .withMessage('Sessions must be between 1 and 20'),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes must not exceed 500 characters'),
  body('preferredPlatform')
    .optional()
    .isIn(['zoom', 'meet', 'teams', 'skype', 'discord', 'phone', 'in-person'])
    .withMessage('Invalid preferred platform')
];

// Status update validation
const statusValidation = [
  body('status')
    .isIn(['pending', 'confirmed', 'in-progress', 'completed', 'cancelled', 'rejected'])
    .withMessage('Invalid status'),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes must not exceed 500 characters')
];

// Rating validation
const ratingValidation = [
  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be between 1 and 5'),
  body('comment')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Comment must not exceed 500 characters')
];

// @route   POST /api/bookings
// @desc    Create new booking
// @access  Private (Student)
router.post('/', auth, createBooking);

// @route   GET /api/bookings/my-bookings
// @desc    Get user's bookings
// @access  Private
router.get('/my-bookings', auth, getMyBookings);

// @route   GET /api/bookings/tutor-requests
// @desc    Get tutor's booking requests
// @access  Private (Tutor only)
router.get('/tutor-requests', auth, getTutorBookingRequests);

// @route   GET /api/bookings/:id
// @desc    Get booking by ID
// @access  Private
router.get('/:id', auth, getBookingById);

// @route   PUT /api/bookings/:id
// @desc    Update booking (including status)
// @access  Private
router.put('/:id', auth, updateBookingStatus);

// @route   PUT /api/bookings/:id/status
// @desc    Update booking status
// @access  Private
router.put('/:id/status', auth, updateBookingStatus);

// @route   PUT /api/bookings/:id/cancel
// @desc    Cancel booking
// @access  Private
router.put('/:id/cancel', auth, cancelBooking);

// @route   POST /api/bookings/:id/rate
// @desc    Add rating/review to booking
// @access  Private
router.post('/:id/rate', auth, rateBooking);

module.exports = router;