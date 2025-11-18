const request = require('supertest');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../../app');
const LegalJudgment = require('../../models/LegalJudgment');
const User = require('../../models/User');

let mongoServer;
let adminToken;
let userToken;
let adminUser;
let regularUser;

describe('Judgments Integration Tests', () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    await mongoose.connect(mongoUri);

    // Create test users
    adminUser = await User.create({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'AdminPass123!',
      role: 'admin',
      isEmailVerified: true
    });

    regularUser = await User.create({
      name: 'Regular User',
      email: 'user@example.com',
      password: 'UserPass123!',
      role: 'citizen',
      isEmailVerified: true
    });

    // Generate tokens
    adminToken = jwt.sign(
      { userId: adminUser._id, role: adminUser.role },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    userToken = jwt.sign(
      { userId: regularUser._id, role: regularUser.role },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    await LegalJudgment.deleteMany({});
  });

  describe('GET /api/judgments', () => {
    it('should list all judgments for authenticated users', async () => {
      // Create test judgments
      const judgments = [
        {
          title: 'Contract Dispute Case',
          caseNumber: '2023-CV-001',
          court: 'High Court',
          dateOfJudgment: new Date('2023-01-15'),
          summary: 'Contract dispute between two parties',
          fullText: 'Full judgment text here...',
          keywords: ['contract', 'dispute'],
          category: 'Civil Law'
        },
        {
          title: 'Property Rights Case',
          caseNumber: '2023-CV-002',
          court: 'Supreme Court',
          dateOfJudgment: new Date('2023-02-20'),
          summary: 'Property ownership dispute',
          fullText: 'Full judgment text here...',
          keywords: ['property', 'ownership'],
          category: 'Property Law'
        }
      ];

      await LegalJudgment.insertMany(judgments);

      const response = await request(app)
        .get('/api/judgments')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('judgments');
      expect(response.body.judgments).toHaveLength(2);
      expect(response.body).toHaveProperty('total', 2);
      expect(response.body).toHaveProperty('page', 1);
      expect(response.body).toHaveProperty('totalPages', 1);
    });

    it('should filter judgments by category', async () => {
      const judgments = [
        {
          title: 'Civil Case 1',
          caseNumber: '2023-CV-001',
          court: 'High Court',
          dateOfJudgment: new Date('2023-01-15'),
          summary: 'Civil matter',
          fullText: 'Full text...',
          keywords: ['civil'],
          category: 'Civil Law'
        },
        {
          title: 'Criminal Case 1',
          caseNumber: '2023-CR-001',
          court: 'Criminal Court',
          dateOfJudgment: new Date('2023-02-20'),
          summary: 'Criminal matter',
          fullText: 'Full text...',
          keywords: ['criminal'],
          category: 'Criminal Law'
        }
      ];

      await LegalJudgment.insertMany(judgments);

      const response = await request(app)
        .get('/api/judgments')
        .set('Authorization', `Bearer ${userToken}`)
        .query({ category: 'Civil Law' })
        .expect(200);

      expect(response.body.judgments).toHaveLength(1);
      expect(response.body.judgments[0].category).toBe('Civil Law');
    });

    it('should search judgments by keyword', async () => {
      const judgments = [
        {
          title: 'Contract Dispute',
          caseNumber: '2023-CV-001',
          court: 'High Court',
          dateOfJudgment: new Date('2023-01-15'),
          summary: 'Contract dispute case',
          fullText: 'Full contract judgment text...',
          keywords: ['contract', 'dispute'],
          category: 'Civil Law'
        },
        {
          title: 'Property Dispute',
          caseNumber: '2023-CV-002',
          court: 'Supreme Court',
          dateOfJudgment: new Date('2023-02-20'),
          summary: 'Property dispute case',
          fullText: 'Full property judgment text...',
          keywords: ['property', 'dispute'],
          category: 'Property Law'
        }
      ];

      await LegalJudgment.insertMany(judgments);

      const response = await request(app)
        .get('/api/judgments')
        .set('Authorization', `Bearer ${userToken}`)
        .query({ search: 'contract' })
        .expect(200);

      expect(response.body.judgments).toHaveLength(1);
      expect(response.body.judgments[0].title).toContain('Contract');
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .get('/api/judgments')
        .expect(401);

      expect(response.body).toHaveProperty('error', 'No token provided');
    });
  });

  describe('GET /api/judgments/:id', () => {
    it('should get judgment by ID', async () => {
      const judgment = await LegalJudgment.create({
        title: 'Test Case',
        caseNumber: '2023-CV-001',
        court: 'High Court',
        dateOfJudgment: new Date('2023-01-15'),
        summary: 'Test summary',
        fullText: 'Full judgment text here...',
        keywords: ['test'],
        category: 'Civil Law'
      });

      const response = await request(app)
        .get(`/api/judgments/${judgment._id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('title', 'Test Case');
      expect(response.body).toHaveProperty('caseNumber', '2023-CV-001');
      expect(response.body).toHaveProperty('fullText');
    });

    it('should return 404 for non-existent judgment', async () => {
      const nonExistentId = new mongoose.Types.ObjectId();

      const response = await request(app)
        .get(`/api/judgments/${nonExistentId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('error', 'Judgment not found');
    });

    it('should validate ObjectId format', async () => {
      const response = await request(app)
        .get('/api/judgments/invalid-id')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('POST /api/judgments (Admin only)', () => {
    it('should create new judgment as admin', async () => {
      const judgmentData = {
        title: 'New Case',
        caseNumber: '2023-CV-003',
        court: 'District Court',
        dateOfJudgment: '2023-03-15',
        summary: 'New case summary',
        fullText: 'Full text of the new judgment...',
        keywords: ['new', 'case'],
        category: 'Civil Law'
      };

      const response = await request(app)
        .post('/api/judgments')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(judgmentData)
        .expect(201);

      expect(response.body).toHaveProperty('message', 'Judgment created successfully');
      expect(response.body).toHaveProperty('judgment');
      expect(response.body.judgment.title).toBe(judgmentData.title);
      expect(response.body.judgment.caseNumber).toBe(judgmentData.caseNumber);

      // Verify it was saved
      const saved = await LegalJudgment.findOne({ caseNumber: judgmentData.caseNumber });
      expect(saved).toBeTruthy();
    });

    it('should not create judgment as regular user', async () => {
      const judgmentData = {
        title: 'New Case',
        caseNumber: '2023-CV-003',
        court: 'District Court',
        dateOfJudgment: '2023-03-15',
        summary: 'New case summary',
        fullText: 'Full text...',
        keywords: ['new'],
        category: 'Civil Law'
      };

      const response = await request(app)
        .post('/api/judgments')
        .set('Authorization', `Bearer ${userToken}`)
        .send(judgmentData)
        .expect(403);

      expect(response.body).toHaveProperty('error', 'Access denied');
    });

    it('should validate required fields', async () => {
      const invalidData = {
        title: 'Incomplete Case'
        // Missing required fields
      };

      const response = await request(app)
        .post('/api/judgments')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });

    it('should prevent duplicate case numbers', async () => {
      const existingJudgment = {
        title: 'Existing Case',
        caseNumber: '2023-CV-003',
        court: 'High Court',
        dateOfJudgment: new Date('2023-01-15'),
        summary: 'Existing case',
        fullText: 'Full text...',
        keywords: ['existing'],
        category: 'Civil Law'
      };

      await LegalJudgment.create(existingJudgment);

      const newJudgment = {
        title: 'New Case',
        caseNumber: '2023-CV-003', // Same case number
        court: 'District Court',
        dateOfJudgment: '2023-03-15',
        summary: 'New case summary',
        fullText: 'Full text...',
        keywords: ['new'],
        category: 'Criminal Law'
      };

      const response = await request(app)
        .post('/api/judgments')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(newJudgment)
        .expect(409);

      expect(response.body).toHaveProperty('error', 'Case number already exists');
    });
  });

  describe('PUT /api/judgments/:id (Admin only)', () => {
    it('should update judgment as admin', async () => {
      const judgment = await LegalJudgment.create({
        title: 'Original Case',
        caseNumber: '2023-CV-003',
        court: 'High Court',
        dateOfJudgment: new Date('2023-01-15'),
        summary: 'Original summary',
        fullText: 'Original text...',
        keywords: ['original'],
        category: 'Civil Law'
      });

      const updateData = {
        title: 'Updated Case',
        summary: 'Updated summary',
        keywords: ['updated', 'case']
      };

      const response = await request(app)
        .put(`/api/judgments/${judgment._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Judgment updated successfully');
      expect(response.body).toHaveProperty('judgment');
      expect(response.body.judgment.title).toBe(updateData.title);
      expect(response.body.judgment.summary).toBe(updateData.summary);
      expect(response.body.judgment.keywords).toEqual(updateData.keywords);

      // Verify update in database
      const updated = await LegalJudgment.findById(judgment._id);
      expect(updated.title).toBe(updateData.title);
      expect(updated.summary).toBe(updateData.summary);
    });

    it('should not update judgment as regular user', async () => {
      const judgment = await LegalJudgment.create({
        title: 'Test Case',
        caseNumber: '2023-CV-003',
        court: 'High Court',
        dateOfJudgment: new Date('2023-01-15'),
        summary: 'Test summary',
        fullText: 'Test text...',
        keywords: ['test'],
        category: 'Civil Law'
      });

      const response = await request(app)
        .put(`/api/judgments/${judgment._id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ title: 'Updated Title' })
        .expect(403);

      expect(response.body).toHaveProperty('error', 'Access denied');
    });

    it('should return 404 for non-existent judgment', async () => {
      const nonExistentId = new mongoose.Types.ObjectId();

      const response = await request(app)
        .put(`/api/judgments/${nonExistentId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ title: 'Updated Title' })
        .expect(404);

      expect(response.body).toHaveProperty('error', 'Judgment not found');
    });

    it('should validate update data', async () => {
      const judgment = await LegalJudgment.create({
        title: 'Test Case',
        caseNumber: '2023-CV-003',
        court: 'High Court',
        dateOfJudgment: new Date('2023-01-15'),
        summary: 'Test summary',
        fullText: 'Test text...',
        keywords: ['test'],
        category: 'Civil Law'
      });

      const response = await request(app)
        .put(`/api/judgments/${judgment._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          dateOfJudgment: 'invalid-date' // Invalid date format
        })
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('DELETE /api/judgments/:id (Admin only)', () => {
    it('should delete judgment as admin', async () => {
      const judgment = await LegalJudgment.create({
        title: 'Case to Delete',
        caseNumber: '2023-CV-003',
        court: 'High Court',
        dateOfJudgment: new Date('2023-01-15'),
        summary: 'Summary to delete',
        fullText: 'Text to delete...',
        keywords: ['delete'],
        category: 'Civil Law'
      });

      const response = await request(app)
        .delete(`/api/judgments/${judgment._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Judgment deleted successfully');

      // Verify deletion
      const deleted = await LegalJudgment.findById(judgment._id);
      expect(deleted).toBeNull();
    });

    it('should not delete judgment as regular user', async () => {
      const judgment = await LegalJudgment.create({
        title: 'Test Case',
        caseNumber: '2023-CV-003',
        court: 'High Court',
        dateOfJudgment: new Date('2023-01-15'),
        summary: 'Test summary',
        fullText: 'Test text...',
        keywords: ['test'],
        category: 'Civil Law'
      });

      const response = await request(app)
        .delete(`/api/judgments/${judgment._id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('error', 'Access denied');

      // Verify judgment still exists
      const stillExists = await LegalJudgment.findById(judgment._id);
      expect(stillExists).toBeTruthy();
    });

    it('should return 404 for non-existent judgment', async () => {
      const nonExistentId = new mongoose.Types.ObjectId();

      const response = await request(app)
        .delete(`/api/judgments/${nonExistentId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('error', 'Judgment not found');
    });
  });

  describe('Error Handling', () => {
    it('should handle database connection errors gracefully', async () => {
      // Mock database error
      jest.spyOn(LegalJudgment, 'find').mockRejectedValue(new Error('Database connection failed'));

      const response = await request(app)
        .get('/api/judgments')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(500);

      expect(response.body).toHaveProperty('error', 'Database connection failed');

      // Restore original method
      LegalJudgment.find.mockRestore();
    });

    it('should handle invalid query parameters', async () => {
      const response = await request(app)
        .get('/api/judgments')
        .set('Authorization', `Bearer ${userToken}`)
        .query({
          page: 'invalid',
          limit: 'invalid'
        })
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });
  });
});