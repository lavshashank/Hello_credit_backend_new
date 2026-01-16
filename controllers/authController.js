const User = require('../models/User');
const Otp = require('../models/Otp');
const generateOtp = require('../utils/generateOtp');
const sendOtpSms = require('../utils/sendOtpSms');
const jwt = require('jsonwebtoken');

/**
 * User Signup - Step 1: Send OTP
 */
exports.signupSendOtp = async (req, res) => {
  try {
    const { name, email, mobile_number } = req.body;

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

    // Validate email if provided
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address'
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ mobile_number });
    if (existingUser && existingUser.isVerified) {
      return res.status(400).json({
        success: false,
        message: 'User already exists. Please login instead.'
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

    // If user exists but not verified, update their info
    if (existingUser) {
      if (name) existingUser.name = name;
      if (email) existingUser.email = email;
      await existingUser.save();
    } else {
      // Create user (unverified for now)
      const user = new User({
        name: name || '',
        email: email || '',
        mobile_number
      });
      await user.save();
    }

    // Send OTP via SMS
    await sendOtpSms(mobile_number, otp);

    // Return success
    res.status(200).json({
      success: true,
      message: 'OTP sent successfully to your mobile number',
      // Only return OTP in development
      ...(process.env.NODE_ENV === 'development' && { otp })
    });
  } catch (error) {
    console.error('Signup Send OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send OTP. Please try again.'
    });
  }
};

/**
 * User Signup - Step 2: Verify OTP and Complete Signup
 */
exports.signupVerifyOtp = async (req, res) => {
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

    // Find or update user
    let user = await User.findOne({ mobile_number });
    
    if (!user) {
      // This shouldn't happen, but create user if needed
      user = new User({
        mobile_number,
        isVerified: true
      });
      await user.save();
    } else {
      // Mark user as verified
      user.isVerified = true;
      await user.save();
    }

    // Generate JWT token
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
      message: 'Account created successfully',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        mobile_number: user.mobile_number,
        isVerified: user.isVerified
      }
    });
  } catch (error) {
    console.error('Signup Verify OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to complete signup. Please try again.'
    });
  }
};

/**
 * Complete Signup (Alternative: Signup with OTP in one call)
 * This combines signup and OTP send in one step
 */
exports.signup = async (req, res) => {
  try {
    const { name, email, mobile_number } = req.body;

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

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address'
      });
    }

    // Check if user already exists and is verified
    const existingUser = await User.findOne({ mobile_number });
    if (existingUser && existingUser.isVerified) {
      return res.status(400).json({
        success: false,
        message: 'User already exists. Please login instead.'
      });
    }

    // Create or update user
    let user;
    if (existingUser) {
      if (name) existingUser.name = name;
      if (email) existingUser.email = email;
      await existingUser.save();
      user = existingUser;
    } else {
      user = new User({
        name: name || '',
        email: email || '',
        mobile_number
      });
      await user.save();
    }

    // Generate and send OTP
    const otpLength = parseInt(process.env.OTP_LENGTH) || 6;
    const otp = generateOtp(otpLength);
    const expiryMinutes = parseInt(process.env.OTP_EXPIRY_MINUTES) || 10;
    const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);

    // Invalidate previous unused OTPs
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

    // Send OTP
    await sendOtpSms(mobile_number, otp);

    // Return success
    res.status(200).json({
      success: true,
      message: 'OTP sent to your mobile number. Please verify to complete signup.',
      // Only return OTP in development
      ...(process.env.NODE_ENV === 'development' && { otp })
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create account. Please try again.'
    });
  }
};
