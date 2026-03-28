const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { protect: auth } = require('../middleware/auth');
const {
  getCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  addCourseReview,
  searchCourses,
  syncCourseStudents
} = require('../controllers/courseController');

console.log('Imported functions:', { getCourses, getCourseById, createCourse, updateCourse, deleteCourse, addCourseReview, searchCourses, syncCourseStudents });

// Validation middleware for course creation/update
const courseValidation = [
  body('title')
    .trim()
    .isLength({ min: 5, max: 100 })
    .withMessage('Course title must be between 5 and 100 characters'),
  body('description')
    .trim()
    .isLength({ min: 20, max: 1000 })
    .withMessage('Course description must be between 20 and 1000 characters'),
  body('subject')
    .isIn(['Math', 'Physics', 'Chemistry', 'Biology', 'English', 'Programming', 'Economics', 'Other'])
    .withMessage('Invalid subject'),
  body('level')
    .isIn(['Beginner', 'Intermediate', 'Advanced'])
    .withMessage('Invalid level'),
  body('price')
    .isNumeric()
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number'),
  body('duration')
    .isInt({ min: 30, max: 480 })
    .withMessage('Duration must be between 30 and 480 minutes'),
  body('maxStudents')
    .optional()
    .isInt({ min: 1, max: 10 })
    .withMessage('Max students must be between 1 and 10')
];

// Review validation
const reviewValidation = [
  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be between 1 and 5'),
  body('comment')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Comment must not exceed 500 characters')
];

// @route   GET /api/courses/search
// @desc    Search courses by query
// @access  Public
router.get('/search', searchCourses);

// @route   POST /api/courses/sync-students
// @desc    Sync currentStudents count based on actual bookings
// @access  Public (for now)
router.post('/sync-students', syncCourseStudents);

// @route   GET /api/courses
// @desc    Get all courses with filters
// @access  Public
router.get('/', getCourses);

// @route   GET /api/courses/:id
// @desc    Get course by ID
// @access  Public
router.get('/:id', getCourseById);

// @route   POST /api/courses
// @desc    Create new course (Tutor only)
// @access  Private (Tutor)
router.post('/', auth, createCourse);

// @route   PUT /api/courses/:id
// @desc    Update course (Tutor only - own courses)
// @access  Private (Tutor)
router.put('/:id', auth, updateCourse);

// @route   DELETE /api/courses/:id
// @desc    Delete course (Tutor only - own courses)
// @access  Private (Tutor)
router.delete('/:id', auth, deleteCourse);

// @route   POST /api/courses/:id/reviews
// @desc    Add review to course
// @access  Private (Students who completed booking)
router.post('/:id/reviews', auth, addCourseReview);

module.exports = router;