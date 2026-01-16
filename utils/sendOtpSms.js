/**
 * Send OTP via SMS
 * For now, we'll just log it. You can integrate Twilio or other SMS service later
 */

async function sendOtpSms(mobileNumber, otp) {
  try {
    // In development, just log the OTP
    if (process.env.NODE_ENV === 'development') {
      console.log(`📱 OTP for ${mobileNumber}: ${otp}`);
      console.log(`⏰ OTP expires in ${process.env.OTP_EXPIRY_MINUTES || 10} minutes`);
      return { success: true, message: 'OTP sent (logged in console)' };
    }

    // Production: Use Twilio or other SMS service
    // Uncomment and configure when ready
    /*
    const twilio = require('twilio');
    const client = twilio(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );

    const message = await client.messages.create({
      body: `Your Hello Credit OTP is: ${otp}. Valid for ${process.env.OTP_EXPIRY_MINUTES || 10} minutes.`,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: `+91${mobileNumber}`
    });

    return { success: true, messageId: message.sid };
    */

    // For now, return success
    return { success: true, message: 'OTP sent successfully' };
  } catch (error) {
    console.error('Error sending SMS:', error);
    throw new Error('Failed to send OTP via SMS');
  }
}

module.exports = sendOtpSms;
