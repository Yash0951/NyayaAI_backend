const Joi = require('joi');
const Blog = require('../models/Blog');
const AdminLogs = require('../models/AdminLogs');

const createSchema = Joi.object({
  title: Joi.string().required(),
  slug: Joi.string().required(),
  content: Joi.string().required(),
  author: Joi.string().optional(),
  tags: Joi.array().items(Joi.string()).optional(),
});

async function list(req, res) {
  const items = await Blog.find().sort({ createdAt: -1 }).limit(50);
  return res.json({ success: true, blog: items });
}

async function getBySlug(req, res) {
  const item = await Blog.findOne({ slug: req.params.slug });
  if (!item) return res.status(404).json({ success: false, message: 'Not found' });
  return res.json({ success: true, post: item });
}

async function create(req, res) {
  const { value, error } = createSchema.validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });
  const item = await Blog.create(value);
  try { await AdminLogs.create({ action: `CREATE_BLOG:${item.slug}`, adminId: req.user._id }); } catch {}
  return res.status(201).json({ success: true, post: item });
}

async function update(req, res) {
  const { value, error } = createSchema.validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });
  const item = await Blog.findOneAndUpdate({ slug: req.params.slug }, value, { new: true });
  if (!item) return res.status(404).json({ success: false, message: 'Not found' });
  try { await AdminLogs.create({ action: `UPDATE_BLOG:${item.slug}`, adminId: req.user._id }); } catch {}
  return res.json({ success: true, post: item });
}

async function remove(req, res) {
  const item = await Blog.findOne({ slug: req.params.slug });
  if (!item) return res.status(404).json({ success: false, message: 'Not found' });
  await item.deleteOne();
  try { await AdminLogs.create({ action: `DELETE_BLOG:${req.params.slug}`, adminId: req.user._id }); } catch {}
  return res.json({ success: true, message: 'Deleted' });
}

module.exports = { list, getBySlug, create, update, remove };