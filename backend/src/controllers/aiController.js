const Joi = require('joi');
const { chatLimiter } = require('../middlewares/rateLimiters');
const ChatHistory = require('../models/ChatHistory');
const { OPENAI_API_KEY } = require('../config/env');

const chatSchema = Joi.object({
  message: Joi.string().min(1).max(4000).required(),
});

function cleanInput(text) {
  return text.trim();
}

function safetyFilter(text) {
  // Placeholder: implement robust filters later
  return text.length < 4000;
}

async function chat(req, res) {
  const { value, error } = chatSchema.validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });
  const userId = req.user ? req.user._id : null;
  const input = cleanInput(value.message);
  if (!safetyFilter(input)) return res.status(400).json({ success: false, message: 'Unsafe or too long input' });

  // Save to history (user may be optional for public chat; prefer auth)
  if (userId) {
    await ChatHistory.create({ userId, messages: [{ role: 'user', content: input }], timestamp: new Date() });
  }

  // Simple stub until OpenAI integration is configured
  if (!OPENAI_API_KEY) {
    return res.json({ success: true, reply: 'AI is not configured yet. Please set OPENAI_API_KEY.' });
  }

  // TODO: integrate OpenAI client and stream responses
  return res.json({ success: true, reply: 'This is a placeholder AI response.' });
}

async function ragSearch(req, res) {
  return res.status(501).json({ success: false, message: 'RAG search not implemented yet' });
}

async function judgmentSearch(req, res) {
  return res.status(501).json({ success: false, message: 'Judgment search not implemented yet' });
}

async function caseRecommender(req, res) {
  return res.status(501).json({ success: false, message: 'Case recommender not implemented yet' });
}

module.exports = { chat, ragSearch, judgmentSearch, caseRecommender, chatSchema };