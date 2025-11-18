const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middlewares/authMiddleware');
const { chatLimiter } = require('../middlewares/rateLimiters');
const { chat, ragSearch, judgmentSearch, caseRecommender } = require('../controllers/aiController');

router.post('/chat', authMiddleware, chatLimiter, chat);
router.post('/judgment-search', authMiddleware, judgmentSearch);
router.post('/rag-search', authMiddleware, ragSearch);
router.post('/case-recommender', authMiddleware, caseRecommender);

module.exports = router;