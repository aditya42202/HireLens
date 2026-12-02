const Submission = require('../models/Submission');
const sandbox = require('../services/codeExecutionSandbox');
const { formatResponse } = require('../utils/helpers');

exports.submitCode = async (req, res) => {
  try {
    const { interviewId, questionId, code, language } = req.body;

    const submission = await Submission.create({
      interview: interviewId,
      candidate: req.userId,
      question: questionId,
      code,
      language,
      status: 'submitted',
    });

    res.status(201).json(
      formatResponse(true, 'Code submitted successfully', { submission })
    );
  } catch (error) {
    console.error('Submit code error:', error);
    res.status(500).json(formatResponse(false, 'Failed to submit code'));
  }
};

exports.getSubmissions = async (req, res) => {
  try {
    const { interviewId, questionId } = req.query;

    const filter = { candidate: req.userId };
    if (interviewId) filter.interview = interviewId;
    if (questionId) filter.question = questionId;

    const submissions = await Submission.find(filter)
      .populate('interview', 'title')
      .populate('question', 'title')
      .sort({ submittedAt: -1 });

    res.status(200).json(
      formatResponse(true, 'Submissions retrieved successfully', { submissions })
    );
  } catch (error) {
    console.error('Get submissions error:', error);
    res.status(500).json(formatResponse(false, 'Failed to fetch submissions'));
  }
};

exports.executeCode = async (req, res) => {
  try {
    const { submissionId } = req.params;
    const { testInput = '', language } = req.body;

    const submission = await Submission.findById(submissionId);
    if (!submission) {
      return res.status(404).json(
        formatResponse(false, 'Submission not found')
      );
    }

    const executionResult = await sandbox.execute({
      code: submission.code,
      language: language || submission.language,
      input: testInput,
    });

    submission.status = 'completed';
    submission.output = executionResult.output;
    submission.executionTime = executionResult.executionTime || 100;
    submission.executionDetails = executionResult;
    await submission.save();

    res.status(200).json(
      formatResponse(true, 'Code executed successfully', { submission, execution: executionResult })
    );
  } catch (error) {
    console.error('Execute code error:', error);
    res.status(500).json(formatResponse(false, 'Failed to execute code'));
  }
};

exports.getSubmissionDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const submission = await Submission.findById(id)
      .populate('interview', 'title')
      .populate('question', 'title description');

    if (!submission) {
      return res.status(404).json(
        formatResponse(false, 'Submission not found')
      );
    }

    res.status(200).json(
      formatResponse(true, 'Submission retrieved successfully', { submission })
    );
  } catch (error) {
    console.error('Get submission error:', error);
    res.status(500).json(formatResponse(false, 'Failed to fetch submission'));
  }
};
