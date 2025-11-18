const { asyncWrapper } = require('../middlewares/asyncWrapper');
const Joi = require('joi');
const dayjs = require('dayjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const TokenBlacklist = require('../models/TokenBlacklist');
const EmailToken = require('../models/EmailToken');
const PasswordResetToken = require('../models/PasswordResetToken');
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../config/jwt');
const { FRONTEND_URL, NODE_ENV } = require('../config/env');
const { sendVerificationEmail, sendPasswordResetEmail } = require('../services/emailService');
const { generateToken, hashToken } = require('../utils/crypto');
const { toUserDTO } = require('../dtos/user.dto');

const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: NODE_ENV === 'production',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

const strongPassword = Joi.string()
  .min(8)
  .max(128)
  .pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[\\W_]).+$'))
  .messages({
    'string.pattern.base': 'Password must include upper, lower, number, and special character',
  });

const registerSchema = Joi.object({
  name: Joi.string().min(2).max(120).optional(),
  email: Joi.string().email().required(),
  password: strongPassword.required(),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).max(128).required(),
});

const forgotSchema = Joi.object({ email: Joi.string().email().required() });
const resetSchema = Joi.object({ password: strongPassword.required() });

exports.register = asyncWrapper(async (req, res) => {
  const { value, error } = registerSchema.validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });
  const { email, password, name } = value;

  const existing = await User.findOne({ email });
  if (existing) return res.status(409).json({ success: false, message: 'Email already registered' });

  const user = await User.create({ email, password, name, isVerified: false });

  // Email verification token
  const token = generateToken();
  const tokenHash = hashToken(token);
  const expiresAt = dayjs().add(24, 'hour').toDate();
  await EmailToken.create({ userId: user._id, tokenHash, expiresAt });
  await sendVerificationEmail(user, token);

  return res.status(201).json({ success: true, message: 'Registered successfully. Please verify your email.' });
});

exports.verifyEmail = asyncWrapper(async (req, res) => {
  const rawToken = req.params.token;
  if (!rawToken) return res.status(400).json({ success: false, message: 'Invalid token' });
  const tokenHash = hashToken(rawToken);
  const tokenDoc = await EmailToken.findOne({ tokenHash });
  if (!tokenDoc || tokenDoc.expiresAt < new Date()) {
    return res.status(400).json({ success: false, message: 'Token invalid or expired' });
  }
  const user = await User.findById(tokenDoc.userId);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  user.isVerified = true;
  await user.save();
  await EmailToken.deleteMany({ userId: user._id });
  return res.json({ success: true, message: 'Email verified successfully' });
});

exports.login = asyncWrapper(async (req, res) => {
  const { value, error } = loginSchema.validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });
  const { email, password } = value;

  const user = await User.findOne({ email });
  if (!user) return res.status(401).json({ success: false, message: 'Invalid credentials' });
  const match = await user.comparePassword(password);
  if (!match) return res.status(401).json({ success: false, message: 'Invalid credentials' });
  if (!user.isVerified) return res.status(403).json({ success: false, message: 'Please verify your email before login' });

  const access = signAccessToken({ sub: String(user._id), role: user.role });
  const refresh = signRefreshToken({ sub: String(user._id), role: user.role });

  // Update lastLogin timestamp
  user.lastLogin = new Date();
  await user.save();

  res.cookie('refreshToken', refresh.token, cookieOptions);
  return res.json({ success: true, accessToken: access.token, user: toUserDTO(user) });
});

exports.resendVerification = asyncWrapper(async (req, res) => {
  const { email } = req.body || {};
  if (!email) return res.status(400).json({ success: false, message: 'Email is required' });
  const user = await User.findOne({ email });
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  if (user.isVerified) return res.status(200).json({ success: true, message: 'Email already verified' });

  await EmailToken.deleteMany({ userId: user._id });
  const token = generateToken();
  const tokenHash = hashToken(token);
  const expiresAt = dayjs().add(24, 'hour').toDate();
  await EmailToken.create({ userId: user._id, tokenHash, expiresAt });
  await sendVerificationEmail(user, token);
  return res.json({ success: true, message: 'Verification email resent' });
});

