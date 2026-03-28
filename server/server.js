const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const dotenv = require('dotenv');
const connectDB = require('./config/database');

// Load environment variables
dotenv.config();

// Connect to database
connectDB();

const app = express();

// Trust proxy (for rate limiting behind reverse proxy)
app.set('trust proxy', 1);

// Security middleware
app.use(helmet());

// Rate limiting - Disabled for development
// const limiter = rateLimit({
//   windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
//   max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 1000, // Increase to 1000 requests per windowMs for development
//   message: {
//     success: false,
//     message: 'Too many requests from this IP, please try again later.'
//   }
// });

// Apply rate limiting to all requests - DISABLED for development
// app.use('/api/', limiter);

// CORS configuration - More permissive for development
const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = [
      process.env.FRONTEND_URL || 'http://localhost:3000',
      'http://localhost:3000',
      'http://localhost:5173', // Vite default port
      'http://localhost:5174', // Vite alternative port
      'http://127.0.0.1:3000',
      'http://127.0.0.1:5173', 
      'http://127.0.0.1:5174'
    ];
    
    console.log('🌐 CORS request from origin:', origin);
    
    // Allow requests with no origin (mobile apps, etc.)
    if (!origin) {
      console.log('✅ No origin - allowing request');
      return callback(null, true);
    }
    
    if (allowedOrigins.indexOf(origin) !== -1) {
      console.log('✅ Origin allowed:', origin);
      callback(null, true);
    } else {
      console.log('❌ Origin blocked:', origin);
      console.log('📝 Allowed origins:', allowedOrigins);
      // For development, allow all localhost origins
      if (origin.includes('localhost') || origin.includes('127.0.0.1')) {
        console.log('🔧 Dev mode: allowing localhost origin');
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin'],
  exposedHeaders: ['Content-Length', 'X-Foo', 'X-Bar'],
  preflightContinue: false,
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));

// Body parser middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: false, limit: '10mb' }));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/tutors', require('./routes/tutor'));
app.use('/api/courses', require('./routes/course'));
app.use('/api/bookings', require('./routes/booking'));
app.use('/api/dashboard', require('./routes/dashboard'));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });   
});

// Temporary endpoint to create multiple test users - REMOVE IN PRODUCTION
app.get('/api/create-test-users', async (req, res) => {
  try {
    const User = require('./models/User');
    
    // Define multiple test users
    const testUsers = [
      {
        email: 'student.test@hcmut.edu.vn',
        password: 'password123',
        role: 'mentee',
        profile: {
          firstName: 'Test',
          lastName: 'Student',
          studentId: '2021001',
          displayName: 'Test Student'
        },
        isActive: true,
        emailVerified: true
      },
      {
        email: 'tutor.example@hcmut.edu.vn',
        password: 'tutor456',
        role: 'tutor',
        profile: {
          firstName: 'Example',
          lastName: 'Tutor',
          displayName: 'Example Tutor'
        },
        tutorProfile: {
          isVerified: true,
          subjects: ['Math', 'Physics'],
          experience: 2,
          hourlyRate: 150000,
          description: 'Experienced tutor in Math and Physics',
          rating: {
            average: 4.5,
            count: 10
          }
        },
        isActive: true,
        emailVerified: true
      },
      {
        email: 'admin.system@hcmut.edu.vn',
        password: 'admin789',
        role: 'admin',
        profile: {
          firstName: 'System',
          lastName: 'Admin',
          displayName: 'System Admin'
        },
        isActive: true,
        emailVerified: true
      },
      {
        email: 'nguyen.van.a@hcmut.edu.vn',
        password: 'student123',
        role: 'mentee',
        profile: {
          firstName: 'Nguyễn Văn',
          lastName: 'A',
          studentId: '2021002',
          phone: '0901234567',
          displayName: 'Nguyễn Văn A'
        },
        isActive: true,
        emailVerified: true
      },
      {
        email: 'tran.thi.b@hcmut.edu.vn',
        password: 'tutor321',
        role: 'tutor',
        profile: {
          firstName: 'Trần Thị',
          lastName: 'B',
          phone: '0912345678',
          displayName: 'Trần Thị B'
        },
        tutorProfile: {
          isVerified: true,
          subjects: ['Chemistry', 'Biology'],
          experience: 3,
          hourlyRate: 180000,
          description: 'Chemistry and Biology specialist with 3 years experience',
          rating: {
            average: 4.8,
            count: 15
          }
        },
        isActive: true,
        emailVerified: true
      },
      {
        email: 'le.van.c@hcmut.edu.vn',
        password: 'tutor789',
        role: 'tutor',
        profile: {
          firstName: 'Lê Văn',
          lastName: 'C',
          phone: '0923456789',
          displayName: 'Lê Văn C'
        },
        tutorProfile: {
          isVerified: true,
          subjects: ['Programming', 'Math'],
          experience: 4,
          hourlyRate: 200000,
          description: 'Programming and Mathematics expert with 4 years experience',
          rating: {
            average: 4.7,
            count: 25
          }
        },
        isActive: true,
        emailVerified: true
      }
    ];
    
    const createdUsers = [];
    const existingUsers = [];
    
    for (const userData of testUsers) {
      // Check if user already exists
      const existingUser = await User.findOne({ email: userData.email });
      if (existingUser) {
        existingUsers.push(existingUser.email);
        continue;
      }
      
      // Create new user
      const user = new User(userData);
      await user.save();
      createdUsers.push({
        email: user.email,
        role: user.role,
        name: user.profile.displayName,
        id: user._id
      });
    }
    
    res.json({ 
      success: true, 
      message: `Created ${createdUsers.length} new users, ${existingUsers.length} already existed`,
      createdUsers,
      existingUsers,
      loginCredentials: [
        { email: 'student.test@hcmut.edu.vn', password: 'password123', role: 'mentee' },
        { email: 'tutor.example@hcmut.edu.vn', password: 'tutor456', role: 'tutor' },
        { email: 'admin.system@hcmut.edu.vn', password: 'admin789', role: 'admin' },
        { email: 'nguyen.van.a@hcmut.edu.vn', password: 'student123', role: 'mentee' },
        { email: 'tran.thi.b@hcmut.edu.vn', password: 'tutor321', role: 'tutor' },
        { email: 'le.van.c@hcmut.edu.vn', password: 'tutor789', role: 'tutor' }
      ]
    });
    
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error creating test users', error: error.message });
  }
});

