const express = require('express');
const router = express.Router();
const { sendMessage, getMessages, markAsRead, deleteMessage } = require('../controllers/chatController');
const { authMiddleware } = require('../middleware/auth');

router.post('/', authMiddleware, sendMessage);
router.get('/:interviewId', authMiddleware, getMessages);
router.put('/:interviewId/read', authMiddleware, markAsRead);
router.delete('/:messageId', authMiddleware, deleteMessage);

module.exports = router;
