const JudgmentEmbedding = require('../models/JudgmentEmbedding');
const { generateEmbedding } = require('./embeddingService');

/**
 * Search for similar judgments using vector similarity
 * @param {string} text - Query text to search for
 * @param {number} limit - Maximum number of results (default: 5)
 * @returns {Promise<Array>} Array of similar judgments with scores
 */
async function searchSimilar(text, limit = 5) {
  try {
    // Generate embedding for the query text
    const queryEmbedding = await generateEmbedding(text);
    
    // Use MongoDB aggregation pipeline for vector search
    const results = await JudgmentEmbedding.aggregate([
      {
        $addFields: {
          similarity: {
            $let: {
              vars: {
                dotProduct: {
                  $sum: {
                    $map: {
                      input: { $range: [0, { $size: queryEmbedding }] },
                      in: {
                        $multiply: [
                          { $arrayElemAt: [queryEmbedding, '$$this'] },
                          { $arrayElemAt: ['$embedding', '$$this'] }
                        ]
                      }
                    }
                  }
                },
                queryMagnitude: {
                  $sqrt: {
                    $sum: {
                      $map: {
                        input: { $range: [0, { $size: queryEmbedding }] },
                        in: {
                          $pow: [
                            { $arrayElemAt: [queryEmbedding, '$$this'] },
                            2
                          ]
                        }
                      }
                    }
                  }
                },
                docMagnitude: {
                  $sqrt: {
                    $sum: {
                      $map: {
                        input: { $range: [0, { $size: '$embedding' }] },
                        in: {
                          $pow: [
                            { $arrayElemAt: ['$embedding', '$$this'] },
                            2
                          ]
                        }
                      }
                    }
                  }
                }
              },
              in: {
                $divide: [
                  '$$dotProduct',
                  { $multiply: ['$$queryMagnitude', '$$docMagnitude'] }
                ]
              }
            }
          }
        }
      },
      {
        $sort: { similarity: -1 }
      },
      {
        $limit: limit
      },
      {
        $project: {
          judgmentId: 1,
          text: 1,
          score: '$similarity'
        }
      }
    ]);
    
    return results;
  } catch (error) {
    console.error('Error searching similar judgments:', error);
    throw new Error('Failed to search similar judgments');
  }
}

module.exports = {
  searchSimilar,
};