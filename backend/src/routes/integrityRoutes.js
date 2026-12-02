const express = require('express');
const router = express.Router();
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const {
  createInterviewSession,
  getSessionState,
  logViolation,
  getViolationHistory,
  submitInterviewScore,
} = require('../controllers/integrityController');

router.post('/session', authMiddleware, roleMiddleware('candidate', 'interviewer', 'admin'), createInterviewSession);
router.get('/session/:interviewId/:candidateId', authMiddleware, getSessionState);
router.post('/violation', authMiddleware, logViolation);
router.get('/violations/:interviewId', authMiddleware, getViolationHistory);
router.post('/score', authMiddleware, roleMiddleware('interviewer', 'admin'), submitInterviewScore);

module.exports = router;
