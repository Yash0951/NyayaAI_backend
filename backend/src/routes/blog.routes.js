const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middlewares/authMiddleware');
const { roleMiddleware } = require('../middlewares/roleMiddleware');
const { list, getBySlug, create, update, remove } = require('../controllers/blogController');

router.get('/', list);
router.get('/:slug', getBySlug);
router.post('/', authMiddleware, roleMiddleware(['ADMIN']), create);
router.put('/:slug', authMiddleware, roleMiddleware(['ADMIN']), update);
router.delete('/:slug', authMiddleware, roleMiddleware(['ADMIN']), remove);

module.exports = router;