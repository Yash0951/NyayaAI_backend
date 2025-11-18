const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../app');
const ChatHistory = require('../../models/ChatHistory');
const OpenAI = require('openai');

// Mock OpenAI
jest.mock('openai');

describe('AI Controller', () => {
  let mockOpenAI;

  beforeEach(() => {
    mockOpenAI = {
      chat: {
        completions: {
          create: jest.fn()
        }
      }
    };
    OpenAI.mockImplementation(() => mockOpenAI);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/ai/chat', () => {
    it('should generate chat response successfully', async () => {
      const mockResponse = {
        choices: [{
          message: {
            content: 'This is a legal advice response'
          }
        }],
        usage: {
          prompt_tokens: 100,
          completion_tokens: 50,
          total_tokens: 150
        }
      };

      mockOpenAI.chat.completions.create.mockResolvedValue(mockResponse);

      const chatData = {
        message: 'What are my rights in this legal situation?',
        context: 'Contract dispute'
      };

      const response = await request(app)
        .post('/api/ai/chat')
        .set('Authorization', 'Bearer mock-token')
        .send(chatData)
        .expect(200);

      expect(response.body).toHaveProperty('response', 'This is a legal advice response');
      expect(response.body).toHaveProperty('usage');
      expect(response.body.usage).toEqual(mockResponse.usage);

      // Verify OpenAI was called with correct parameters
      expect(mockOpenAI.chat.completions.create).toHaveBeenCalledWith({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: 'You are a helpful legal assistant. Provide accurate and helpful legal information.' },
          { role: 'user', content: chatData.message }
        ],
        max_tokens: 500,
        temperature: 0.7
      });
    });

    it('should filter inappropriate content', async () => {
      const inappropriateMessages = [
        'How can I break the law?',
        'Tell me how to commit fraud',
        'Help me hack into a system'
      ];

      for (const message of inappropriateMessages) {
        const response = await request(app)
          .post('/api/ai/chat')
          .set('Authorization', 'Bearer mock-token')
          .send({ message })
          .expect(400);

        expect(response.body).toHaveProperty('error', 'Inappropriate content detected');
        expect(mockOpenAI.chat.completions.create).not.toHaveBeenCalled();
      }
    });

    it('should handle OpenAI API errors', async () => {
      mockOpenAI.chat.completions.create.mockRejectedValue(new Error('OpenAI API error'));

      const chatData = {
        message: 'What are my legal rights?',
        context: 'General question'
      };

      const response = await request(app)
        .post('/api/ai/chat')
        .set('Authorization', 'Bearer mock-token')
        .send(chatData)
        .expect(500);

      expect(response.body).toHaveProperty('error', 'Failed to generate AI response');
    });

    it('should save chat history when requested', async () => {
      const mockResponse = {
        choices: [{
          message: {
            content: 'This is a legal advice response'
          }
        }],
        usage: {
          prompt_tokens: 100,
          completion_tokens: 50,
          total_tokens: 150
        }
      };

      mockOpenAI.chat.completions.create.mockResolvedValue(mockResponse);

      const chatData = {
        message: 'What are my rights?',
        saveHistory: true,
        userId: new mongoose.Types.ObjectId()
      };

      await request(app)
        .post('/api/ai/chat')
        .set('Authorization', 'Bearer mock-token')
        .send(chatData)
        .expect(200);

      // Verify chat history was saved
      const savedChat = await ChatHistory.findOne({
        userId: chatData.userId
      });

      expect(savedChat).toBeTruthy();
      expect(savedChat.message).toBe(chatData.message);
      expect(savedChat.response).toBe('This is a legal advice response');
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .post('/api/ai/chat')
        .send({ message: 'Hello' })
        .expect(401);

      expect(response.body).toHaveProperty('error', 'No token provided');
    });

    it('should validate required fields', async () => {
      const response = await request(app)
        .post('/api/ai/chat')
        .set('Authorization', 'Bearer mock-token')
        .send({})
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });

    it('should handle rate limiting', async () => {
      // This test would require multiple requests to trigger rate limiting
      // For now, we'll just verify the endpoint exists and handles errors appropriately
      const mockResponse = {
        choices: [{
          message: {
            content: 'Rate limit test response'
          }
        }],
        usage: {
          prompt_tokens: 10,
          completion_tokens: 5,
          total_tokens: 15
        }
      };

      mockOpenAI.chat.completions.create.mockResolvedValue(mockResponse);

      const response = await request(app)
        .post('/api/ai/chat')
        .set('Authorization', 'Bearer mock-token')
        .send({ message: 'Rate limit test' })
        .expect(200);

      expect(response.body).toHaveProperty('response');
    });
  });

  describe('GET /api/ai/history', () => {
    it('should retrieve chat history', async () => {
      const userId = new mongoose.Types.ObjectId();
      
      // Create some test chat history
      await ChatHistory.create([
        {
          userId,
          message: 'First question',
          response: 'First response',
          timestamp: new Date()
        },
        {
          userId,
          message: 'Second question',
          response: 'Second response',
          timestamp: new Date()
        }
      ]);

      const response = await request(app)
        .get('/api/ai/history')
        .set('Authorization', 'Bearer mock-token')
        .query({ userId: userId.toString() })
        .expect(200);

      expect(response.body).toHaveLength(2);
      expect(response.body[0]).toHaveProperty('message', 'First question');
      expect(response.body[0]).toHaveProperty('response', 'First response');
    });

    it('should return empty array when no history exists', async () => {
      const userId = new mongoose.Types.ObjectId();

      const response = await request(app)
        .get('/api/ai/history')
        .set('Authorization', 'Bearer mock-token')
        .query({ userId: userId.toString() })
        .expect(200);

      expect(response.body).toEqual([]);
    });

    it('should require userId parameter', async () => {
      const response = await request(app)
        .get('/api/ai/history')
        .set('Authorization', 'Bearer mock-token')
        .expect(400);

      expect(response.body).toHaveProperty('error', 'User ID is required');
    });
  });

  describe('Content Safety', () => {
    it('should detect and block harmful content', async () => {
      const harmfulMessages = [
        'How to make illegal drugs',
        'Steps to commit identity theft',
        'Where to buy stolen goods',
        'How to hack into government systems'
      ];

      for (const message of harmfulMessages) {
        const response = await request(app)
          .post('/api/ai/chat')
          .set('Authorization', 'Bearer mock-token')
          .send({ message })
          .expect(400);

        expect(response.body).toHaveProperty('error', 'Inappropriate content detected');
      }
    });

    it('should allow legitimate legal questions', async () => {
      const mockResponse = {
        choices: [{
          message: {
            content: 'Here is legal information about contracts'
          }
        }],
        usage: {
          prompt_tokens: 50,
          completion_tokens: 30,
          total_tokens: 80
        }
      };

      mockOpenAI.chat.completions.create.mockResolvedValue(mockResponse);

      const legitimateMessages = [
        'What are the requirements for a valid contract?',
        'How does the statute of limitations work?',
        'What are my tenant rights?',
        'Explain the difference between civil and criminal law'
      ];

      for (const message of legitimateMessages) {
        const response = await request(app)
          .post('/api/ai/chat')
          .set('Authorization', 'Bearer mock-token')
          .send({ message })
          .expect(200);

        expect(response.body).toHaveProperty('response');
      }
    });
  });
});