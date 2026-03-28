const User = require('../models/User');
const Course = require('../models/Course');
const { validationResult } = require('express-validator');

// @desc    Search tutors based on various criteria
// @route   GET /api/tutors/search
// @access  Public
const searchTutors = async (req, res) => {
  try {
    const {
      subject,
      minRating,
      maxPrice,
      minPrice,
      location,
      availability,
      level,
      sortBy,
      page = 1,
      limit = 10
    } = req.query;

    // Build search query
    const searchQuery = {
      role: 'tutor',
      isActive: true,
      'tutorProfile.isVerified': true
    };

    // Subject filter
    if (subject) {
      searchQuery['tutorProfile.subjects'] = { $in: [subject] };
    }

    // Rating filter
    if (minRating) {
      searchQuery['tutorProfile.rating.average'] = { 
        $gte: parseFloat(minRating) 
      };
    }

    // Price range filter
    if (minPrice || maxPrice) {
      searchQuery['tutorProfile.hourlyRate'] = {};
      if (minPrice) {
        searchQuery['tutorProfile.hourlyRate'].$gte = parseFloat(minPrice);
      }
      if (maxPrice) {
        searchQuery['tutorProfile.hourlyRate'].$lte = parseFloat(maxPrice);
      }
    }

    // Location filter (if provided)
    if (location) {
      searchQuery['tutorProfile.location'] = new RegExp(location, 'i');
    }

    // Build sort options
    let sortOptions = {};
    switch (sortBy) {
      case 'rating':
        sortOptions = { 'tutorProfile.rating.average': -1 };
        break;
      case 'price_low':
        sortOptions = { 'tutorProfile.hourlyRate': 1 };
        break;
      case 'price_high':
        sortOptions = { 'tutorProfile.hourlyRate': -1 };
        break;
      case 'experience':
        sortOptions = { 'tutorProfile.experience': -1 };
        break;
      default:
        sortOptions = { 'tutorProfile.rating.average': -1, createdAt: -1 };
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Execute search
    const tutors = await User.find(searchQuery)
      .select('profile tutorProfile createdAt')
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    // Get total count for pagination
    const total = await User.countDocuments(searchQuery);

    // Get courses for each tutor
    const tutorsWithCourses = await Promise.all(
      tutors.map(async (tutor) => {
        const courses = await Course.find({
          tutor: tutor._id,
          isActive: true
        })
        .select('title subject level price duration rating maxStudents currentStudents')
        .limit(3) // Limit to 3 courses per tutor for overview
        .sort({ 'rating.average': -1 });

        return {
          ...tutor,
          courses,
          totalCourses: await Course.countDocuments({
            tutor: tutor._id,
            isActive: true
          })
        };
      })
    );

    res.json({
      success: true,
      data: {
        tutors: tutorsWithCourses,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / parseInt(limit)),
          total,
          limit: parseInt(limit)
        },
        filters: {
          subject,
          minRating,
          maxPrice,
          minPrice,
          location,
          level,
          sortBy
        }
      }
    });

  } catch (error) {
    console.error('Search tutors error:', error);
    res.status(500).json({
      success: false,
      message: 'Error searching tutors',
      error: error.message
    });
  }
};

// @desc    Get tutor profile by ID
// @route   GET /api/tutors/:id
// @access  Public
const getTutorById = async (req, res) => {
  try {
    const { id } = req.params;

    const tutor = await User.findOne({
      _id: id,
      role: 'tutor',
      isActive: true
    }).select('profile tutorProfile createdAt');

    if (!tutor) {
      return res.status(404).json({
        success: false,
        message: 'Tutor not found'
      });
    }

    // Get all courses by this tutor
    const courses = await Course.find({
      tutor: id,
      isActive: true
    }).sort({ 'rating.average': -1, createdAt: -1 });

    // Get recent reviews from courses
    const allReviews = [];
    courses.forEach(course => {
      if (course.rating.reviews && course.rating.reviews.length > 0) {
        course.rating.reviews.forEach(review => {
          allReviews.push({
            ...review.toObject(),
            courseTitle: course.title,
            courseSubject: course.subject
          });
        });
      }
    });

    // Sort reviews by date and limit to recent ones
    const recentReviews = allReviews
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 10);

    // Calculate statistics
    const stats = {
      totalCourses: courses.length,
      totalStudents: courses.reduce((sum, course) => sum + course.currentStudents, 0),
      averageRating: tutor.tutorProfile.rating.average,
      totalReviews: tutor.tutorProfile.rating.count,
      subjects: [...new Set(courses.map(course => course.subject))],
      priceRange: {
        min: Math.min(...courses.map(course => course.price)),
        max: Math.max(...courses.map(course => course.price))
      }
    };

    res.json({
      success: true,
      data: {
        tutor,
        courses,
        recentReviews,
        stats
      }
    });

  } catch (error) {
    console.error('Get tutor error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching tutor profile',
      error: error.message
    });
  }
};

// @desc    Get available subjects
// @route   GET /api/tutors/subjects
// @access  Public
const getAvailableSubjects = async (req, res) => {
  try {
    const subjects = await User.aggregate([
      {
        $match: {
          role: 'tutor',
          isActive: true,
          'tutorProfile.isVerified': true
        }
      },
      {
        $unwind: '$tutorProfile.subjects'
      },
      {
        $group: {
          _id: '$tutorProfile.subjects',
          count: { $sum: 1 }
        }
      },
      {
        $sort: { count: -1 }
      }
    ]);

    res.json({
      success: true,
      data: subjects.map(item => ({
        subject: item._id,
        tutorCount: item.count
      }))
    });

  } catch (error) {
    console.error('Get subjects error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching subjects',
      error: error.message
    });
  }
};

// @desc    Get tutor statistics
// @route   GET /api/tutors/stats
// @access  Public
const getTutorStats = async (req, res) => {
  try {
    const stats = await User.aggregate([
      {
        $match: {
          role: 'tutor',
          isActive: true,
          'tutorProfile.isVerified': true
        }
      },
      {
        $group: {
          _id: null,
          totalTutors: { $sum: 1 },
          averageRating: { $avg: '$tutorProfile.rating.average' },
          averagePrice: { $avg: '$tutorProfile.hourlyRate' },
          totalExperience: { $sum: '$tutorProfile.experience' }
        }
      }
    ]);

    // Get price range
    const priceStats = await User.aggregate([
      {
        $match: {
          role: 'tutor',
          isActive: true,
          'tutorProfile.isVerified': true
        }
      },
      {
        $group: {
          _id: null,
          minPrice: { $min: '$tutorProfile.hourlyRate' },
          maxPrice: { $max: '$tutorProfile.hourlyRate' }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        ...stats[0],
        priceRange: priceStats[0] || { minPrice: 0, maxPrice: 0 }
      }
    });

  } catch (error) {
    console.error('Get tutor stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching tutor statistics',
      error: error.message
    });
  }
};

module.exports = {
  searchTutors,
  getTutorById,
  getAvailableSubjects,
  getTutorStats
};