const User = require('../models/User');
const Course = require('../models/Course');
const Booking = require('../models/Booking');
const { validationResult } = require('express-validator');

// Get dashboard data for logged in user
const getDashboardData = async (req, res) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    let dashboardData = {
      user: {
        id: userId,
        role: userRole,
        profile: req.user.profile
      }
    };

    if (userRole === 'mentee') {
      // Get student dashboard data
      const upcomingBookings = await Booking.find({
        student: userId,
        status: { $in: ['confirmed', 'in-progress'] }
      })
      .populate('course', 'title subject')
      .populate('tutor', 'profile')
      .sort({ 'schedule.startDate': 1 })
      .limit(5);

      const totalBookings = await Booking.countDocuments({ student: userId });
      const completedBookings = await Booking.countDocuments({ 
        student: userId, 
        status: 'completed' 
      });

      dashboardData.mentee = {
        upcomingBookings: upcomingBookings.map(booking => ({
          id: booking._id,
          courseTitle: booking.course?.title || 'Unknown Course',
          tutorName: `${booking.tutor?.profile?.firstName || ''} ${booking.tutor?.profile?.lastName || ''}`.trim(),
          startDate: booking.schedule?.startDate,
          status: booking.status,
          sessionsCompleted: booking.sessions?.completed || 0,
          sessionsTotal: booking.sessions?.total || 0
        })),
        stats: {
          totalBookings,
          completedBookings,
          activeBookings: upcomingBookings.length
        }
      };
    } else if (userRole === 'tutor') {
      // Get tutor dashboard data
      const upcomingBookings = await Booking.find({
        tutor: userId,
        status: { $in: ['confirmed', 'in-progress'] }
      })
      .populate('course', 'title subject')
      .populate('student', 'profile')
      .sort({ 'schedule.startDate': 1 })
      .limit(5);

      const totalStudents = await Booking.distinct('student', { tutor: userId });
      const totalEarnings = await Booking.aggregate([
        { $match: { tutor: userId, 'payment.status': 'completed' } },
        { $group: { _id: null, total: { $sum: '$payment.paidAmount' } } }
      ]);

      const myCourses = await Course.find({ tutor: userId, isActive: true })
        .select('title subject currentStudents maxStudents');

      dashboardData.tutor = {
        upcomingBookings: upcomingBookings.map(booking => ({
          id: booking._id,
          courseTitle: booking.course?.title || 'Unknown Course',
          studentName: `${booking.student?.profile?.firstName || ''} ${booking.student?.profile?.lastName || ''}`.trim(),
          startDate: booking.schedule?.startDate,
          status: booking.status,
          sessionsCompleted: booking.sessions?.completed || 0,
          sessionsTotal: booking.sessions?.total || 0
        })),
        stats: {
          totalStudents: totalStudents.length,
          totalEarnings: totalEarnings[0]?.total || 0,
          activeCourses: myCourses.length
        },
        courses: myCourses
      };
    }

    res.status(200).json({
      success: true,
      message: 'Dashboard data retrieved successfully',
      data: dashboardData
    });

  } catch (error) {
    console.error('Dashboard data error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving dashboard data',
      error: error.message
    });
  }
};

// Get upcoming sessions for calendar/schedule
const getUpcomingSessions = async (req, res) => {
  try {
    const userId = req.user.id;
    const { limit = 10, days = 30 } = req.query;

    const endDate = new Date();
    endDate.setDate(endDate.getDate() + parseInt(days));

    const bookings = await Booking.find({
      $or: [{ student: userId }, { tutor: userId }],
      status: { $in: ['confirmed', 'in-progress'] },
      'schedule.startDate': { $lte: endDate }
    })
    .populate('course', 'title subject schedule')
    .populate('student', 'profile')
    .populate('tutor', 'profile')
    .sort({ 'schedule.startDate': 1 })
    .limit(parseInt(limit));

    const sessions = bookings.map(booking => ({
      id: booking._id,
      title: booking.course?.title || 'Unknown Course',
      subject: booking.course?.subject,
      startDate: booking.schedule?.startDate,
      tutor: {
        name: `${booking.tutor?.profile?.firstName || ''} ${booking.tutor?.profile?.lastName || ''}`.trim(),
        id: booking.tutor?._id
      },
      student: {
        name: `${booking.student?.profile?.firstName || ''} ${booking.student?.profile?.lastName || ''}`.trim(),
        id: booking.student?._id
      },
      status: booking.status,
      isCurrentUser: {
        student: booking.student?._id?.toString() === userId,
        tutor: booking.tutor?._id?.toString() === userId
      }
    }));

    res.status(200).json({
      success: true,
      message: 'Upcoming sessions retrieved successfully',
      sessions,
      count: sessions.length
    });

  } catch (error) {
    console.error('Upcoming sessions error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving upcoming sessions',
      error: error.message
    });
  }
};

// Get user statistics
const getUserStats = async (req, res) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    let stats = {};

    if (userRole === 'mentee') {
      const totalBookings = await Booking.countDocuments({ student: userId });
      const completedBookings = await Booking.countDocuments({ 
        student: userId, 
        status: 'completed' 
      });
      const activeBookings = await Booking.countDocuments({ 
        student: userId, 
        status: { $in: ['confirmed', 'in-progress'] } 
      });
      const totalSpent = await Booking.aggregate([
        { $match: { student: userId, 'payment.status': 'completed' } },
        { $group: { _id: null, total: { $sum: '$payment.paidAmount' } } }
      ]);

      stats = {
        totalBookings,
        completedBookings,
        activeBookings,
        totalSpent: totalSpent[0]?.total || 0
      };
    } else if (userRole === 'tutor') {
      const totalStudents = await Booking.distinct('student', { tutor: userId });
      const completedSessions = await Booking.countDocuments({ 
        tutor: userId, 
        status: 'completed' 
      });
      const activeSessions = await Booking.countDocuments({ 
        tutor: userId, 
        status: { $in: ['confirmed', 'in-progress'] } 
      });
      const totalEarnings = await Booking.aggregate([
        { $match: { tutor: userId, 'payment.status': 'completed' } },
        { $group: { _id: null, total: { $sum: '$payment.paidAmount' } } }
      ]);

      stats = {
        totalStudents: totalStudents.length,
        completedSessions,
        activeSessions,
        totalEarnings: totalEarnings[0]?.total || 0
      };
    }

    res.status(200).json({
      success: true,
      message: 'User statistics retrieved successfully',
      stats
    });

  } catch (error) {
    console.error('User stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving user statistics',
      error: error.message
    });
  }
};

module.exports = {
  getDashboardData,
  getUpcomingSessions,
  getUserStats
};