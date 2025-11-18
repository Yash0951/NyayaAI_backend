const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middlewares/authMiddleware');
const { roleMiddleware } = require('../middlewares/roleMiddleware');
const { list, getById, create, update, remove } = require('../controllers/judgmentsController');

router.get('/', list);
router.get('/:id', getById);
router.post('/', authMiddleware, roleMiddleware(['ADMIN']), create);
router.put('/:id', authMiddleware, roleMiddleware(['ADMIN']), update);
router.delete('/:id', authMiddleware, roleMiddleware(['ADMIN']), remove);

module.exports = router;