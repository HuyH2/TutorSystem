# Tutor System Backend API

## Tổng quan
Backend API cho hệ thống Tutor System của HCMUT, sử dụng mô hình SSO (Single Sign-On) với email HCMUT. Hệ thống tự động tạo user và phân quyền dựa trên email pattern.

## Công nghệ sử dụng
- **Node.js** & **Express.js** - Server framework
- **MongoDB** & **Mongoose** - Database
- **JWT** - Authentication
- **bcrypt** - Password hashing
- **express-validator** - Input validation
- **cors** - Cross-origin resource sharing
- **helmet** - Security middleware
- **express-rate-limit** - Rate limiting

## Cài đặt và chạy

### Yêu cầu hệ thống
- Node.js >= 16.0.0
- MongoDB >= 4.4
- npm hoặc yarn

### Bước 1: Cài đặt dependencies
```bash
cd server
npm install
```

### Bước 2: Cấu hình environment variables
Tạo file `.env` trong thư mục `server` với nội dung:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/tutor_system
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRES_IN=24h
FRONTEND_URL=http://localhost:3000
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### Bước 3: Khởi động MongoDB
Đảm bảo MongoDB đang chạy trên hệ thống của bạn.

### Bước 4: Chạy server
```bash
# Development mode với nodemon
npm run dev

# Production mode
npm start
```

Server sẽ chạy tại: `http://localhost:5000`

## API Endpoints

### Authentication Routes (`/api/auth`)

#### POST `/api/auth/verify-email`
Xác minh email và tự động tạo user (nếu chưa có)
```json
{
  "email": "user@hcmut.edu.vn"
}
```

#### POST `/api/auth/login`
Đăng nhập SSO (chỉ cần email)
```json
{
  "email": "user@hcmut.edu.vn"
}
```

#### GET `/api/auth/me`
Lấy thông tin user hiện tại (cần token)

#### PUT `/api/auth/profile`
Cập nhật profile (cần token)
```json
{
  "firstName": "Nguyễn",
  "lastName": "Văn B",
  "phone": "0901234568"
}
```

#### PUT `/api/auth/change-password`
Đổi mật khẩu (cần token)
```json
{
  "currentPassword": "OldPassword123",
  "newPassword": "NewPassword123"
}
```

#### POST `/api/auth/logout`
Đăng xuất (cần token)

### Health Check
#### GET `/api/health`
Kiểm tra trạng thái server

## Cấu trúc thư mục
```
server/
├── config/
│   └── database.js          # Cấu hình MongoDB
├── controllers/
│   └── authController.js    # Authentication logic
├── middleware/
│   ├── auth.js             # JWT middleware
│   └── validation.js       # Input validation
├── models/
│   └── User.js             # User model
├── routes/
│   └── auth.js             # Auth routes
├── .env                    # Environment variables
├── .gitignore             # Git ignore rules
├── package.json           # Dependencies
├── server.js             # Main server file
└── README.md             # Documentation
```

## Auto Role Assignment
Hệ thống tự động phân quyền dựa trên email pattern:
- **Tutor**: Email có pattern `tutor.*`, `*.tutor`, `gv.*`, `teacher.*`, `prof.*`, `dr.*`
- **Mentee**: Tất cả email khác (mặc định)

## User Model Schema
```javascript
{
  email: String,              // HCMUT email (@hcmut.edu.vn)
  password: String,           // Optional (SSO không cần password)
  role: String,              // 'mentee', 'tutor', 'admin'
  profile: {
    firstName: String,
    lastName: String,
    studentId: String,        // 7 digits
    phone: String,           // Vietnamese phone format
    avatar: String
  },
  tutorProfile: {            // Only for tutors
    isVerified: Boolean,
    subjects: [String],
    experience: Number,
    hourlyRate: Number,
    description: String,
    rating: {
      average: Number,
      count: Number
    }
  },
  isActive: Boolean,
  emailVerified: Boolean,
  timestamps: true
}
```

## Security Features
- JWT authentication (SSO style)
- Auto user creation với email validation
- Input validation cho HCMUT email
- Rate limiting
- CORS configuration
- Helmet security headers
- Environment-based configuration
- Automatic role assignment

## Error Handling
API trả về response với format chuẩn:
```json
{
  "success": boolean,
  "message": "string",
  "data": object,        // Chỉ có khi success: true
  "errors": array        // Chỉ có khi validation errors
}
```

## Development Notes
- Sử dụng `npm run dev` để development với auto-reload
- Kiểm tra logs trong console để debug
- Database sẽ tự động tạo nếu chưa tồn tại
- Thay đổi `JWT_SECRET` trong production

## Testing
```bash
# Test server health
curl http://localhost:5000/api/health

# Test SSO login (tự động tạo user)
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"student.test@hcmut.edu.vn"}'

# Test với tutor email
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"tutor.nguyen@hcmut.edu.vn"}'
```