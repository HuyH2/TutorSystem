const mongoose = require('mongoose');
require('dotenv').config();
const User = require('./models/User');

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/tutor_system')
  .then(async () => {
    console.log('Connected to DB');

    // Tạo mentee mới
    const newMentee = new User({
      email: 'mentee.demo@hcmut.edu.vn',
      password: '123456',
      role: 'mentee',
      profile: {
        firstName: 'Nguyễn',
        lastName: 'Văn Demo',
        phone: '0901234567',
        bio: 'Sinh viên năm 3 ngành Khoa học Máy tính'
      },
      isActive: true,
      isVerified: true
    });
    await newMentee.save();
    
    console.log('✅ Created mentee:', newMentee.email, '| ID:', newMentee._id);
    console.log('\n🔐 New Mentee Account:');
    console.log('   Email: mentee.demo@hcmut.edu.vn');
    console.log('   Password: 123456');

    mongoose.disconnect();
  })
  .catch(err => {
    console.error('Error:', err.message);
    mongoose.disconnect();
  });
