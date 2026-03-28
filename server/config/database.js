const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // Xóa bỏ object chứa options, chỉ để lại URI
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    
    console.log(`💾 Database: MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Database connection error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;