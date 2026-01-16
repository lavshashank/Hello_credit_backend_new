const Otp = require('../models/Otp');
const User = require('../models/User');
const generateOtp = require('../utils/generateOtp');
const sendOtpSms = require('../utils/sendOtpSms');

/**
 * Send OTP to mobile number
 */
exports.sendOtp = async (req, res) => {
  try {
    const { mobile_number } = req.body;

    // Validation
    if (!mobile_number) {
      return res.status(400).json({
        success: false,
        message: 'Mobile number is required'
      });
    }

    // Validate mobile number format (10 digits)
    if (!/^[0-9]{10}$/.test(mobile_number)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 10-digit mobile number'
      });
    }

    // Generate OTP
    const otpLength = parseInt(process.env.OTP_LENGTH) || 6;
    const otp = generateOtp(otpLength);
    const expiryMinutes = parseInt(process.env.OTP_EXPIRY_MINUTES) || 10;
    const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);

    // Invalidate previous unused OTPs for this number
    await Otp.updateMany(
      { mobile_number, isUsed: false },
      { isUsed: true }
    );

    // Save new OTP
    const otpRecord = new Otp({
      mobile_number,
      otp,
      expiresAt
    });
    await otpRecord.save();

    // Send OTP via SMS
    await sendOtpSms(mobile_number, otp);

    // Return success (don't return OTP in production)
    res.status(200).json({
      success: true,
      message: 'OTP sent successfully',
      // Only return OTP in development
      ...(process.env.NODE_ENV === 'development' && { otp })
    });
  } catch (error) {
    console.error('Send OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send OTP. Please try again.'
    });
  }
};

/**
 * Verify OTP
 */
exports.verifyOtp = async (req, res) => {
  try {
    const { mobile_number, otp } = req.body;

    // Validation
    if (!mobile_number || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Mobile number and OTP are required'
      });
    }

    // Validate mobile number format
    if (!/^[0-9]{10}$/.test(mobile_number)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 10-digit mobile number'
      });
    }

    // Validate OTP format
    if (!/^[0-9]{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 6-digit OTP'
      });
    }

    // Find the OTP record
    const otpRecord = await Otp.findOne({
      mobile_number,
      isUsed: false,
      expiresAt: { $gt: new Date() }
    }).sort({ createdAt: -1 }); // Get the latest OTP

    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired OTP. Please request a new one.'
      });
    }

    // Check if too many attempts
    if (otpRecord.attempts >= 5) {
      await Otp.updateOne({ _id: otpRecord._id }, { isUsed: true });
      return res.status(400).json({
        success: false,
        message: 'Too many failed attempts. Please request a new OTP.'
      });
    }

    // Verify OTP
    if (otpRecord.otp !== otp) {
      // Increment attempts
      otpRecord.attempts += 1;
      await otpRecord.save();

      return res.status(400).json({
        success: false,
        message: 'Invalid OTP. Please try again.',
        attemptsLeft: 5 - otpRecord.attempts
      });
    }

    // OTP is valid - mark as used
    otpRecord.isUsed = true;
    await otpRecord.save();

    // Find or create user
    let user = await User.findOne({ mobile_number });
    
    if (!user) {
      user = new User({
        mobile_number,
        isVerified: true
      });
      await user.save();
    } else {
      user.isVerified = true;
      await user.save();
    }

    // Generate JWT token
    const jwt = require('jsonwebtoken');
    const token = jwt.sign(
      { 
        userId: user._id,
        mobile_number: user.mobile_number 
      },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    // Return success with token
    res.status(200).json({
      success: true,
      message: 'OTP verified successfully',
      token,
      user: {
        id: user._id,
        mobile_number: user.mobile_number,
        name: user.name,
        email: user.email,
        isVerified: user.isVerified
      }
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify OTP. Please try again.'
    });
  }
};

/**
 * Resend OTP
 */
exports.resendOtp = async (req, res) => {
  try {
    const { mobile_number } = req.body;

    // Validation
    if (!mobile_number) {
      return res.status(400).json({
        success: false,
        message: 'Mobile number is required'
      });
    }

    if (!/^[0-9]{10}$/.test(mobile_number)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 10-digit mobile number'
      });
    }

    // Call sendOtp logic
    // We can reuse the sendOtp function
    req.body = { mobile_number };
    return exports.sendOtp(req, res);
  } catch (error) {
    console.error('Resend OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to resend OTP. Please try again.'
    });
  }
};
