const express = require('express');
const passport = require('passport');
const router = express.Router();
const {
  register,
  login,
  logout,
  verifyEmail,
  forgotPassword,
  resetPassword,
  refreshToken,
  googleCallback,
  resendVerification,
} = require('../controllers/authController');
const { FRONTEND_URL } = require('../config/env');
const { loginLimiter } = require('../middlewares/rateLimiters');

router.post('/register', register);
router.post('/login', loginLimiter, login);
router.post('/logout', logout);
router.get('/verify/:token', verifyEmail);
router.post('/forgotpassword', forgotPassword);
router.put('/resetpassword/:token', resetPassword);
router.post('/refresh', refreshToken);
router.post('/resend-verification', resendVerification);

// Google OAuth
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'], session: false }));
router.get(
  '/google/callback',
  passport.authenticate('google', { failureRedirect: FRONTEND_URL + '/login', session: false }),
  googleCallback
);

module.exports = router;