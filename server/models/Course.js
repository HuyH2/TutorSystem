const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
  tutor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  subject: {
    type: String,
    required: true,
    enum: ['Math', 'Physics', 'Chemistry', 'Biology', 'English', 'Programming', 'Economics', 'Other']
  },
  level: {
    type: String,
    required: true,
    enum: ['Beginner', 'Intermediate', 'Advanced']
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  duration: {
    type: Number, // Duration in minutes
    required: true,
    min: 30
  },
  maxStudents: {
    type: Number,
    default: 1,
    min: 1,
    max: 10
  },
  currentStudents: {
    type: Number,
    default: 0,
    min: 0
  },
  schedule: {
    dayOfWeek: {
      type: String,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    },
    startTime: String, // Format: "HH:mm"
    endTime: String,   // Format: "HH:mm"
    timezone: {
      type: String,
      default: 'Asia/Ho_Chi_Minh'
    }
  },
  location: {
    type: {
      type: String,
      enum: ['online', 'offline', 'hybrid'],
      default: 'online'
    },
    address: String,
    platform: String, // For online classes (Zoom, Meet, etc.)
    meetingLink: String
  },
  materials: [{
    name: String,
    description: String,
    url: String
  }],
  requirements: [String],
  tags: [String],
  isActive: {
    type: Boolean,
    default: true
  },
  rating: {
    average: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    count: {
      type: Number,
      default: 0
    },
    reviews: [{
      student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      rating: {
        type: Number,
        min: 1,
        max: 5
      },
      comment: String,
      createdAt: {
        type: Date,
        default: Date.now
      }
    }]
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update the updatedAt field before saving
courseSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Index for better search performance
courseSchema.index({ subject: 1, isActive: 1 });
courseSchema.index({ 'tutor': 1 });
courseSchema.index({ 'rating.average': -1 });
courseSchema.index({ price: 1 });

module.exports = mongoose.model('Course', courseSchema);