const Chat = require('../models/Chat');
const { formatResponse } = require('../utils/helpers');

exports.sendMessage = async (req, res) => {
  try {
    const { interviewId, message, messageType = 'text' } = req.body;
    const sender = req.userId;

    const user = await require('../models/User').findById(sender);

    const chat = await Chat.create({
      interviewId,
      sender,
      senderName: `${user.firstName} ${user.lastName}`,
      message,
      messageType,
    });

    await chat.populate('sender', 'firstName lastName profileImage');

    res.status(201).json(
      formatResponse(true, 'Message sent successfully', { chat })
    );
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json(formatResponse(false, 'Failed to send message'));
  }
};

exports.getMessages = async (req, res) => {
  try {
    const { interviewId } = req.params;

    const messages = await Chat.find({ interviewId })
      .populate('sender', 'firstName lastName profileImage')
      .sort({ timestamp: 1 });

    res.status(200).json(
      formatResponse(true, 'Messages retrieved successfully', { messages })
    );
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json(formatResponse(false, 'Failed to fetch messages'));
  }
};

exports.markAsRead = async (req, res) => {
  try {
    const { interviewId } = req.params;

    await Chat.updateMany(
      { interviewId, sender: { $ne: req.userId } },
      { isRead: true }
    );

    res.status(200).json(
      formatResponse(true, 'Messages marked as read')
    );
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json(formatResponse(false, 'Failed to mark messages'));
  }
};

exports.deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;

    const message = await Chat.findById(messageId);
    if (!message) {
      return res.status(404).json(
        formatResponse(false, 'Message not found')
      );
    }

    if (message.sender.toString() !== req.userId) {
      return res.status(403).json(
        formatResponse(false, 'Unauthorized to delete this message')
      );
    }

    await Chat.findByIdAndDelete(messageId);

    res.status(200).json(
      formatResponse(true, 'Message deleted successfully')
    );
  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json(formatResponse(false, 'Failed to delete message'));
  }
};
