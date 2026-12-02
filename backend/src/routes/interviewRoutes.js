const express = require('express');
const router = express.Router();
const {
  createInterview,
  getInterviewById,
  getInterviewsByInterviewer,
  getCandidateInterviews,
  updateInterview,
  cancelInterview,
  joinInterview,
  leaveInterview,
  submitFeedback,
  getFeedback,
  deleteInterview,
  markInterviewCompleted,
  getAllCandidates,
  sendInviteEmail,
  resendInvite,
  acceptInvitation,
  rejectInvitation,
  joinInterviewControlled,
  advanceWorkflow,
  markInterviewerReady,
  startInterviewControlled,
  heartbeat,
  submitInterviewQuestion,
  endInterview,
  evaluateInterviewCandidate,
  setFinalDecision,
} = require('../controllers/interviewController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const { validateInterviewCreate } = require('../validators');

router.post('/', authMiddleware, roleMiddleware('interviewer', 'admin'), validateInterviewCreate, createInterview);
router.post('/:id/evaluate', authMiddleware, roleMiddleware(['interviewer', 'admin']), evaluateInterviewCandidate);
router.post('/:id/final-decision', authMiddleware, roleMiddleware(['interviewer', 'admin']), setFinalDecision);
router.get('/candidates', authMiddleware, roleMiddleware('interviewer', 'admin'), getAllCandidates);
router.post('/send-invite', authMiddleware, roleMiddleware('interviewer', 'admin'), sendInviteEmail);
router.post('/:id/resend-invite', authMiddleware, roleMiddleware('interviewer', 'admin'), resendInvite);
router.get('/interviewer/my-interviews', authMiddleware, getInterviewsByInterviewer);
router.get('/candidate/my-interviews', authMiddleware, getCandidateInterviews);
router.get('/:id', authMiddleware, getInterviewById);
router.put('/:id', authMiddleware, updateInterview);
router.delete('/:id', authMiddleware, deleteInterview);
router.post('/:id/cancel', authMiddleware, cancelInterview);
router.post('/:id/accept', authMiddleware, roleMiddleware('candidate'), acceptInvitation);
router.post('/:id/reject', authMiddleware, roleMiddleware('candidate'), rejectInvitation);
router.post('/:id/workflow/:stage', authMiddleware, advanceWorkflow);
router.post('/:id/ready', authMiddleware, roleMiddleware('interviewer', 'admin'), markInterviewerReady);
router.post('/:id/start', authMiddleware, roleMiddleware('interviewer', 'admin'), startInterviewControlled);
router.post('/:id/heartbeat', authMiddleware, roleMiddleware('candidate'), heartbeat);
router.post('/:id/question/:questionId/submit', authMiddleware, roleMiddleware('candidate'), submitInterviewQuestion);
router.post('/:id/complete', authMiddleware, markInterviewCompleted);
router.post('/:id/end', authMiddleware, endInterview);
router.post('/:id/join', authMiddleware, joinInterviewControlled);
router.post('/join/:secretLink', authMiddleware, joinInterviewControlled);
router.post('/:id/leave', authMiddleware, leaveInterview);
router.post('/:interviewId/feedback', authMiddleware, roleMiddleware('interviewer', 'admin'), submitFeedback);
router.get('/:interviewId/feedback', authMiddleware, getFeedback);

module.exports = router;
