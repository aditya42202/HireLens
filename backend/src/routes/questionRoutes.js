const express = require('express');
const router = express.Router();
const {
  createQuestion,
  getQuestion,
  getQuestions,
  updateQuestion,
  deleteQuestion,
} = require('../controllers/questionController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

router.post('/', authMiddleware, roleMiddleware('interviewer', 'admin'), createQuestion);
router.get('/', authMiddleware, getQuestions);
router.get('/:id', authMiddleware, getQuestion);
router.put('/:id', authMiddleware, roleMiddleware('interviewer', 'admin'), updateQuestion);
router.delete('/:id', authMiddleware, roleMiddleware('interviewer', 'admin'), deleteQuestion);

module.exports = router;
