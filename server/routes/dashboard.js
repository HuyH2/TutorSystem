const express = require('express');
const router = express.Router();
const { protect: auth } = require('../middleware/auth');
const {
  getDashboardData,
  getUpcomingSessions,
  getUserStats
} = require('../controllers/dashboardController');

// Get dashboard data
router.get('/data', auth, getDashboardData);

// Get upcoming sessions
router.get('/sessions', auth, getUpcomingSessions);

// Get user statistics
router.get('/stats', auth, getUserStats);

module.exports = router;