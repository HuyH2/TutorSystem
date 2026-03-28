const mongoose = require('mongoose');
require('dotenv').config();

const User = require('./models/User');
const Course = require('./models/Course');
const Booking = require('./models/Booking');

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/tutor_system')
  .then(async () => {
    console.log('Connected to DB');
    
    const bookings = await Booking.find()
      .populate('tutor', 'email profile')
      .populate('student', 'email profile')
      .populate('course', 'title');
    
    console.log('\n=== ALL BOOKINGS ===');
    bookings.forEach(b => {
      console.log('---');
      console.log('Booking ID:', b._id);
      console.log('Course:', b.course?.title);
      console.log('Student:', b.student?.email);
      console.log('Tutor:', b.tutor?.email);
      console.log('Status:', b.status);
    });

    console.log('\n=== ALL TUTORS ===');
    const tutors = await User.find({ role: 'tutor' }).select('email profile');
    tutors.forEach(t => {
      console.log('- ', t.email, '| ID:', t._id);
    });

    mongoose.disconnect();
  })
  .catch(err => {
    console.error('Error:', err);
    mongoose.disconnect();
  });
