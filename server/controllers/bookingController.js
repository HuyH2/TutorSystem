const Booking = require('../models/Booking');
const Course = require('../models/Course');
const User = require('../models/User');
const { validationResult } = require('express-validator');

// @desc    Get user's bookings
// @route   GET /api/bookings/my-bookings
// @access  Private
const getMyBookings = async (req, res) => {
  try {
    const userId = req.user.id;

    const bookings = await Booking.find({ student: userId })
      .populate({
        path: 'course',
        populate: {
          path: 'tutor',
          select: 'profile tutorProfile'
        }
      })
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      bookings: bookings
    });

  } catch (error) {
    console.error('Error fetching user bookings:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching bookings'
    });
  }
};

// @desc    Create a new booking
// @route   POST /api/bookings
// @access  Private (Student)
const createBooking = async (req, res) => {
  try {
    console.log('=== CREATE BOOKING DEBUG ===');
    console.log('req.user:', req.user);
    console.log('req.body:', req.body);
    console.log('req.user.id:', req.user?.id);
    console.log('===========================');

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const { courseId, startDate, sessions, notes, preferredPlatform } = req.body;

    // Check if user is a student/mentee
    if (req.user.role !== 'student' && req.user.role !== 'mentee') {
      return res.status(403).json({
        success: false,
        message: 'Only students can create bookings'
      });
    }

    // Get course details
    const course = await Course.findById(courseId).populate('tutor');
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    if (!course.isActive) {
      return res.status(400).json({
        success: false,
        message: 'This course is not available for booking'
      });
    }

    // Check if course has available slots
    if (course.currentStudents >= course.maxStudents) {
      return res.status(400).json({
        success: false,
        message: 'Course is fully booked'
      });
    }

    // Check if student already has pending/confirmed booking for this course
    const existingBooking = await Booking.findOne({
      student: req.user.id,
      course: courseId,
      status: { $in: ['pending', 'confirmed', 'in-progress'] }
    });

    if (existingBooking) {
      return res.status(400).json({
        success: false,
        message: 'You already have an active booking for this course'
      });
    }

    // Calculate total amount
    const sessionCount = sessions || 1;
    const totalAmount = course.price * sessionCount;

    // Create booking
    const bookingData = {
      student: req.user.id,
      tutor: course.tutor._id,
      course: courseId,
      sessions: {
        total: sessionCount,
        completed: 0,
        remaining: sessionCount
      },
      schedule: {
        startDate: new Date(startDate),
        sessions: [] // Will be populated later based on course schedule
      },
      payment: {
        totalAmount,
        paidAmount: 0,
        status: 'pending'
      },
      communication: {
        preferredPlatform: preferredPlatform || 'zoom'
      },
      notes: {
        student: notes
      }
    };

    const booking = new Booking(bookingData);
    await booking.save();

    // Populate the booking with related data
    await booking.populate([
      { path: 'student', select: 'profile' },
      { path: 'tutor', select: 'profile tutorProfile' },
      { path: 'course', select: 'title subject price duration' }
    ]);

    // Update course student count
    course.currentStudents += 1;
    await course.save();

    res.status(201).json({
      success: true,
      message: 'Booking created successfully',
      data: booking
    });

  } catch (error) {
    console.error('Create booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating booking',
      error: error.message
    });
  }
};

// @desc    Get booking by ID
// @route   GET /api/bookings/:id
// @access  Private
const getBookingById = async (req, res) => {
  try {
    const { id } = req.params;

    const booking = await Booking.findById(id)
      .populate('student', 'profile')
      .populate('tutor', 'profile tutorProfile')
      .populate('course', 'title subject price duration location materials');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Check if user is authorized to view this booking
    const isAuthorized = booking.student._id.toString() === req.user.id ||
                        booking.tutor._id.toString() === req.user.id ||
                        req.user.role === 'admin';

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this booking'
      });
    }

    res.json({
      success: true,
      data: booking
    });

  } catch (error) {
    console.error('Get booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching booking',
      error: error.message
    });
  }
};

