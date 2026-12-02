const express = require('express');
const router = express.Router();
const { submitCode, getSubmissions, executeCode, getSubmissionDetails } = require('../controllers/submissionController');
const { authMiddleware } = require('../middleware/auth');
const { validateSubmission } = require('../validators');

router.post('/', authMiddleware, validateSubmission, submitCode);
router.get('/', authMiddleware, getSubmissions);
router.post('/:submissionId/execute', authMiddleware, executeCode);
router.get('/:id', authMiddleware, getSubmissionDetails);

module.exports = router;
