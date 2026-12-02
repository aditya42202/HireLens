const express = require('express');
const router = express.Router();
const {
  getAllUsers,
  getUserDetails,
  blockUser,
  unblockUser,
  deleteUser,
  updateUserRole,
} = require('../controllers/adminController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

router.get('/', authMiddleware, roleMiddleware('admin'), getAllUsers);
router.get('/:id', authMiddleware, roleMiddleware('admin'), getUserDetails);
router.post('/:id/block', authMiddleware, roleMiddleware('admin'), blockUser);
router.post('/:id/unblock', authMiddleware, roleMiddleware('admin'), unblockUser);
router.delete('/:id', authMiddleware, roleMiddleware('admin'), deleteUser);
router.put('/:id/role', authMiddleware, roleMiddleware('admin'), updateUserRole);

module.exports = router;
