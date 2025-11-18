const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middlewares/authMiddleware');
const { getProfile, updateProfile, getHistory, deleteHistoryItem } = require('../controllers/userController');

router.get('/profile', authMiddleware, getProfile);
router.put('/profile', authMiddleware, updateProfile);
router.get('/history', authMiddleware, getHistory);
router.delete('/history/:id', authMiddleware, deleteHistoryItem);

module.exports = router;