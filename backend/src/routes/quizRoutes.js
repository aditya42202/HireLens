const express = require('express');
const router = express.Router();
const {
  getQuizQuestions,
  submitQuizAttempt,
  getCodingProblems,
  getCodingProblemById,
  submitCodingSolution,
  getQuizHistory,
  getQuizStats,
  createQuizQuestion,
  createCodingProblem,
  // Quiz Management
  createQuiz,
  getAllQuizzes,
  getQuizById,
  updateQuiz,
  deleteQuiz,
  toggleQuizPublish,
  attemptQuiz,
  getQuizAttempts,
  // Resume Status
  getMyResumeStatus,
  getAllResumeStatuses,
  updateResumeStatus,
  // Dashboard
  getQuizDashboardStats,
} = require('../controllers/quizController/quizController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const { validateQuizCreate } = require('../validators');

// ==================== QUIZ MANAGEMENT ROUTES ====================

// Admin: Create quiz
router.post('/manage', authMiddleware, roleMiddleware('admin', 'interviewer'), validateQuizCreate, createQuiz);

// Admin: Get all quizzes (with filters) - Allow all authenticated users
router.get('/manage', authMiddleware, getAllQuizzes);

// Get quiz by ID
router.get('/manage/:id', authMiddleware, getQuizById);

// Admin: Update quiz
router.put('/manage/:id', authMiddleware, roleMiddleware('admin', 'interviewer'), updateQuiz);

// Admin: Delete quiz
router.delete('/manage/:id', authMiddleware, roleMiddleware('admin'), deleteQuiz);

// Admin: Publish/Unpublish quiz
router.patch('/manage/:id/publish', authMiddleware, roleMiddleware('admin', 'interviewer'), toggleQuizPublish);

// Candidate: Attempt a specific quiz
router.post('/manage/:quizId/attempt', authMiddleware, attemptQuiz);

// Admin: Get quiz attempts
router.get('/manage/:quizId/attempts', authMiddleware, roleMiddleware('admin', 'interviewer'), getQuizAttempts);

// ==================== EXISTING QUIZ ROUTES ====================

// Quiz routes
router.get('/questions', authMiddleware, getQuizQuestions);
router.post('/submit', authMiddleware, submitQuizAttempt);
router.get('/history', authMiddleware, getQuizHistory);
router.get('/stats', authMiddleware, getQuizStats);

// Coding routes
router.get('/problems', authMiddleware, getCodingProblems);
router.get('/problems/all', authMiddleware, roleMiddleware('admin', 'interviewer'), async (req, res) => {
  try {
    const { CodingProblem } = require('../models/Quiz/Quiz');
    const problems = await CodingProblem.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: { problems } });
  } catch (error) {
    console.error('Get all coding problems error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch problems' });
  }
});
router.get('/problems/:id', authMiddleware, getCodingProblemById);
router.post('/problems/:id/submit', authMiddleware, submitCodingSolution);

// ==================== RESUME STATUS ROUTES ====================

// Candidate: Get my resume status
router.get('/resume-status', authMiddleware, getMyResumeStatus);

// Admin: Get all resume statuses
router.get('/resume-status/all', authMiddleware, roleMiddleware('admin', 'interviewer'), getAllResumeStatuses);

// Admin: Update resume status
router.put('/resume-status/:id', authMiddleware, roleMiddleware('admin', 'interviewer'), updateResumeStatus);

// ==================== DASHBOARD STATS ====================

// Admin: Quiz dashboard stats
router.get('/dashboard-stats', authMiddleware, roleMiddleware('admin', 'interviewer'), getQuizDashboardStats);

// ==================== ADMIN QUESTION/PROBLEM MANAGEMENT ====================

// Admin routes - Quiz Questions
router.post('/questions', authMiddleware, roleMiddleware('admin', 'interviewer'), createQuizQuestion);
router.get('/questions/all', authMiddleware, roleMiddleware('admin', 'interviewer'), async (req, res) => {
  try {
    const { QuizQuestion } = require('../models/Quiz/Quiz');
    const questions = await QuizQuestion.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: { questions } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch questions' });
  }
});
router.delete('/questions/:id', authMiddleware, roleMiddleware('admin'), async (req, res) => {
  try {
    const { QuizQuestion } = require('../models/Quiz/Quiz');
    await QuizQuestion.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Question deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete question' });
  }
});

// Admin routes - Coding Problems
router.post('/problems', authMiddleware, roleMiddleware('admin', 'interviewer'), createCodingProblem);
router.put('/problems/:id', authMiddleware, roleMiddleware('admin', 'interviewer'), async (req, res) => {
  try {
    const { CodingProblem } = require('../models/Quiz/Quiz');
    const problem = await CodingProblem.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.status(200).json({ success: true, data: { problem } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update problem' });
  }
});
router.delete('/problems/:id', authMiddleware, roleMiddleware('admin'), async (req, res) => {
  try {
    const { CodingProblem } = require('../models/Quiz/Quiz');
    await CodingProblem.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Problem deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete problem' });
  }
});

module.exports = router;