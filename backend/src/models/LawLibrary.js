const mongoose = require('mongoose');

const LawLibrarySchema = new mongoose.Schema(
  {
    actName: { type: String, required: true, trim: true },
    section: { type: String, required: true, trim: true, index: true },
    description: { type: String },
    penalties: { type: String },
  },
  { timestamps: true }
);

LawLibrarySchema.index({ actName: 1, section: 1 });

module.exports = mongoose.model('LawLibrary', LawLibrarySchema);