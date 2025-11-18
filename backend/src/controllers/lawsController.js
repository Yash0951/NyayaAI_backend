const Joi = require('joi');
const LawLibrary = require('../models/LawLibrary');
const AdminLogs = require('../models/AdminLogs');

const createSchema = Joi.object({
  actName: Joi.string().required(),
  section: Joi.string().required(),
  description: Joi.string().optional(),
  penalties: Joi.string().optional(),
});

async function list(req, res) {
  const items = await LawLibrary.find().sort({ actName: 1, section: 1 }).limit(100);
  return res.json({ success: true, laws: items });
}

async function getBySection(req, res) {
  const item = await LawLibrary.findOne({ section: req.params.section });
  if (!item) return res.status(404).json({ success: false, message: 'Not found' });
  return res.json({ success: true, law: item });
}

async function create(req, res) {
  const { value, error } = createSchema.validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });
  const item = await LawLibrary.create(value);
  try { await AdminLogs.create({ action: `CREATE_LAW:${item._id}`, adminId: req.user._id }); } catch {}
  return res.status(201).json({ success: true, law: item });
}

async function update(req, res) {
  const { value, error } = createSchema.validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });
  const item = await LawLibrary.findByIdAndUpdate(req.params.id, value, { new: true });
  if (!item) return res.status(404).json({ success: false, message: 'Not found' });
  try { await AdminLogs.create({ action: `UPDATE_LAW:${item._id}`, adminId: req.user._id }); } catch {}
  return res.json({ success: true, law: item });
}

async function remove(req, res) {
  const item = await LawLibrary.findById(req.params.id);
  if (!item) return res.status(404).json({ success: false, message: 'Not found' });
  await item.deleteOne();
  try { await AdminLogs.create({ action: `DELETE_LAW:${req.params.id}`, adminId: req.user._id }); } catch {}
  return res.json({ success: true, message: 'Deleted' });
}

module.exports = { list, getBySection, create, update, remove };