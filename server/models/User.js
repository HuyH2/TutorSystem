const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    validate: {
      validator: function(email) {
        // Validate HCMUT email format
        return /^[^\s@]+@hcmut\.edu\.vn$/.test(email);
      },
      message: 'Email must be a valid HCMUT email address (@hcmut.edu.vn)'
    }
  },
  password: {
    type: String,
    default: null, // Không bắt buộc password ban đầu
    select: false // Don't include password in queries by default
  },
  role: {
    type: String,
    enum: ['mentee', 'tutor', 'admin'],
    default: function() {
      // Tự động phân quyền dựa trên email
      if (this.email) {
        // Logic phân quyền: có thể dựa trên domain, prefix, hoặc danh sách cố định
        // Ví dụ: nếu email có prefix là "tutor." thì là tutor, ngược lại là mentee
        if (this.email.startsWith('tutor.') || this.email.includes('.tutor')) {
          return 'tutor';
        }
      }
      return 'mentee'; // Mặc định là mentee (sinh viên cần được hướng dẫn)
    }
  },
  profile: {
    firstName: {
      type: String,
      trim: true,
      maxlength: [50, 'First name cannot exceed 50 characters'],
      default: function() {
        // Tự động tạo tên từ email
        if (this.email) {
          const localPart = this.email.split('@')[0];
          return localPart.split('.')[0] || 'User';
        }
        return 'User';
      }
    },
    lastName: {
      type: String,
      trim: true,
      maxlength: [50, 'Last name cannot exceed 50 characters'],
      default: function() {
        // Tự động tạo họ từ email
        if (this.email) {
          const localPart = this.email.split('@')[0];
          const parts = localPart.split('.');
          return parts.length > 1 ? parts[parts.length - 1] : '';
        }
        return '';
      }
    },
    studentId: {
      type: String,
      default: function() {
        // Tự động tạo student ID từ email nếu có pattern phù hợp
        if (this.email) {
          const localPart = this.email.split('@')[0];
          const numbers = localPart.match(/\d{7}/);
          return numbers ? numbers[0] : null;
        }
        return null;
      }
    },
    phone: {
      type: String,
      validate: {
        validator: function(phone) {
          if (!phone) return true; // Optional field
          return /^(\+84|0)[3|5|7|8|9][0-9]{8}$/.test(phone);
        },
        message: 'Please enter a valid Vietnamese phone number'
      }
    },
    avatar: {
      type: String,
      default: null
    },
    displayName: {
      type: String,
      default: function() {
        // Tạo tên hiển thị từ email
        if (this.email) {
          const localPart = this.email.split('@')[0];
          return localPart.replace(/\./g, ' ').replace(/\b\w/g, l => l.toUpperCase());
        }
        return 'User';
      }
    }
  },
  tutorProfile: {
    isVerified: {
      type: Boolean,
      default: false
    },
    subjects: [{
      type: String,
      trim: true
    }],
    experience: {
      type: Number,
      min: 0,
      default: 0
    },
    hourlyRate: {
      type: Number,
      min: 0
    },
    description: {
      type: String,
      maxlength: [500, 'Description cannot exceed 500 characters']
    },
    rating: {
      average: {
        type: Number,
        min: 0,
        max: 5,
        default: 0
      },
      count: {
        type: Number,
        default: 0
      }
    }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  emailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: {
    type: String,
    select: false
  },
  passwordResetToken: {
    type: String,
    select: false
  },
  passwordResetExpires: {
    type: Date,
    select: false
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better query performance
// Note: email index is already created by unique: true
userSchema.index({ 'profile.studentId': 1 });
userSchema.index({ role: 1 });
userSchema.index({ 'tutorProfile.subjects': 1 });

// Virtual for full name
userSchema.virtual('profile.fullName').get(function() {
  return `${this.profile.firstName} ${this.profile.lastName}`;
});

// Pre-save middleware to hash password
userSchema.pre('save', async function(next) {
  // Only run this function if password was actually modified
  if (!this.isModified('password')) return next();
  
  try {
    // Hash the password with cost of 12
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Instance method to compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Instance method to get public user data
userSchema.methods.getPublicData = function() {
  const user = this.toObject();
  delete user.password;
  delete user.emailVerificationToken;
  delete user.passwordResetToken;
  delete user.passwordResetExpires;
  return user;
};

// Static method to find user by email with password
userSchema.statics.findByEmailWithPassword = function(email) {
  return this.findOne({ email }).select('+password');
};

module.exports = mongoose.model('User', userSchema);