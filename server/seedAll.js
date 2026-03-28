const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const User = require('./models/User');
const Course = require('./models/Course');
const Booking = require('./models/Booking');

// Load environment variables
dotenv.config();

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/tutor_system');
    console.log('✅ MongoDB connected successfully');
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    process.exit(1);
  }
};

const seedAll = async () => {
  try {
    console.log('🌱 Starting complete database seeding...');

    // Clear all existing data
    console.log('🗑️  Clearing existing data...');
    await User.deleteMany({});
    await Course.deleteMany({});
    await Booking.deleteMany({});
    console.log('✅ Cleared all existing data');

    console.log('👥 Creating users...');
    
    // Create main test student
    const mainStudent = new User({
      email: 'student@hcmut.edu.vn',
      password: '123456',
      role: 'mentee',
      profile: {
        firstName: 'Nguyễn',
        lastName: 'Sinh Viên',
        phone: '0987654321',
        bio: 'Sinh viên năm 3 ngành CNTT'
      },
      isActive: true,
      isVerified: true
    });
    await mainStudent.save();

    // Create additional test student
    const testStudent = new User({
      email: 'student.test@hcmut.edu.vn',
      password: 'password123',
      role: 'mentee',
      profile: {
        firstName: 'Test',
        lastName: 'Student',
        phone: '0901234567',
        bio: 'Sinh viên test account'
      },
      isActive: true,
      isVerified: true
    });
    await testStudent.save();

    // Create demo mentee for report/presentation
    const demoMentee = new User({
      email: 'mentee.demo@hcmut.edu.vn',
      password: '123456',
      role: 'mentee',
      profile: {
        firstName: 'Nguyễn',
        lastName: 'Văn Demo',
        phone: '0909876543',
        bio: 'Sinh viên năm 3 ngành Khoa học Máy tính - Tài khoản demo'
      },
      isActive: true,
      isVerified: true
    });
    await demoMentee.save();

    // Create Math tutor
    const mathTutor = new User({
      email: 'tutor.math@hcmut.edu.vn',
      password: '123456',
      role: 'tutor',
      profile: {
        firstName: 'Nguyễn',
        lastName: 'Văn An',
        phone: '0912345678',
        bio: 'Giảng viên Toán, 5 năm kinh nghiệm'
      },
      tutorProfile: {
        subjects: ['Toán Cao Cấp', 'Đại Số Tuyến Tính', 'Giải Tích'],
        experience: 5,
        hourlyRate: 150000,
        rating: {
          average: 4.8,
          count: 25
        },
        availability: ['Monday', 'Wednesday', 'Friday'],
        bio: 'Chuyên gia về Toán học, có nhiều năm kinh nghiệm giảng dạy tại HCMUT'
      },
      isActive: true,
      isVerified: true
    });
    await mathTutor.save();

    // Create Programming tutor
    const programmingTutor = new User({
      email: 'tutor.programming@hcmut.edu.vn',
      password: '123456',
      role: 'tutor',
      profile: {
        firstName: 'Trần',
        lastName: 'Thị Bình',
        phone: '0908123456',
        bio: 'Chuyên gia lập trình, Senior Developer'
      },
      tutorProfile: {
        subjects: ['Python', 'JavaScript', 'Data Structures'],
        experience: 7,
        hourlyRate: 200000,
        rating: {
          average: 4.9,
          count: 40
        },
        availability: ['Tuesday', 'Thursday', 'Saturday'],
        bio: 'Senior Developer với 7 năm kinh nghiệm, chuyên về Python và web development'
      },
      isActive: true,
      isVerified: true
    });
    await programmingTutor.save();

    // Create additional example tutor
    const exampleTutor = new User({
      email: 'tutor.example@hcmut.edu.vn',
      password: 'tutor456',
      role: 'tutor',
      profile: {
        firstName: 'Example',
        lastName: 'Tutor',
        phone: '0905555555',
        bio: 'Tutor ví dụ cho hệ thống'
      },
      tutorProfile: {
        subjects: ['Math', 'Physics'],
        experience: 2,
        hourlyRate: 120000,
        rating: {
          average: 4.5,
          count: 15
        },
        availability: ['Monday', 'Tuesday', 'Wednesday'],
        bio: 'Tutor có kinh nghiệm về Toán và Vật lý'
      },
      isActive: true,
      isVerified: true
    });
    await exampleTutor.save();

    console.log('📚 Creating courses...');

    // Create courses
    const mathCourse = new Course({
      title: 'Toán Cao Cấp A1 - Giải Tích',
      description: 'Khóa học Toán Cao Cấp A1 dành cho sinh viên năm nhất. Bao gồm giới hạn, đạo hàm, tích phân và ứng dụng.',
      subject: 'Math',
      tutor: mathTutor._id,
      price: 500000,
      duration: 40,
      level: 'Beginner',
      maxStudents: 10,
      currentStudents: 5,
      schedule: {
        dayOfWeek: 'Monday',
        startTime: '08:00',
        endTime: '10:00'
      },
      isActive: true,
      tags: ['toán', 'giải tích', 'cơ bản']
    });
    await mathCourse.save();

    const pythonCourse = new Course({
      title: 'Lập Trình Python Bootcamp',
      description: 'Khóa học Python từ cơ bản đến nâng cao. Bao gồm syntax, OOP, web scraping và data analysis.',
      subject: 'Programming',
      tutor: programmingTutor._id,
      price: 800000,
      duration: 60,
      level: 'Intermediate',
      maxStudents: 8,
      currentStudents: 6,
      schedule: {
        dayOfWeek: 'Tuesday',
        startTime: '14:00',
        endTime: '16:00'
      },
      isActive: true,
      tags: ['python', 'programming', 'bootcamp']
    });
    await pythonCourse.save();

    const dsCourse = new Course({
      title: 'Cấu Trúc Dữ Liệu và Giải Thuật',
      description: 'Học các cấu trúc dữ liệu cơ bản và giải thuật. Bao gồm Array, Linked List, Stack, Queue, Tree, Graph.',
      subject: 'Programming',
      tutor: programmingTutor._id,
      price: 750000,
      duration: 50,
      level: 'Intermediate',
      maxStudents: 10,
      currentStudents: 7,
      schedule: {
        dayOfWeek: 'Thursday',
        startTime: '10:00',
        endTime: '12:00'
      },
      isActive: true,
      tags: ['data structures', 'algorithms', 'computer science']
    });
    await dsCourse.save();

    const physicsCourse = new Course({
      title: 'Vật Lý Đại Cương A1',
      description: 'Khóa học Vật Lý Đại Cương cho sinh viên năm nhất. Bao gồm cơ học, nhiệt học và sóng.',
      subject: 'Physics',
      tutor: exampleTutor._id,
      price: 600000,
      duration: 45,
      level: 'Beginner',
      maxStudents: 10,
      currentStudents: 8,
      schedule: {
        dayOfWeek: 'Wednesday',
        startTime: '09:00',
        endTime: '11:00'
      },
      isActive: true,
      tags: ['vật lý', 'cơ học', 'nhiệt học']
    });
    await physicsCourse.save();

    console.log('📝 Creating bookings...');

    // Create sample bookings
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    const dayAfterTomorrow = new Date();
    dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 2);

    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);

    // Booking 1: Main student - Math course
    const booking1 = new Booking({
      student: mainStudent._id,
      tutor: mathTutor._id,
      course: mathCourse._id,
      sessions: {
        total: 10,
        completed: 3,
        remaining: 7
      },
      schedule: {
        startDate: tomorrow,
        sessions: []
      },
      payment: {
        totalAmount: 500000,
        paidAmount: 500000,
        status: 'paid'
      },
      status: 'confirmed',
      notes: {
        student: 'Tôi muốn tập trung vào phần tích phân'
      }
    });
    await booking1.save();

    // Booking 2: Main student - Python course
    const booking2 = new Booking({
      student: mainStudent._id,
      tutor: programmingTutor._id,
      course: pythonCourse._id,
      sessions: {
        total: 15,
        completed: 0,
        remaining: 15
      },
      schedule: {
        startDate: dayAfterTomorrow,
        sessions: []
      },
      payment: {
        totalAmount: 800000,
        paidAmount: 0,
        status: 'pending'
      },
      status: 'pending',
      notes: {
        student: 'Muốn học về web development với Python'
      }
    });
    await booking2.save();

    // Booking 3: Test student - Physics course
    const booking3 = new Booking({
      student: testStudent._id,
      tutor: exampleTutor._id,
      course: physicsCourse._id,
      sessions: {
        total: 8,
        completed: 1,
        remaining: 7
      },
      schedule: {
        startDate: nextWeek,
        sessions: []
      },
      payment: {
        totalAmount: 600000,
        paidAmount: 600000,
        status: 'paid'
      },
      status: 'confirmed',
      notes: {
        student: 'Cần hỗ trợ về phần cơ học'
      }
    });
    await booking3.save();

    // Final counts and summary
    const userCount = await User.countDocuments();
    const courseCount = await Course.countDocuments();
    const bookingCount = await Booking.countDocuments();

    console.log('\n✅ Database seeded successfully!');
    console.log('📊 Created:');
    console.log(`   - ${userCount} users (${await User.countDocuments({role: 'mentee'})} students, ${await User.countDocuments({role: 'tutor'})} tutors)`);
    console.log(`   - ${courseCount} courses`);
    console.log(`   - ${bookingCount} bookings`);
    
    console.log('\n🔐 Test accounts:');
    console.log('   👨‍🎓 Students/Mentees:');
    console.log('      • student@hcmut.edu.vn / 123456');
    console.log('      • student.test@hcmut.edu.vn / password123');
    console.log('      • mentee.demo@hcmut.edu.vn / 123456 (Demo account)');
    console.log('   👨‍🏫 Tutors:');
    console.log('      • tutor.math@hcmut.edu.vn / 123456');
    console.log('      • tutor.programming@hcmut.edu.vn / 123456');
    console.log('      • tutor.example@hcmut.edu.vn / tutor456');

    console.log('\n🎯 Ready to test login functionality!');

  } catch (error) {
    console.error('❌ Error seeding database:', error.message);
    console.error('Stack trace:', error.stack);
  } finally {
    mongoose.connection.close();
    console.log('📤 Database connection closed');
  }
};

// Main execution
const main = async () => {
  await connectDB();
  await seedAll();
};

// Run if called directly
if (require.main === module) {
  main().catch(console.error);
}

module.exports = { seedAll, connectDB };