// Temporary endpoint to create test courses - REMOVE IN PRODUCTION
app.get('/api/create-test-courses', async (req, res) => {
  try {
    const Course = require('./models/Course');
    const User = require('./models/User');
    
    // Get tutor users
    const tutors = await User.find({ role: 'tutor' });
    if (tutors.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'No tutors found. Create test users first.' 
      });
    }
    
    const testCourses = [
      {
        title: 'Calculus for Beginners',
        description: 'Learn the fundamentals of calculus including limits, derivatives, and integrals. Perfect for high school and university students.',
        subject: 'Math',
        level: 'Beginner',
        price: 150000,
        duration: 90,
        maxStudents: 5,
        schedule: {
          dayOfWeek: 'Monday',
          startTime: '19:00',
          endTime: '20:30'
        },
        location: {
          type: 'online',
          platform: 'Zoom'
        },
        requirements: ['Basic algebra knowledge', 'Calculator'],
        tags: ['calculus', 'math', 'derivatives', 'integrals']
      },
      {
        title: 'Physics Mechanics',
        description: 'Comprehensive course covering classical mechanics, motion, forces, and energy. Includes problem-solving techniques.',
        subject: 'Physics',
        level: 'Intermediate',
        price: 170000,
        duration: 120,
        maxStudents: 4,
        schedule: {
          dayOfWeek: 'Wednesday',
          startTime: '18:00',
          endTime: '20:00'
        },
        location: {
          type: 'online',
          platform: 'Google Meet'
        },
        requirements: ['Basic physics knowledge', 'Scientific calculator'],
        tags: ['physics', 'mechanics', 'forces', 'energy']
      },
      {
        title: 'Organic Chemistry Fundamentals',
        description: 'Master organic chemistry reactions, mechanisms, and structures. Great preparation for advanced chemistry courses.',
        subject: 'Chemistry',
        level: 'Intermediate',
        price: 180000,
        duration: 90,
        maxStudents: 3,
        schedule: {
          dayOfWeek: 'Friday',
          startTime: '19:30',
          endTime: '21:00'
        },
        location: {
          type: 'hybrid',
          platform: 'Zoom',
          address: 'HCMUT Campus'
        },
        requirements: ['General chemistry background'],
        tags: ['chemistry', 'organic', 'reactions', 'mechanisms']
      },
      {
        title: 'Python Programming Bootcamp',
        description: 'Learn Python from scratch including data structures, algorithms, and web development basics.',
        subject: 'Programming',
        level: 'Beginner',
        price: 200000,
        duration: 120,
        maxStudents: 6,
        schedule: {
          dayOfWeek: 'Saturday',
          startTime: '14:00',
          endTime: '16:00'
        },
        location: {
          type: 'online',
          platform: 'Discord'
        },
        requirements: ['Computer with Python installed'],
        tags: ['python', 'programming', 'coding', 'development']
      },
      {
        title: 'Advanced Linear Algebra',
        description: 'Deep dive into vector spaces, eigenvalues, matrix decomposition, and applications in data science.',
        subject: 'Math',
        level: 'Advanced',
        price: 220000,
        duration: 90,
        maxStudents: 3,
        schedule: {
          dayOfWeek: 'Tuesday',
          startTime: '20:00',
          endTime: '21:30'
        },
        location: {
          type: 'online',
          platform: 'Zoom'
        },
        requirements: ['Calculus knowledge', 'Basic linear algebra'],
        tags: ['linear algebra', 'matrices', 'vector spaces', 'advanced math']
      }
    ];
    
    const createdCourses = [];
    
    for (let i = 0; i < testCourses.length; i++) {
      const courseData = {
        ...testCourses[i],
        tutor: tutors[i % tutors.length]._id // Distribute courses among available tutors
      };
      
      const course = new Course(courseData);
      await course.save();
      
      await course.populate('tutor', 'profile tutorProfile');
      
      createdCourses.push({
        id: course._id,
        title: course.title,
        subject: course.subject,
        tutor: course.tutor.profile.displayName,
        price: course.price
      });
    }
    
    res.json({
      success: true,
      message: `Created ${createdCourses.length} test courses`,
      courses: createdCourses
    });
    
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Error creating test courses', 
      error: error.message 
    });
  }
});

// Welcome message
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to HCMUT Tutor System API',
    version: '1.0.0',
    docs: '/api/docs'
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Global error:', err);
  
  // CORS error
  if (err.message === 'Not allowed by CORS') {
    return res.status(403).json({
      success: false,
      message: 'CORS policy violation'
    });
  }
  
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Server Error',
    error: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`
🚀 Server running in ${process.env.NODE_ENV || 'development'} mode
📡 Port: ${PORT}
🌐 Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:3000'}
💾 Database: ${process.env.MONGODB_URI ? 'MongoDB Connected' : 'Database URL not configured'}
⏰ Started at: ${new Date().toLocaleString()}
  `);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
  console.log(`Unhandled Rejection: ${err.message}`);
  server.close(() => {
    process.exit(1);
  });
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.log(`Uncaught Exception: ${err.message}`);
  process.exit(1);
});

module.exports = app;