// @desc    Update booking status
// @route   PUT /api/bookings/:id/status
// @access  Private
const updateBookingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    const validStatuses = ['pending', 'confirmed', 'in-progress', 'completed', 'cancelled', 'rejected'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    const booking = await Booking.findById(id);
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Check authorization based on status change
    let isAuthorized = false;
    
    if (req.user.role === 'admin') {
      isAuthorized = true;
    } else if (status === 'confirmed' || status === 'rejected') {
      // Only tutor can confirm or reject
      isAuthorized = booking.tutor.toString() === req.user.id;
    } else if (status === 'cancelled') {
      // Both student and tutor can cancel
      isAuthorized = booking.student.toString() === req.user.id || 
                    booking.tutor.toString() === req.user.id;
    }

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this booking status'
      });
    }

    // Update booking status
    booking.status = status;
    
    // Add notes based on user role
    if (notes) {
      if (req.user.id === booking.student.toString()) {
        booking.notes.student = notes;
      } else if (req.user.id === booking.tutor.toString()) {
        booking.notes.tutor = notes;
      } else if (req.user.role === 'admin') {
        booking.notes.admin = notes;
      }
    }

    // Handle cancellation
    if (status === 'cancelled') {
      booking.cancellation = {
        cancelledBy: req.user.id,
        reason: notes,
        cancelledAt: new Date(),
        refundAmount: booking.calculateRefund()
      };

      // Decrease course student count if booking was confirmed
      if (booking.status === 'confirmed') {
        const course = await Course.findById(booking.course);
        if (course) {
          course.currentStudents = Math.max(0, course.currentStudents - 1);
          await course.save();
        }
      }
    }

    await booking.save();

    // Populate the updated booking
    await booking.populate([
      { path: 'student', select: 'profile' },
      { path: 'tutor', select: 'profile tutorProfile' },
      { path: 'course', select: 'title subject price duration' }
    ]);

    res.json({
      success: true,
      message: `Booking ${status} successfully`,
      data: booking
    });

  } catch (error) {
    console.error('Update booking status error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating booking status',
      error: error.message
    });
  }
};

// @desc    Cancel booking
// @route   PUT /api/bookings/:id/cancel
// @access  Private
const cancelBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const booking = await Booking.findById(id);
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Check if user can cancel this booking
    const canCancel = booking.student.toString() === req.user.id || 
                     booking.tutor.toString() === req.user.id ||
                     req.user.role === 'admin';

    if (!canCancel) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to cancel this booking'
      });
    }

    // Check if booking can be cancelled
    if (!booking.canBeCancelled()) {
      return res.status(400).json({
        success: false,
        message: 'Booking cannot be cancelled at this time'
      });
    }

    // Calculate refund
    const refundAmount = booking.calculateRefund();

    // Update booking
    booking.status = 'cancelled';
    booking.cancellation = {
      cancelledBy: req.user.id,
      reason: reason || 'No reason provided',
      cancelledAt: new Date(),
      refundAmount
    };

    await booking.save();

    // Update course student count
    const course = await Course.findById(booking.course);
    if (course && booking.status === 'confirmed') {
      course.currentStudents = Math.max(0, course.currentStudents - 1);
      await course.save();
    }

    res.json({
      success: true,
      message: 'Booking cancelled successfully',
      data: {
        booking,
        refundAmount
      }
    });

  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Error cancelling booking',
      error: error.message
    });
  }
};

// @desc    Add rating/review to booking
// @route   POST /api/bookings/:id/rate
// @access  Private
const rateBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const { rating, comment } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be between 1 and 5'
      });
    }

    const booking = await Booking.findById(id);
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Check if booking is completed
    if (booking.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'You can only rate completed bookings'
      });
    }

    // Check authorization and determine rating type
    let ratingField;
    if (booking.student.toString() === req.user.id) {
      ratingField = 'studentRating';
    } else if (booking.tutor.toString() === req.user.id) {
      ratingField = 'tutorRating';
    } else {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to rate this booking'
      });
    }

    // Check if already rated
    if (booking.rating[ratingField] && booking.rating[ratingField].rating) {
      return res.status(400).json({
        success: false,
        message: 'You have already rated this booking'
      });
    }

    // Add rating
    booking.rating[ratingField] = {
      rating,
      comment,
      createdAt: new Date()
    };

    await booking.save();

    res.json({
      success: true,
      message: 'Rating added successfully',
      data: booking.rating
    });

  } catch (error) {
    console.error('Rate booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding rating',
      error: error.message
    });
  }
};

module.exports = {
  createBooking,
  getMyBookings,
  getBookingById,
  updateBookingStatus,
  cancelBooking,
  rateBooking
};