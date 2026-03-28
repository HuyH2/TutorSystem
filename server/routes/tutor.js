const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { protect: auth } = require('../middleware/auth');
const {
  searchTutors,
  getTutorById,
  getAvailableSubjects,
  getTutorStats
} = require('../controllers/tutorController');

// @route   GET /api/tutors/search
// @desc    Search tutors with filters
// @access  Public
router.get('/search', searchTutors);

// @route   GET /api/tutors/subjects
// @desc    Get available subjects
// @access  Public
router.get('/subjects', getAvailableSubjects);

// @route   GET /api/tutors/stats
// @desc    Get tutor statistics
// @access  Public
router.get('/stats', getTutorStats);

// @route   GET /api/tutors/:id
// @desc    Get tutor profile by ID
// @access  Public
router.get('/:id', getTutorById);

module.exports = router;