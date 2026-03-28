const Course = require('../models/Course');
const Booking = require('../models/Booking');
const User = require('../models/User');
const { validationResult } = require('express-validator');

// @desc    Get all courses with filters
// @route   GET /api/courses
// @access  Public
const getCourses = async (req, res) => {
  try {
    const {
      subject,
      level,
      minPrice,
      maxPrice,
      minRating,
      tutorId,
      sortBy,
      page = 1,
      limit = 10
    } = req.query;

    // Build search query
    const searchQuery = { isActive: true };

    if (subject) {
      searchQuery.subject = subject;
    }

    if (level) {
      searchQuery.level = level;
    }

    if (tutorId) {
      searchQuery.tutor = tutorId;
    }

    if (minPrice || maxPrice) {
      searchQuery.price = {};
      if (minPrice) searchQuery.price.$gte = parseFloat(minPrice);
      if (maxPrice) searchQuery.price.$lte = parseFloat(maxPrice);
    }

    if (minRating) {
      searchQuery['rating.average'] = { $gte: parseFloat(minRating) };
    }

    // Build sort options
    let sortOptions = {};
    switch (sortBy) {
      case 'price_low':
        sortOptions = { price: 1 };
        break;
      case 'price_high':
        sortOptions = { price: -1 };
        break;
      case 'rating':
        sortOptions = { 'rating.average': -1 };
        break;
      case 'newest':
        sortOptions = { createdAt: -1 };
        break;
      default:
        sortOptions = { 'rating.average': -1, createdAt: -1 };
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Execute search
    const courses = await Course.find(searchQuery)
      .populate('tutor', 'profile tutorProfile')
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Course.countDocuments(searchQuery);

    res.json({
      success: true,
      data: {
        courses,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / parseInt(limit)),
          total,
          limit: parseInt(limit)
        }
      }
    });

  } catch (error) {
    console.error('Get courses error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching courses',
      error: error.message
    });
  }
};

// @desc    Get course by ID
// @route   GET /api/courses/:id
// @access  Public
const getCourseById = async (req, res) => {
  try {
    const { id } = req.params;

    const course = await Course.findById(id)
      .populate('tutor', 'profile tutorProfile');

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    // Get related courses from same tutor
    const relatedCourses = await Course.find({
      tutor: course.tutor._id,
      _id: { $ne: course._id },
      isActive: true
    })
    .limit(4)
    .select('title subject level price rating duration');

    res.json({
      success: true,
      data: {
        course,
        relatedCourses
      }
    });

  } catch (error) {
    console.error('Get course error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching course',
      error: error.message
    });
  }
};

// @desc    Create a new course (Tutor only)
// @route   POST /api/courses
// @access  Private (Tutor)
const createCourse = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    // Check if user is a tutor
    if (req.user.role !== 'tutor') {
      return res.status(403).json({
        success: false,
        message: 'Only tutors can create courses'
      });
    }

    const courseData = {
      ...req.body,
      tutor: req.user.id
    };

    const course = new Course(courseData);
    await course.save();

    // Populate tutor info
    await course.populate('tutor', 'profile tutorProfile');

    res.status(201).json({
      success: true,
      message: 'Course created successfully',
      data: course
    });

  } catch (error) {
    console.error('Create course error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating course',
      error: error.message
    });
  }
};

// @desc    Update course (Tutor only - own courses)
// @route   PUT /api/courses/:id
// @access  Private (Tutor)
const updateCourse = async (req, res) => {
  try {
    const { id } = req.params;

    const course = await Course.findById(id);
    
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    // Check if user owns the course
    if (course.tutor.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this course'
      });
    }

    // Update course
    const updatedCourse = await Course.findByIdAndUpdate(
      id,
      req.body,
      { new: true, runValidators: true }
    ).populate('tutor', 'profile tutorProfile');

    res.json({
      success: true,
      message: 'Course updated successfully',
      data: updatedCourse
    });

  } catch (error) {
    console.error('Update course error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating course',
      error: error.message
    });
  }
};

