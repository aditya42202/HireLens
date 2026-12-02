const User = require('../models/User');
const Interview = require('../models/Interview');
const { formatResponse } = require('../utils/helpers');

exports.getAllUsers = async (req, res) => {
  try {
    const { role, userType, page = 1, limit = 10, search } = req.query;

    const filter = {};
    if (role) filter.role = role;
    if (userType) filter.userType = userType;
    if (search) {
      filter.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const users = await User.find(filter)
      .select('-password')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const total = await User.countDocuments(filter);

    res.status(200).json(
      formatResponse(true, 'Users retrieved successfully', {
        users,
        totalPages: Math.ceil(total / limit),
        currentPage: page,
      })
    );
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json(formatResponse(false, 'Failed to fetch users'));
  }
};

exports.getUserDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id).select('-password');
    if (!user) {
      return res.status(404).json(
        formatResponse(false, 'User not found')
      );
    }

    // Get user's interviews (both as interviewer and candidate)
    const interviews = await Interview.find({
      $or: [
        { interviewer: id },
        { 'candidates.userId': id },
      ],
    });

    res.status(200).json(
      formatResponse(true, 'User details retrieved successfully', {
        user,
        interviewCount: interviews.length,
      })
    );
  } catch (error) {
    console.error('Get user details error:', error);
    res.status(500).json(formatResponse(false, 'Failed to fetch user details'));
  }
};

exports.blockUser = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByIdAndUpdate(
      id,
      { isBlocked: true },
      { new: true }
    ).select('-password');

    res.status(200).json(
      formatResponse(true, 'User blocked successfully', { user })
    );
  } catch (error) {
    console.error('Block user error:', error);
    res.status(500).json(formatResponse(false, 'Failed to block user'));
  }
};

exports.unblockUser = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByIdAndUpdate(
      id,
      { isBlocked: false },
      { new: true }
    ).select('-password');

    res.status(200).json(
      formatResponse(true, 'User unblocked successfully', { user })
    );
  } catch (error) {
    console.error('Unblock user error:', error);
    res.status(500).json(formatResponse(false, 'Failed to unblock user'));
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    await User.findByIdAndDelete(id);

    res.status(200).json(
      formatResponse(true, 'User deleted successfully')
    );
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json(formatResponse(false, 'Failed to delete user'));
  }
};

exports.updateUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    const user = await User.findByIdAndUpdate(
      id,
      { role },
      { new: true }
    ).select('-password');

    res.status(200).json(
      formatResponse(true, 'User role updated successfully', { user })
    );
  } catch (error) {
    console.error('Update user role error:', error);
    res.status(500).json(formatResponse(false, 'Failed to update user role'));
  }
};
