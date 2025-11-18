const mongoose = require('mongoose');

const BlogSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, index: true },
    content: { type: String, required: true },
    author: { type: String, trim: true },
    tags: { type: [String], index: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Blog', BlogSchema);