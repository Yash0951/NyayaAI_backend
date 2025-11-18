const mongoose = require('mongoose');
const { generateEmbedding, indexJudgment, searchSimilar } = require('../../rag');
const JudgmentEmbedding = require('../../models/JudgmentEmbedding');
const OpenAI = require('openai');

// Mock OpenAI
jest.mock('openai');

describe('RAG Services', () => {
  let mockOpenAI;

  beforeEach(() => {
    mockOpenAI = {
      embeddings: {
        create: jest.fn()
      }
    };
    OpenAI.mockImplementation(() => mockOpenAI);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('generateEmbedding', () => {
    it('should generate embedding successfully', async () => {
      const mockEmbedding = [0.1, 0.2, 0.3, 0.4, 0.5];
      const mockResponse = {
        data: [{
          embedding: mockEmbedding
        }]
      };

      mockOpenAI.embeddings.create.mockResolvedValue(mockResponse);

      const text = 'This is a test judgment text';
      const result = await generateEmbedding(text);

      expect(result).toEqual(mockEmbedding);
      expect(mockOpenAI.embeddings.create).toHaveBeenCalledWith({
        model: 'text-embedding-ada-002',
        input: text
      });
    });

    it('should handle OpenAI API errors', async () => {
      mockOpenAI.embeddings.create.mockRejectedValue(new Error('OpenAI API error'));

      await expect(generateEmbedding('test text')).rejects.toThrow('Failed to generate embedding');
    });

    it('should handle empty text', async () => {
      const mockEmbedding = [0.0, 0.0, 0.0];
      const mockResponse = {
        data: [{
          embedding: mockEmbedding
        }]
      };

      mockOpenAI.embeddings.create.mockResolvedValue(mockResponse);

      const result = await generateEmbedding('');
      expect(result).toEqual(mockEmbedding);
    });
  });

  describe('indexJudgment', () => {
    it('should create new judgment embedding', async () => {
      const mockEmbedding = [0.1, 0.2, 0.3, 0.4, 0.5];
      const judgmentId = new mongoose.Types.ObjectId();
      const text = 'Test judgment content';

      mockOpenAI.embeddings.create.mockResolvedValue({
        data: [{ embedding: mockEmbedding }]
      });

      const result = await indexJudgment(judgmentId, text);

      expect(result).toBeTruthy();
      expect(result.judgmentId.toString()).toBe(judgmentId.toString());
      expect(result.text).toBe(text);
      expect(result.embedding).toEqual(mockEmbedding);

      // Verify it was saved to database
      const saved = await JudgmentEmbedding.findOne({ judgmentId });
      expect(saved).toBeTruthy();
      expect(saved.text).toBe(text);
    });

    it('should update existing judgment embedding', async () => {
      const judgmentId = new mongoose.Types.ObjectId();
      const originalText = 'Original judgment';
      const updatedText = 'Updated judgment content';
      const originalEmbedding = [0.1, 0.2, 0.3];
      const updatedEmbedding = [0.4, 0.5, 0.6];

      // Create original embedding
      await JudgmentEmbedding.create({
        judgmentId,
        text: originalText,
        embedding: originalEmbedding
      });

      mockOpenAI.embeddings.create.mockResolvedValue({
        data: [{ embedding: updatedEmbedding }]
      });

      const result = await indexJudgment(judgmentId, updatedText);

      expect(result.text).toBe(updatedText);
      expect(result.embedding).toEqual(updatedEmbedding);

      // Verify it was updated in database
      const updated = await JudgmentEmbedding.findOne({ judgmentId });
      expect(updated.text).toBe(updatedText);
      expect(updated.embedding).toEqual(updatedEmbedding);
    });

    it('should handle database errors', async () => {
      const judgmentId = new mongoose.Types.ObjectId();
      const text = 'Test judgment';

      mockOpenAI.embeddings.create.mockResolvedValue({
        data: [{ embedding: [0.1, 0.2, 0.3] }]
      });

      // Mock database save to fail
      jest.spyOn(JudgmentEmbedding.prototype, 'save').mockRejectedValue(new Error('Database error'));

      await expect(indexJudgment(judgmentId, text)).rejects.toThrow('Failed to index judgment');
    });
  });

  describe('searchSimilar', () => {
    beforeEach(async () => {
      // Create test embeddings
      const embeddings = [
        {
          judgmentId: new mongoose.Types.ObjectId(),
          text: 'Contract law and agreements between parties',
          embedding: [0.8, 0.6, 0.4, 0.2]
        },
        {
          judgmentId: new mongoose.Types.ObjectId(),
          text: 'Property rights and ownership disputes',
          embedding: [0.3, 0.7, 0.9, 0.1]
        },
        {
          judgmentId: new mongoose.Types.ObjectId(),
          text: 'Employment law and workplace disputes',
          embedding: [0.5, 0.3, 0.6, 0.8]
        }
      ];

      await JudgmentEmbedding.insertMany(embeddings);
    });

    it('should find similar judgments', async () => {
      const queryText = 'Contract disputes and legal agreements';
      const queryEmbedding = [0.7, 0.5, 0.3, 0.1]; // Similar to first embedding

      mockOpenAI.embeddings.create.mockResolvedValue({
        data: [{ embedding: queryEmbedding }]
      });

      const results = await searchSimilar(queryText, 2);

      expect(results).toHaveLength(2);
      expect(results[0]).toHaveProperty('judgmentId');
      expect(results[0]).toHaveProperty('text');
      expect(results[0]).toHaveProperty('score');
      expect(results[0].score).toBeGreaterThan(0);
      expect(results[0].score).toBeLessThanOrEqual(1);

      // Results should be sorted by score (descending)
      if (results.length > 1) {
        expect(results[0].score).toBeGreaterThanOrEqual(results[1].score);
      }
    });

    it('should respect limit parameter', async () => {
      const queryText = 'Legal matters';
      const queryEmbedding = [0.1, 0.2, 0.3, 0.4];

      mockOpenAI.embeddings.create.mockResolvedValue({
        data: [{ embedding: queryEmbedding }]
      });

      const results = await searchSimilar(queryText, 1);
      expect(results).toHaveLength(1);

      const resultsUnlimited = await searchSimilar(queryText, 5);
      expect(resultsUnlimited.length).toBeLessThanOrEqual(5);
    });

    it('should handle empty database', async () => {
      // Clear all embeddings
      await JudgmentEmbedding.deleteMany({});

      const queryText = 'Legal query';
      const queryEmbedding = [0.1, 0.2, 0.3, 0.4];

      mockOpenAI.embeddings.create.mockResolvedValue({
        data: [{ embedding: queryEmbedding }]
      });

      const results = await searchSimilar(queryText);
      expect(results).toEqual([]);
    });

    it('should handle embedding generation errors', async () => {
      mockOpenAI.embeddings.create.mockRejectedValue(new Error('Embedding error'));

      await expect(searchSimilar('test query')).rejects.toThrow('Failed to search similar judgments');
    });

    it('should handle exact matches', async () => {
      const queryText = 'Contract law and agreements between parties';
      const queryEmbedding = [0.8, 0.6, 0.4, 0.2]; // Exact match to first embedding

      mockOpenAI.embeddings.create.mockResolvedValue({
        data: [{ embedding: queryEmbedding }]
      });

      const results = await searchSimilar(queryText, 1);

      expect(results).toHaveLength(1);
      expect(results[0].text).toBe(queryText);
      expect(results[0].score).toBeCloseTo(1, 5); // Should be very close to 1 for exact match
    });
  });

  describe('Integration Tests', () => {
    it('should index and then search for judgments', async () => {
      const judgmentId1 = new mongoose.Types.ObjectId();
      const judgmentId2 = new mongoose.Types.ObjectId();
      const text1 = 'Criminal law and sentencing guidelines';
      const text2 = 'Civil procedure and court rules';

      // Mock embeddings for different texts
      mockOpenAI.embeddings.create
        .mockResolvedValueOnce({
          data: [{ embedding: [0.9, 0.7, 0.5, 0.3] }] // For text1
        })
        .mockResolvedValueOnce({
          data: [{ embedding: [0.2, 0.4, 0.6, 0.8] }] // For text2
        })
        .mockResolvedValueOnce({
          data: [{ embedding: [0.85, 0.65, 0.45, 0.25] }] // For search query (similar to text1)
        });

      // Index judgments
      await indexJudgment(judgmentId1, text1);
      await indexJudgment(judgmentId2, text2);

      // Search for similar content
      const results = await searchSimilar('Criminal sentencing and punishment', 2);

      expect(results).toHaveLength(2);
      expect(results[0].text).toBe(text1); // Should be most similar
      expect(results[0].score).toBeGreaterThan(0.9); // High similarity for near-match
    });

    it('should handle concurrent indexing and searching', async () => {
      const texts = [
        'Property law and real estate transactions',
        'Family law and divorce proceedings',
        'Corporate law and business formation',
        'Intellectual property and patent law'
      ];

      // Mock embeddings for all texts
      mockOpenAI.embeddings.create.mockResolvedValue({
        data: [{ embedding: [Math.random(), Math.random(), Math.random(), Math.random()] }]
      });

      // Index multiple judgments concurrently
      const indexingPromises = texts.map((text, index) => 
        indexJudgment(new mongoose.Types.ObjectId(), text)
      );

      await Promise.all(indexingPromises);

      // Search should work even during indexing
      const searchResults = await searchSimilar('Property and real estate law', 3);
      expect(searchResults).toHaveLength(3);
    });
  });
});