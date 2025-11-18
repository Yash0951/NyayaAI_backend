const Joi = require('joi');
const LegalJudgment = require('../models/LegalJudgment');
const AdminLogs = require('../models/AdminLogs');

const createSchema = Joi.object({
  caseTitle: Joi.string().required(),
  citation: Joi.string().optional(),
  court: Joi.string().optional(),
  year: Joi.number().integer().min(1800).max(2100).optional(),
  summary: Joi.string().optional(),
  fullText: Joi.string().optional(),
});

async function list(req, res) {
  const items = await LegalJudgment.find().sort({ createdAt: -1 }).limit(50);
  return res.json({ success: true, judgments: items });
}

async function getById(req, res) {
  const item = await LegalJudgment.findById(req.params.id);
  if (!item) return res.status(404).json({ success: false, message: 'Not found' });
  return res.json({ success: true, judgment: item });
}

async function create(req, res) {
  const { value, error } = createSchema.validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });
  const item = await LegalJudgment.create(value);
  try { await AdminLogs.create({ action: `CREATE_JUDGMENT:${item._id}`, adminId: req.user._id }); } catch {}
  return res.status(201).json({ success: true, judgment: item });
}

async function update(req, res) {
  const { value, error } = createSchema.validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });
  const item = await LegalJudgment.findByIdAndUpdate(req.params.id, value, { new: true });
  if (!item) return res.status(404).json({ success: false, message: 'Not found' });
  try { await AdminLogs.create({ action: `UPDATE_JUDGMENT:${item._id}`, adminId: req.user._id }); } catch {}
  return res.json({ success: true, judgment: item });
}

async function remove(req, res) {
  const item = await LegalJudgment.findById(req.params.id);
  if (!item) return res.status(404).json({ success: false, message: 'Not found' });
  await item.deleteOne();
  try { await AdminLogs.create({ action: `DELETE_JUDGMENT:${req.params.id}`, adminId: req.user._id }); } catch {}
  return res.json({ success: true, message: 'Deleted' });
}

module.exports = { list, getById, create, update, remove };