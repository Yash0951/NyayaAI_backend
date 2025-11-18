const Joi = require('joi');
const User = require('../models/User');
const ChatHistory = require('../models/ChatHistory');

const updateSchema = Joi.object({
  name: Joi.string().min(2).max(120).optional(),
  phone: Joi.string().min(6).max(20).optional(),
});

async function getProfile(req, res) {
  const user = req.user;
  return res.json({ success: true, user: { id: String(user._id), name: user.name, email: user.email, phone: user.phone, role: user.role, isVerified: user.isVerified, createdAt: user.createdAt, updatedAt: user.updatedAt, lastLogin: user.lastLogin } });
}

async function updateProfile(req, res) {
  const { value, error } = updateSchema.validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });
  const user = await User.findById(req.user._id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  if (value.name !== undefined) user.name = value.name;
  if (value.phone !== undefined) user.phone = value.phone;
  await user.save();
  return res.json({ success: true, message: 'Profile updated' });
}

async function getHistory(req, res) {
  const items = await ChatHistory.find({ userId: req.user._id }).sort({ timestamp: -1 }).limit(100);
  return res.json({ success: true, history: items });
}

async function deleteHistoryItem(req, res) {
  const id = req.params.id;
  const item = await ChatHistory.findOne({ _id: id, userId: req.user._id });
  if (!item) return res.status(404).json({ success: false, message: 'History item not found' });
  await item.deleteOne();
  return res.json({ success: true, message: 'History item deleted' });
}

module.exports = { getProfile, updateProfile, getHistory, deleteHistoryItem };