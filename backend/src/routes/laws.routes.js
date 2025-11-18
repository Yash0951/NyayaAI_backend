const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middlewares/authMiddleware');
const { roleMiddleware } = require('../middlewares/roleMiddleware');
const { list, getBySection, create, update, remove } = require('../controllers/lawsController');

router.get('/', list);
router.get('/:section', getBySection);
router.post('/', authMiddleware, roleMiddleware(['ADMIN']), create);
router.put('/:id', authMiddleware, roleMiddleware(['ADMIN']), update);
router.delete('/:id', authMiddleware, roleMiddleware(['ADMIN']), remove);

module.exports = router;