exports.logout = asyncWrapper(async (req, res) => {
  // Try to blacklist access token jti if provided
  const auth = req.headers.authorization || '';
  const accessToken = auth.startsWith('Bearer ') ? auth.substring(7) : null;
  try {
    if (accessToken) {
      const decoded = jwt.decode(accessToken);
      if (decoded && decoded.jti && decoded.exp) {
        await TokenBlacklist.create({ jti: decoded.jti, type: 'access', expiresAt: new Date(decoded.exp * 1000) });
      }
    }
  } catch {}

  // Blacklist refresh token
  const rt = req.cookies && req.cookies.refreshToken ? req.cookies.refreshToken : null;
  if (rt) {
    try {
      const decoded = jwt.decode(rt);
      if (decoded && decoded.jti && decoded.exp) {
        await TokenBlacklist.create({ jti: decoded.jti, type: 'refresh', expiresAt: new Date(decoded.exp * 1000) });
      }
    } catch {}
  }

  res.clearCookie('refreshToken', { httpOnly: true, sameSite: 'lax', secure: NODE_ENV === 'production' });
  return res.json({ success: true, message: 'Logged out' });
});

exports.refreshToken = asyncWrapper(async (req, res) => {
  const rt = (req.cookies && req.cookies.refreshToken) || (req.body && req.body.refreshToken) || null;
  if (!rt) return res.status(401).json({ success: false, message: 'Missing refresh token' });

  let payload;
  try {
    payload = verifyRefreshToken(rt);
  } catch (e) {
    return res.status(401).json({ success: false, message: 'Invalid refresh token' });
  }
  // Check blacklist
  if (payload.jti) {
    const blacklisted = await TokenBlacklist.findOne({ jti: payload.jti, type: 'refresh' });
    if (blacklisted) return res.status(401).json({ success: false, message: 'Token revoked' });
  }

  const user = await User.findById(payload.sub);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });

  // Rotate refresh token: blacklist old and issue new
  const old = jwt.decode(rt);
  if (old && old.jti && old.exp) {
    await TokenBlacklist.create({ jti: old.jti, type: 'refresh', expiresAt: new Date(old.exp * 1000) });
  }

  const access = signAccessToken({ sub: String(user._id), role: user.role });
  const refresh = signRefreshToken({ sub: String(user._id), role: user.role });
  res.cookie('refreshToken', refresh.token, cookieOptions);
  return res.json({ success: true, accessToken: access.token });
});

exports.forgotPassword = asyncWrapper(async (req, res) => {
  const { value, error } = forgotSchema.validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });
  const { email } = value;
  const user = await User.findOne({ email });
  if (!user) return res.status(200).json({ success: true, message: 'If the email exists, reset instructions sent' });

  const token = generateToken();
  const tokenHash = hashToken(token);
  const expiresAt = dayjs().add(1, 'hour').toDate();
  await PasswordResetToken.deleteMany({ userId: user._id });
  await PasswordResetToken.create({ userId: user._id, tokenHash, expiresAt });
  await sendPasswordResetEmail(user, token);
  return res.status(200).json({ success: true, message: 'Reset instructions sent' });
});

exports.resetPassword = asyncWrapper(async (req, res) => {
  const { value, error } = resetSchema.validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });
  const rawToken = req.params.token;
  if (!rawToken) return res.status(400).json({ success: false, message: 'Invalid token' });
  const tokenHash = hashToken(rawToken);
  const tokenDoc = await PasswordResetToken.findOne({ tokenHash });
  if (!tokenDoc || tokenDoc.expiresAt < new Date()) {
    return res.status(400).json({ success: false, message: 'Token invalid or expired' });
  }
  const user = await User.findById(tokenDoc.userId).select('+password');
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  user.password = value.password; // will be hashed by pre-save hook
  await user.save();
  await PasswordResetToken.deleteMany({ userId: user._id });
  return res.json({ success: true, message: 'Password reset successful' });
});

exports.googleCallback = asyncWrapper(async (req, res) => {
  // Passport attaches user to req.user
  const user = req.user;
  if (!user) return res.status(401).json({ success: false, message: 'Google authentication failed' });

  const access = signAccessToken({ sub: String(user._id), role: user.role });
  const refresh = signRefreshToken({ sub: String(user._id), role: user.role });
  res.cookie('refreshToken', refresh.token, cookieOptions);
  return res.json({ success: true, accessToken: access.token, user: toUserDTO(user) });
});