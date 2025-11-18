const mongoose = require('mongoose');

const judgmentEmbeddingSchema = new mongoose.Schema({
  judgmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'LegalJudgment',
    required: true,
    unique: true,
    index: true,
  },
  embedding: {
    type: [Number],
    required: true,
  },
  text: {
    type: String,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Create vector search index
judgmentEmbeddingSchema.index({ embedding: 'vector' });

// Update timestamp on save
judgmentEmbeddingSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

const JudgmentEmbedding = mongoose.model('JudgmentEmbedding', judgmentEmbeddingSchema);

module.exports = JudgmentEmbedding;