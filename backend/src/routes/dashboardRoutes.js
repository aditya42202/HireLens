const express = require('express');
const router = express.Router();
const {
  getCandidateDashboard,
  getInterviewerDashboard,
  getAdminDashboard,
} = require('../controllers/dashboardController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

router.get('/candidate', authMiddleware, roleMiddleware('candidate'), getCandidateDashboard);
router.get('/interviewer', authMiddleware, roleMiddleware('interviewer'), getInterviewerDashboard);
router.get('/recruiter', authMiddleware, roleMiddleware('interviewer'), getInterviewerDashboard);
router.get('/admin', authMiddleware, roleMiddleware('admin'), getAdminDashboard);

module.exports = router;
