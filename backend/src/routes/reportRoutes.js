const express = require('express');
const router = express.Router();
const { getReports, getMyReport, getCandidateReport } = require('../controllers/reportController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

router.get('/', authMiddleware, roleMiddleware(['interviewer', 'admin']), getReports);
router.get('/my-report', authMiddleware, roleMiddleware('candidate'), getMyReport);
router.get('/:candidateId', authMiddleware, roleMiddleware(['interviewer', 'admin', 'candidate']), getCandidateReport);

module.exports = router;
