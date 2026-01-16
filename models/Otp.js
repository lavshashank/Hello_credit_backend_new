const mongoose = require('mongoose');

const otpSchema = new mongoose.Schema({
  mobile_number: {
    type: String,
    required: true,
    trim: true,
    match: [/^[0-9]{10}$/, 'Please enter a valid 10-digit mobile number']
  },
  otp: {
    type: String,
    required: true
  },
  expiresAt: {
    type: Date,
    required: true,
    default: () => {
      const expiryMinutes = parseInt(process.env.OTP_EXPIRY_MINUTES) || 10;
      return new Date(Date.now() + expiryMinutes * 60 * 1000);
    }
  },
  isUsed: {
    type: Boolean,
    default: false
  },
  attempts: {
    type: Number,
    default: 0,
    max: 5
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 600 // Auto-delete after 10 minutes (TTL index)
  }
}, {
  timestamps: true
});

// TTL Index for automatic cleanup
otpSchema.index({ createdAt: 1 }, { expireAfterSeconds: 600 });

// Index for faster queries
otpSchema.index({ mobile_number: 1, isUsed: 1 });

module.exports = mongoose.model('Otp', otpSchema);
