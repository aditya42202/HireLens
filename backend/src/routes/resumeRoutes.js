const express = require('express');
const router = express.Router();
const {
  uploadResume,
  getMyResumes,
  getResumeById,
  deleteResume,
  getResumeStats,
} = require('../controllers/resumeController/resumeController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

router.post('/', authMiddleware, roleMiddleware('candidate', 'admin'), uploadResume);
router.get('/', authMiddleware, roleMiddleware('candidate', 'admin'), getMyResumes);
router.get('/stats', authMiddleware, roleMiddleware('candidate', 'admin'), getResumeStats);
router.get('/:id', authMiddleware, roleMiddleware('candidate', 'admin'), getResumeById);
router.delete('/:id', authMiddleware, roleMiddleware('candidate', 'admin'), deleteResume);

module.exports = router;