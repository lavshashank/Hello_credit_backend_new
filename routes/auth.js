const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// Signup - Send OTP
router.post('/signup/send-otp', authController.signupSendOtp);

// Signup - Verify OTP and complete signup
router.post('/signup/verify-otp', authController.signupVerifyOtp);

// Signup - Complete signup (alternative: one-step with OTP send)
router.post('/signup', authController.signup);

module.exports = router;
