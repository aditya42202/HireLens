const Question = require('../models/Question');
const { formatResponse } = require('../utils/helpers');

exports.createQuestion = async (req, res) => {
  try {
    const {
      title,
      description,
      difficulty,
      category,
      tags,
      programmingLanguage,
      boilerplateCode,
      testCases,
      constraints,
      examples,
      timeLimit,
      memoryLimit,
      isPublic,
    } = req.body;

    const question = await Question.create({
      title,
      description,
      difficulty,
      category,
      tags,
      programmingLanguage,
      boilerplateCode,
      testCases,
      constraints,
      examples,
      timeLimit,
      memoryLimit,
      isPublic,
      createdBy: req.userId,
    });

    res.status(201).json(
      formatResponse(true, 'Question created successfully', { question })
    );
  } catch (error) {
    console.error('Create question error:', error);
    res.status(500).json(formatResponse(false, 'Failed to create question'));
  }
};

exports.getQuestion = async (req, res) => {
  try {
    const { id } = req.params;

    const question = await Question.findById(id).populate('createdBy', 'firstName lastName email');

    if (!question) {
      return res.status(404).json(
        formatResponse(false, 'Question not found')
      );
    }

    res.status(200).json(
      formatResponse(true, 'Question retrieved successfully', { question })
    );
  } catch (error) {
    console.error('Get question error:', error);
    res.status(500).json(formatResponse(false, 'Failed to fetch question'));
  }
};

exports.getQuestions = async (req, res) => {
  try {
    const { difficulty, category, language, page = 1, limit = 10 } = req.query;

    const filter = { isPublic: true };
    if (difficulty) filter.difficulty = difficulty;
    if (category) filter.category = category;
    if (language) filter.programmingLanguage = language;

    const questions = await Question.find(filter)
      .populate('createdBy', 'firstName lastName')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const total = await Question.countDocuments(filter);

    res.status(200).json(
      formatResponse(true, 'Questions retrieved successfully', {
        questions,
        totalPages: Math.ceil(total / limit),
        currentPage: page,
      })
    );
  } catch (error) {
    console.error('Get questions error:', error);
    res.status(500).json(formatResponse(false, 'Failed to fetch questions'));
  }
};

exports.updateQuestion = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const question = await Question.findById(id);
    if (!question) {
      return res.status(404).json(
        formatResponse(false, 'Question not found')
      );
    }

    if (question.createdBy.toString() !== req.userId) {
      return res.status(403).json(
        formatResponse(false, 'Unauthorized to update this question')
      );
    }

    Object.assign(question, updates);
    question.updatedAt = new Date();
    await question.save();

    res.status(200).json(
      formatResponse(true, 'Question updated successfully', { question })
    );
  } catch (error) {
    console.error('Update question error:', error);
    res.status(500).json(formatResponse(false, 'Failed to update question'));
  }
};

exports.deleteQuestion = async (req, res) => {
  try {
    const { id } = req.params;

    const question = await Question.findById(id);
    if (!question) {
      return res.status(404).json(
        formatResponse(false, 'Question not found')
      );
    }

    if (question.createdBy.toString() !== req.userId) {
      return res.status(403).json(
        formatResponse(false, 'Unauthorized to delete this question')
      );
    }

    await Question.findByIdAndDelete(id);

    res.status(200).json(
      formatResponse(true, 'Question deleted successfully')
    );
  } catch (error) {
    console.error('Delete question error:', error);
    res.status(500).json(formatResponse(false, 'Failed to delete question'));
  }
};
