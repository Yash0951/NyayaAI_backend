const JudgmentEmbedding = require('../models/JudgmentEmbedding');
const { generateEmbedding } = require('./embeddingService');

/**
 * Index a judgment by generating embeddings and storing/updating in MongoDB
 * @param {string} judgmentId - MongoDB ObjectId of the judgment
 * @param {string} text - Text content to generate embedding for
 * @returns {Promise<Object>} The created/updated embedding document
 */
async function indexJudgment(judgmentId, text) {
  try {
    // Generate embedding for the text
    const embedding = await generateEmbedding(text);
    
    // Create or update the embedding document
    const result = await JudgmentEmbedding.findOneAndUpdate(
      { judgmentId },
      {
        judgmentId,
        embedding,
        text,
        updatedAt: new Date(),
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
      }
    );
    
    return result;
  } catch (error) {
    console.error('Error indexing judgment:', error);
    throw new Error('Failed to index judgment');
  }
}

module.exports = {
  indexJudgment,
};