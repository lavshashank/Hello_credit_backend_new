# Hello Credit Backend - New & Clean

A clean, simple, and well-organized backend for Hello Credit application.

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Setup Environment Variables

Copy `.env.example` to `.env` and update the values:

```bash
cp .env.example .env
```

Edit `.env` with your configuration:
- MongoDB URI
- JWT Secret
- OTP settings
- SMS/Email service credentials (optional)

### 3. Start MongoDB

Make sure MongoDB is running on your system:

```bash
# Mac (Homebrew)
brew services start mongodb-community

# Linux
sudo systemctl start mongod

# Windows
# Start MongoDB from Services
```

### 4. Run the Server

**Development mode (with auto-reload):**
```bash
npm run dev
```

**Production mode:**
```bash
npm start
```

The server will start on `http://localhost:3004` (or the port specified in `.env`)

## 📁 Project Structure

```
Hello-Credit-Backend-New/
├── controllers/          # Business logic
│   └── otpController.js
├── models/              # MongoDB models
│   ├── User.js
│   └── Otp.js
├── routes/              # API routes
│   ├── otp.js
│   └── auth.js
├── middleware/          # Custom middleware
├── utils/               # Utility functions
│   ├── generateOtp.js
│   └── sendOtpSms.js
├── server.js            # Main server file
├── .env                 # Environment variables (create from .env.example)
└── package.json
```

## 🔌 API Endpoints

### Authentication Endpoints

#### Signup - Send OTP
```
POST /api/auth/signup/send-otp
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "mobile_number": "9852069694"
}

Response:
{
  "success": true,
  "message": "OTP sent successfully to your mobile number",
  "otp": "123456"  // Only in development
}
```

#### Signup - Verify OTP
```
POST /api/auth/signup/verify-otp
Content-Type: application/json

{
  "mobile_number": "9852069694",
  "otp": "123456"
}

Response:
{
  "success": true,
  "message": "Account created successfully",
  "token": "jwt_token_here",
  "user": {
    "id": "user_id",
    "name": "John Doe",
    "email": "john@example.com",
    "mobile_number": "9852069694",
    "isVerified": true
  }
}
```

#### Signup - One Step (Alternative)
```
POST /api/auth/signup
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "mobile_number": "9852069694"
}

Response:
{
  "success": true,
  "message": "OTP sent to your mobile number. Please verify to complete signup.",
  "otp": "123456"  // Only in development
}
```

### OTP Endpoints

#### Send OTP (Login)
```
POST /api/otp/send
Content-Type: application/json

{
  "mobile_number": "9852069694"
}

Response:
{
  "success": true,
  "message": "OTP sent successfully",
  "otp": "123456"  // Only in development
}
```

#### Verify OTP
```
POST /api/otp/verify
Content-Type: application/json

{
  "mobile_number": "9852069694",
  "otp": "123456"
}

Response:
{
  "success": true,
  "message": "OTP verified successfully",
  "token": "jwt_token_here",
  "user": {
    "id": "user_id",
    "mobile_number": "9852069694",
    "isVerified": true
  }
}
```

#### Resend OTP
```
POST /api/otp/resend
Content-Type: application/json

{
  "mobile_number": "9852069694"
}
```

## 🔧 Configuration

### Environment Variables

- `PORT` - Server port (default: 3004)
- `MONGODB_URI` - MongoDB connection string
- `JWT_SECRET` - Secret key for JWT tokens
- `JWT_EXPIRES_IN` - JWT expiration time (default: 7d)
- `OTP_EXPIRY_MINUTES` - OTP validity in minutes (default: 10)
- `OTP_LENGTH` - OTP length (default: 6)
- `FRONTEND_URL` - Frontend URL for CORS

## 📝 Features

- ✅ Clean code structure
- ✅ OTP generation and verification
- ✅ JWT token generation
- ✅ User management
- ✅ Automatic OTP expiry
- ✅ Rate limiting (max 5 attempts per OTP)
- ✅ MongoDB integration
- ✅ Error handling
- ✅ CORS support
- ✅ Development mode (OTP logged to console)

## 🔐 Security Features

- OTP expires after configured time
- Maximum 5 verification attempts per OTP
- JWT token authentication
- Input validation
- Automatic cleanup of expired OTPs

## 🧪 Testing

### Test Send OTP
```bash
curl -X POST http://localhost:3004/api/otp/send \
  -H "Content-Type: application/json" \
  -d '{"mobile_number":"9852069694"}'
```

### Test Verify OTP
```bash
curl -X POST http://localhost:3004/api/otp/verify \
  -H "Content-Type: application/json" \
  -d '{"mobile_number":"9852069694","otp":"123456"}'
```

## 📦 Next Steps

1. Integrate SMS service (Twilio, etc.)
2. Add email OTP option
3. Add user profile management
4. Add CIBIL form submission
5. Add payment integration
6. Add more authentication methods

## 🐛 Troubleshooting

### MongoDB Connection Error
- Make sure MongoDB is running
- Check `MONGODB_URI` in `.env`
- Verify MongoDB is accessible

### Port Already in Use
- Change `PORT` in `.env`
- Or kill the process using the port

### OTP Not Received
- In development, check console logs
- In production, configure SMS service
- Check OTP expiry settings

## 📄 License

ISC
