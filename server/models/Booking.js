const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  tutor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'in-progress', 'completed', 'cancelled', 'rejected'],
    default: 'pending'
  },
  bookingType: {
    type: String,
    enum: ['single', 'package'],
    default: 'single'
  },
  sessions: {
    total: {
      type: Number,
      default: 1,
      min: 1
    },
    completed: {
      type: Number,
      default: 0,
      min: 0
    },
    remaining: {
      type: Number,
      default: 1,
      min: 0
    }
  },
  schedule: {
    startDate: {
      type: Date,
      required: true
    },
    endDate: Date,
    sessions: [{
      date: Date,
      startTime: String,
      endTime: String,
      status: {
        type: String,
        enum: ['scheduled', 'completed', 'cancelled', 'no-show'],
        default: 'scheduled'
      },
      notes: String,
      attendance: {
        student: {
          type: Boolean,
          default: false
        },
        tutor: {
          type: Boolean,
          default: false
        }
      }
    }]
  },
  payment: {
    totalAmount: {
      type: Number,
      required: true,
      min: 0
    },
    paidAmount: {
      type: Number,
      default: 0,
      min: 0
    },
    currency: {
      type: String,
      default: 'VND'
    },
    method: {
      type: String,
      enum: ['cash', 'bank_transfer', 'momo', 'zalopay', 'credit_card'],
      default: 'cash'
    },
    status: {
      type: String,
      enum: ['pending', 'partial', 'paid', 'refunded'],
      default: 'pending'
    },
    transactions: [{
      amount: Number,
      method: String,
      transactionId: String,
      status: {
        type: String,
        enum: ['pending', 'success', 'failed']
      },
      createdAt: {
        type: Date,
        default: Date.now
      }
    }]
  },
  communication: {
    preferredPlatform: {
      type: String,
      enum: ['zoom', 'meet', 'teams', 'skype', 'discord', 'phone', 'in-person'],
      default: 'zoom'
    },
    contactInfo: {
      phone: String,
      email: String,
      platformId: String
    },
    meetingLinks: [{
      sessionDate: Date,
      platform: String,
      link: String,
      password: String
    }]
  },
  notes: {
    student: String,
    tutor: String,
    admin: String
  },
  cancellation: {
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reason: String,
    cancelledAt: Date,
    refundAmount: {
      type: Number,
      default: 0
    }
  },
  rating: {
    studentRating: {
      rating: {
        type: Number,
        min: 1,
        max: 5
      },
      comment: String,
      createdAt: Date
    },
    tutorRating: {
      rating: {
        type: Number,
        min: 1,
        max: 5
      },
      comment: String,
      createdAt: Date
    }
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
bookingSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  
  // Update remaining sessions
  if (this.sessions) {
    this.sessions.remaining = Math.max(0, this.sessions.total - this.sessions.completed);
  }
  
  next();
});

// Index for better query performance
bookingSchema.index({ student: 1, status: 1 });
bookingSchema.index({ tutor: 1, status: 1 });
bookingSchema.index({ course: 1 });
bookingSchema.index({ 'schedule.startDate': 1 });
bookingSchema.index({ status: 1, createdAt: -1 });

// Static methods
bookingSchema.statics.getBookingsByStudent = function(studentId, status = null) {
  const query = { student: studentId };
  if (status) {
    query.status = status;
  }
  return this.find(query)
    .populate('tutor', 'profile tutorProfile')
    .populate('course', 'title subject price duration')
    .sort({ createdAt: -1 });
};

bookingSchema.statics.getBookingsByTutor = function(tutorId, status = null) {
  const query = { tutor: tutorId };
  if (status) {
    query.status = status;
  }
  return this.find(query)
    .populate('student', 'profile')
    .populate('course', 'title subject price duration')
    .sort({ createdAt: -1 });
};

// Instance methods
bookingSchema.methods.canBeCancelled = function() {
  const now = new Date();
  const startDate = new Date(this.schedule.startDate);
  const hoursDifference = (startDate - now) / (1000 * 60 * 60);
  
  return this.status === 'pending' || 
         (this.status === 'confirmed' && hoursDifference > 24);
};

bookingSchema.methods.calculateRefund = function() {
  const now = new Date();
  const startDate = new Date(this.schedule.startDate);
  const hoursDifference = (startDate - now) / (1000 * 60 * 60);
  
  if (hoursDifference > 48) {
    return this.payment.totalAmount; // Full refund
  } else if (hoursDifference > 24) {
    return this.payment.totalAmount * 0.5; // 50% refund
  } else {
    return 0; // No refund
  }
};

module.exports = mongoose.model('Booking', bookingSchema);