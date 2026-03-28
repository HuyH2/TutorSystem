const mongoose = require('mongoose');
require('dotenv').config();
const User = require('./models/User');
const Course = require('./models/Course');

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/tutor_system')
  .then(async () => {
    console.log('Connected to DB');

    // Tạo tutor mới cho Cấu Trúc Dữ Liệu
    const newTutor = new User({
      email: 'tutor.dsa@hcmut.edu.vn',
      password: '123456',
      role: 'tutor',
      profile: {
        firstName: 'Lê',
        lastName: 'Văn Cường',
        phone: '0909123456',
        bio: 'Chuyên gia Cấu Trúc Dữ Liệu và Giải Thuật'
      },
      tutorProfile: {
        subjects: ['Data Structures', 'Algorithms', 'C++'],
        experience: 6,
        hourlyRate: 180000,
        rating: { average: 4.7, count: 30 },
        availability: ['Monday', 'Wednesday', 'Friday'],
        bio: 'Giảng viên có 6 năm kinh nghiệm về CTDL và Giải thuật'
      },
      isActive: true,
      isVerified: true
    });
    await newTutor.save();
    console.log('✅ Created tutor:', newTutor.email, '| ID:', newTutor._id);

    // Tạo khóa học mới cho tutor này
    const newCourse = new Course({
      title: 'Cấu Trúc Dữ Liệu Nâng Cao',
      description: 'Khóa học CTDL nâng cao: Red-Black Tree, AVL, Graph algorithms, Dynamic Programming.',
      subject: 'Programming',
      tutor: newTutor._id,
      price: 700000,
      duration: 45,
      level: 'Advanced',
      maxStudents: 8,
      currentStudents: 0,
      schedule: {
        dayOfWeek: 'Friday',
        startTime: '14:00',
        endTime: '16:00'
      },
      isActive: true,
      tags: ['data structures', 'algorithms', 'advanced']
    });
    await newCourse.save();
    console.log('✅ Created course:', newCourse.title);

    console.log('\n🔐 New Tutor Account:');
    console.log('   Email: tutor.dsa@hcmut.edu.vn');
    console.log('   Password: 123456');

    mongoose.disconnect();
  })
  .catch(err => {
    console.error('Error:', err.message);
    mongoose.disconnect();
  });