// @desc    Delete course (Tutor only - own courses)
// @route   DELETE /api/courses/:id
// @access  Private (Tutor)
const deleteCourse = async (req, res) => {
  try {
    const { id } = req.params;

    const course = await Course.findById(id);
    
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    // Check if user owns the course
    if (course.tutor.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this course'
      });
    }

    // Soft delete - mark as inactive instead of removing
    course.isActive = false;
    await course.save();

    res.json({
      success: true,
      message: 'Course deleted successfully'
    });

  } catch (error) {
    console.error('Delete course error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting course',
      error: error.message
    });
  }
};

// @desc    Add review to course
// @route   POST /api/courses/:id/reviews
// @access  Private (Students who completed booking)
const addCourseReview = async (req, res) => {
  try {
    const { id } = req.params;
    const { rating, comment } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be between 1 and 5'
      });
    }

    const course = await Course.findById(id);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    // Check if user has completed a booking for this course
    const completedBooking = await Booking.findOne({
      student: req.user.id,
      course: id,
      status: 'completed'
    });

    if (!completedBooking) {
      return res.status(403).json({
        success: false,
        message: 'You can only review courses you have completed'
      });
    }

    // Check if user already reviewed
    const existingReview = course.rating.reviews.find(
      review => review.student.toString() === req.user.id
    );

    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: 'You have already reviewed this course'
      });
    }

    // Add review
    course.rating.reviews.push({
      student: req.user.id,
      rating,
      comment,
      createdAt: new Date()
    });

    // Recalculate average rating
    const totalRating = course.rating.reviews.reduce((sum, review) => sum + review.rating, 0);
    course.rating.average = totalRating / course.rating.reviews.length;
    course.rating.count = course.rating.reviews.length;

    await course.save();

    res.json({
      success: true,
      message: 'Review added successfully',
      data: {
        rating: course.rating,
        newReview: course.rating.reviews[course.rating.reviews.length - 1]
      }
    });

  } catch (error) {
    console.error('Add review error:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding review',
      error: error.message
    });
  }
};

// @desc    Search courses by title, description, or tags
// @route   GET /api/courses/search
// @access  Public
const searchCourses = async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q || q.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
    }

    const searchQuery = q.trim();
    console.log(`🔍 Searching courses for: "${searchQuery}"`);

    // Create search criteria
    const searchCriteria = {
      isActive: true,
      $or: [
        { title: { $regex: searchQuery, $options: 'i' } },
        { description: { $regex: searchQuery, $options: 'i' } },
        { subject: { $regex: searchQuery, $options: 'i' } },
        { tags: { $in: [new RegExp(searchQuery, 'i')] } }
      ]
    };

    const courses = await Course.find(searchCriteria)
      .populate('tutor', 'profile.firstName profile.lastName profile.displayName tutorProfile.rating')
      .select('title description subject price level duration schedule maxStudents currentStudents tags rating')
      .limit(20)
      .sort({ 'rating.average': -1, currentStudents: -1 });

    console.log(`📚 Found ${courses.length} courses matching "${searchQuery}"`);

    res.status(200).json({
      success: true,
      count: courses.length,
      courses: courses
    });

  } catch (error) {
    console.error('❌ Course search error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during course search',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Sync currentStudents count based on actual bookings
// @route   POST /api/courses/sync-students
// @access  Public (for now, should be admin only in production)
const syncCourseStudents = async (req, res) => {
  try {
    const courses = await Course.find({});
    let updatedCount = 0;

    for (const course of courses) {
      // Count active bookings (pending, confirmed, in-progress)
      const activeBookings = await Booking.countDocuments({
        course: course._id,
        status: { $in: ['pending', 'confirmed', 'in-progress'] }
      });

      if (course.currentStudents !== activeBookings) {
        console.log(`Syncing course ${course.title}: ${course.currentStudents} -> ${activeBookings}`);
        course.currentStudents = activeBookings;
        await course.save();
        updatedCount++;
      }
    }

    res.json({
      success: true,
      message: `Synced ${updatedCount} courses`,
      updatedCount
    });

  } catch (error) {
    console.error('Sync course students error:', error);
    res.status(500).json({
      success: false,
      message: 'Error syncing course students',
      error: error.message
    });
  }
};

module.exports = {
  getCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  addCourseReview,
  searchCourses,
  syncCourseStudents
};