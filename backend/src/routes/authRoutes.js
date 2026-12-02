const express = require('express');
const router = express.Router();
const { signup, login, verifyOTP, refreshToken, getCurrentUser, updateProfile, forgotPassword, resetPassword, logout } = require('../controllers/authController');
const { authMiddleware } = require('../middleware/auth');
const { validateSignup, validateLogin, validateForgotPassword, validateProfileUpdate, validatePasswordReset } = require('../validators');

router.post('/signup', validateSignup, signup);
router.post('/login', validateLogin, login);
// OTP verification route is temporarily disabled.
// router.post('/verify-otp', verifyOTP);
router.post('/refresh-token', refreshToken);
router.post('/forgot-password', validateForgotPassword, forgotPassword);
router.post('/reset-password', validatePasswordReset, resetPassword);
router.get('/me', authMiddleware, getCurrentUser);
router.put('/profile', authMiddleware, validateProfileUpdate, updateProfile);
router.post('/logout', authMiddleware, logout);

module.exports = router;
