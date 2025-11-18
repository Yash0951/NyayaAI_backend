const mongoose = require('mongoose');

const LegalJudgmentSchema = new mongoose.Schema(
  {
    caseTitle: { type: String, required: true, trim: true },
    citation: { type: String, trim: true, index: true },
    court: { type: String, trim: true },
    year: { type: Number, min: 1800, max: 2100 },
    summary: { type: String },
    fullText: { type: String },
    embeddings: { type: [Number], index: true },
  },
  { timestamps: true }
);

// Text index for search across title, summary, fullText
LegalJudgmentSchema.index({ caseTitle: 'text', summary: 'text', fullText: 'text' });

module.exports = mongoose.model('LegalJudgment', LegalJudgmentSchema);