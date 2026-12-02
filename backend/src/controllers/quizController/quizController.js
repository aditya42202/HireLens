const mongoose = require('mongoose');
const { QuizQuestion, CodingProblem, QuizAttempt, QuizManagement, ResumeStatus } = require('../../models/Quiz/Quiz');
const { formatResponse } = require('../../utils/helpers');

const sanitizeQuestionForCandidate = (question) => {
  if (!question) return question;

  const questionData = typeof question.toObject === 'function'
    ? question.toObject()
    : question;

  return {
    _id: questionData._id,
    question: questionData.question,
    options: (questionData.options || []).map((option) => ({
      text: option?.text,
    })),
    category: questionData.category,
    difficulty: questionData.difficulty,
    explanation: questionData.explanation,
    points: questionData.points,
  };
};

const isRenderableQuestion = (question) => (
  question && typeof question.question === 'string' && question.question.trim() &&
  Array.isArray(question.options) && question.options.length > 0
);

const calculateQuizAttemptResult = (questions = [], questionMap = new Map()) => {
  let score = 0;
  let totalPoints = 0;
  let correctAnswers = 0;

  const processedQuestions = questions
    .map((q) => {
      const question = questionMap.get(String(q.questionId)) || questionMap.get(q.questionId);
      if (!question) return null;

      totalPoints += Number(question.points || 0);
      const selectedOption = question.options?.[q.selectedAnswer];
      const isCorrect = !!selectedOption?.isCorrect;

      if (isCorrect) {
        score += Number(question.points || 0);
        correctAnswers += 1;
      }

      return {
        question: q.questionId,
        selectedAnswer: q.selectedAnswer,
        isCorrect,
        timeTaken: q.timeTaken || 0,
      };
    })
    .filter(Boolean);

  return {
    score,
    totalPoints,
    correctAnswers,
    processedQuestions,
  };
};

// Get quiz questions
exports.getQuizQuestions = async (req, res) => {
  try {
    const { category, difficulty, limit = 10 } = req.query;
    
    const filter = {};
    if (category) filter.category = category;
    if (difficulty) filter.difficulty = difficulty;

    const questions = await QuizQuestion.find(filter)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    // Remove correct answers from response
    const sanitizedQuestions = questions
      .map(sanitizeQuestionForCandidate)
      .filter(isRenderableQuestion);

    res.status(200).json(
      formatResponse(true, 'Questions retrieved successfully', { questions: sanitizedQuestions })
    );
  } catch (error) {
    console.error('Get questions error:', error);
    res.status(500).json(formatResponse(false, 'Failed to fetch questions'));
  }
};

// Submit quiz attempt
exports.submitQuizAttempt = async (req, res) => {
  try {
    const { quizType, questions, timeSpent } = req.body;

    const questionIds = questions
      .map((q) => q.questionId)
      .filter(Boolean);

    const foundQuestions = await QuizQuestion.find({ _id: { $in: questionIds } });
    const questionMap = new Map(foundQuestions.map((question) => [String(question._id), question]));
    const { score, totalPoints, correctAnswers, processedQuestions } = calculateQuizAttemptResult(questions, questionMap);

    const attempt = await QuizAttempt.create({
      user: req.userId,
      quizType,
      questions: processedQuestions,
      score,
      totalPoints,
      correctAnswers,
      totalQuestions: questions.length,
      timeSpent,
    });

    res.status(201).json(
      formatResponse(true, 'Quiz submitted successfully', { attempt })
    );
  } catch (error) {
    console.error('Submit quiz error:', error);
    res.status(500).json(formatResponse(false, 'Failed to submit quiz'));
  }
};

module.exports.calculateQuizAttemptResult = calculateQuizAttemptResult;
module.exports.sanitizeQuestionForCandidate = sanitizeQuestionForCandidate;

// Get coding problems
exports.getCodingProblems = async (req, res) => {
  try {
    const { category, difficulty } = req.query;
    
    const filter = {};
    if (category) filter.category = category;
    if (difficulty) filter.difficulty = difficulty;

    const problems = await CodingProblem.find(filter)
      .select('-solution -testCases')
      .sort({ createdAt: -1 });

    res.status(200).json(
      formatResponse(true, 'Problems retrieved successfully', { problems })
    );
  } catch (error) {
    console.error('Get problems error:', error);
    res.status(500).json(formatResponse(false, 'Failed to fetch problems'));
  }
};

// Get coding problem by ID
exports.getCodingProblemById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json(formatResponse(false, 'Invalid problem ID'));
    }

    const problem = await CodingProblem.findById(id)
      .select('-solution');

    if (!problem) {
      return res.status(404).json(formatResponse(false, 'Problem not found'));
    }

    res.status(200).json(
      formatResponse(true, 'Problem retrieved successfully', { problem })
    );
  } catch (error) {
    console.error('Get problem error:', error);
    res.status(500).json(formatResponse(false, 'Failed to fetch problem'));
  }
};

// Submit coding solution
exports.submitCodingSolution = async (req, res) => {
  try {
    const problemId = req.params.id || req.body.problemId;
    const { code, language } = req.body;

    if (!problemId || typeof code !== 'string' || !code.trim()) {
      return res.status(400).json(
        formatResponse(false, 'Problem ID and code are required')
      );
    }

    const problem = await CodingProblem.findById(problemId);
    if (!problem) {
      return res.status(404).json(formatResponse(false, 'Problem not found'));
    }

    // Simulate code execution - in production, use a code execution service
    const results = problem.testCases.map(testCase => ({
      input: testCase.input,
      expectedOutput: testCase.expectedOutput,
      actualOutput: testCase.expectedOutput, // Simulated
      passed: true, // Simulated
      isHidden: testCase.isHidden,
    }));

    const passedTests = results.filter(r => r.passed && !r.isHidden).length;
    const totalVisibleTests = results.filter(r => !r.isHidden).length;
    const score = totalVisibleTests > 0
      ? Math.round((passedTests / totalVisibleTests) * 100)
      : 0;

    res.status(200).json(
      formatResponse(true, 'Solution executed successfully', {
        results,
        passed: passedTests,
        total: totalVisibleTests,
        score,
        language: language || 'javascript',
      })
    );
  } catch (error) {
    console.error('Submit solution error:', error);
    res.status(500).json(formatResponse(false, 'Failed to execute solution'));
  }
};

// Get quiz history
exports.getQuizHistory = async (req, res) => {
  try {
    const { quizType } = req.query;
    
    const filter = { user: req.userId };
    if (quizType) filter.quizType = quizType;

    const attempts = await QuizAttempt.find(filter)
      .populate('quiz', 'title category difficulty')
      .populate('questions.question', 'question category difficulty options explanation points')
      .sort({ createdAt: -1 })
      .limit(20);

    res.status(200).json(
      formatResponse(true, 'Quiz history retrieved successfully', { attempts })
    );
  } catch (error) {
    console.error('Get quiz history error:', error);
    res.status(500).json(formatResponse(false, 'Failed to fetch history'));
  }
};

// Get quiz stats
exports.getQuizStats = async (req, res) => {
  try {
    const attempts = await QuizAttempt.find({ user: req.userId });
    
    const quizAttempts = attempts.filter(a => a.quizType === 'quiz');
    const codingAttempts = attempts.filter(a => a.quizType === 'coding');

    const stats = {
      totalAttempts: attempts.length,
      quizAttempts: quizAttempts.length,
      codingAttempts: codingAttempts.length,
      averageScore: attempts.length > 0
        ? Math.round(attempts.reduce((sum, a) => sum + (a.score / a.totalPoints) * 100, 0) / attempts.length)
        : 0,
      totalTimeSpent: attempts.reduce((sum, a) => sum + (a.timeSpent || 0), 0),
      correctAnswers: attempts.reduce((sum, a) => sum + a.correctAnswers, 0),
      totalQuestions: attempts.reduce((sum, a) => sum + a.totalQuestions, 0),
    };

    res.status(200).json(
      formatResponse(true, 'Quiz stats retrieved successfully', { stats })
    );
  } catch (error) {
    console.error('Get quiz stats error:', error);
    res.status(500).json(formatResponse(false, 'Failed to fetch stats'));
  }
};

// Admin: Create quiz question
exports.createQuizQuestion = async (req, res) => {
  try {
    const { question, options, category, difficulty, explanation, points } = req.body;

    const newQuestion = await QuizQuestion.create({
      question,
      options,
      category,
      difficulty,
      explanation,
      points,
    });

    res.status(201).json(
      formatResponse(true, 'Question created successfully', { question: newQuestion })
    );
  } catch (error) {
    console.error('Create question error:', error);
    res.status(500).json(formatResponse(false, 'Failed to create question'));
  }
};

// Admin: Create coding problem
exports.createCodingProblem = async (req, res) => {
  try {
    const problemData = req.body;

    if (!problemData.title?.trim() || !problemData.description?.trim()) {
      return res.status(400).json(
        formatResponse(false, 'Problem title and description are required')
      );
    }

    const problem = await CodingProblem.create(problemData);

    res.status(201).json(
      formatResponse(true, 'Problem created successfully', { problem })
    );
  } catch (error) {
    console.error('Create problem error:', error);
    const isValidationError = error.name === 'ValidationError';
    const message = isValidationError
      ? Object.values(error.errors).map((item) => item.message).join(', ')
      : 'Failed to create problem';

    res.status(isValidationError ? 400 : 500).json(formatResponse(false, message));
  }
};

// ==================== QUIZ MANAGEMENT (Admin) ====================

// Create a new quiz (Admin)
exports.createQuiz = async (req, res) => {
  try {
    const { title, description, category, difficulty, timer, totalMarks, questions, isPublished, allowMultipleAttempts, scheduledFor, expiresAt, instructions, passingMarks } = req.body;

    // If questions are provided inline, create them first
    let questionIds = [];
    if (questions && questions.length > 0) {
      for (const q of questions) {
        const newQuestion = await QuizQuestion.create({
          question: q.question,
          options: q.options,
          category: q.category || category,
          difficulty: q.difficulty || difficulty,
          explanation: q.explanation || '',
          points: q.points || 10,
        });
        questionIds.push(newQuestion._id);
      }
    }

    // Calculate total marks from questions if not provided
    const calculatedTotalMarks = totalMarks || (questions?.reduce((sum, q) => sum + (q.points || 10), 0) || 100);

    const quiz = await QuizManagement.create({
      title,
      description,
      instructions: instructions || '',
      category,
      difficulty,
      createdBy: req.userId,
      questions: questionIds,
      timer: timer || 30,
      totalMarks: calculatedTotalMarks,
      passingMarks: passingMarks || Math.round(calculatedTotalMarks * 0.35),
      isPublished: isPublished || false,
      allowMultipleAttempts: allowMultipleAttempts || false,
      scheduledFor,
      expiresAt,
    });

    // Populate the quiz with question details
    const populatedQuiz = await QuizManagement.findById(quiz._id)
      .populate('createdBy', 'firstName lastName email')
      .populate('questions');

    res.status(201).json(
      formatResponse(true, 'Quiz created successfully', { quiz: populatedQuiz })
    );
  } catch (error) {
    console.error('Create quiz error:', error);
    res.status(500).json(formatResponse(false, 'Failed to create quiz: ' + error.message));
  }
};

// Get all quizzes (Admin: all, Candidate: published only)
exports.getAllQuizzes = async (req, res) => {
  try {
    const { category, difficulty, published } = req.query;
    const filter = {};

    // Candidates only see published quizzes
    if (req.userRole === 'candidate' || !req.userRole) {
      filter.isPublished = true;
    }

    if (category) filter.category = category;
    if (difficulty) filter.difficulty = difficulty;
    if (published !== undefined) filter.isPublished = published === 'true';

    const quizzes = await QuizManagement.find(filter)
      .populate('createdBy', 'firstName lastName email')
      .populate('questions', 'question category difficulty explanation points options')
      .sort({ createdAt: -1 });

    if (req.userRole === 'candidate' || !req.userRole) {
      quizzes.forEach((quiz) => {
        quiz.questions = (quiz.questions || [])
          .map(sanitizeQuestionForCandidate)
          .filter(isRenderableQuestion);
      });
    }

    res.status(200).json(
      formatResponse(true, 'Quizzes retrieved successfully', { quizzes })
    );
  } catch (error) {
    console.error('Get quizzes error:', error);
    res.status(500).json(formatResponse(false, 'Failed to fetch quizzes'));
  }
};

// Get quiz by ID
exports.getQuizById = async (req, res) => {
  try {
    const { id } = req.params;

    const quiz = await QuizManagement.findById(id)
      .populate('createdBy', 'firstName lastName email')
      .populate('questions', 'question category difficulty explanation points options');

    if (!quiz) {
      return res.status(404).json(formatResponse(false, 'Quiz not found'));
    }

    if (req.userRole === 'candidate' && !quiz.isPublished) {
      return res.status(404).json(formatResponse(false, 'Quiz not found'));
    }

    // For candidates, remove correct answers from questions
    if (req.userRole === 'candidate') {
      quiz.questions = (quiz.questions || [])
        .map(sanitizeQuestionForCandidate)
        .filter(isRenderableQuestion);
    }

    res.status(200).json(
      formatResponse(true, 'Quiz retrieved successfully', { quiz })
    );
  } catch (error) {
    console.error('Get quiz error:', error);
    res.status(500).json(formatResponse(false, 'Failed to fetch quiz'));
  }
};

// Update quiz (Admin)
exports.updateQuiz = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const quiz = await QuizManagement.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    ).populate('questions');

    if (!quiz) {
      return res.status(404).json(formatResponse(false, 'Quiz not found'));
    }

    res.status(200).json(
      formatResponse(true, 'Quiz updated successfully', { quiz })
    );
  } catch (error) {
    console.error('Update quiz error:', error);
    res.status(500).json(formatResponse(false, 'Failed to update quiz'));
  }
};

// Delete quiz (Admin)
exports.deleteQuiz = async (req, res) => {
  try {
    const { id } = req.params;

    const quiz = await QuizManagement.findByIdAndDelete(id);

    if (!quiz) {
      return res.status(404).json(formatResponse(false, 'Quiz not found'));
    }

    res.status(200).json(
      formatResponse(true, 'Quiz deleted successfully', { quiz })
    );
  } catch (error) {
    console.error('Delete quiz error:', error);
    res.status(500).json(formatResponse(false, 'Failed to delete quiz'));
  }
};

// Publish/Unpublish quiz (Admin)
exports.toggleQuizPublish = async (req, res) => {
  try {
    const { id } = req.params;
    const { isPublished } = req.body;

    if (typeof isPublished !== 'boolean') {
      return res.status(400).json(
        formatResponse(false, 'Publish status is required and must be a boolean value')
      );
    }

    const quiz = await QuizManagement.findById(id).populate('questions');

    if (!quiz) {
      return res.status(404).json(formatResponse(false, 'Quiz not found'));
    }

    if (isPublished) {
      const missingFields = [];
      if (!quiz.title || !quiz.title.trim()) missingFields.push('title');
      if (!quiz.category || !quiz.category.trim()) missingFields.push('category');
      if (!Array.isArray(quiz.questions) || quiz.questions.length === 0) missingFields.push('at least one question');

      if (missingFields.length > 0) {
        return res.status(400).json(
          formatResponse(false, `Quiz cannot be published until required fields are complete: ${missingFields.join(', ')}`)
        );
      }
    }

    const updatedQuiz = await QuizManagement.findByIdAndUpdate(
      id,
      { $set: { isPublished } },
      { new: true }
    ).populate('questions');

    res.status(200).json(
      formatResponse(true, `Quiz ${isPublished ? 'published' : 'unpublished'} successfully`, { quiz: updatedQuiz })
    );
  } catch (error) {
    console.error('Toggle publish error:', error);
    res.status(500).json(formatResponse(false, error.message || 'Failed to update quiz status'));
  }
};

// Attempt a specific quiz
exports.attemptQuiz = async (req, res) => {
  try {
    const { quizId } = req.params;
    const { answers, timeSpent } = req.body;

    const quiz = await QuizManagement.findById(quizId)
      .populate('questions');

    if (!quiz) {
      return res.status(404).json(formatResponse(false, 'Quiz not found'));
    }

    // Check if user has already attempted (if multiple attempts not allowed)
    if (!quiz.allowMultipleAttempts) {
      const existingAttempt = await QuizAttempt.findOne({
        user: req.userId,
        quiz: quizId,
      });

      if (existingAttempt) {
        return res.status(400).json(formatResponse(false, 'You have already attempted this quiz'));
      }
    }

    // Calculate score
    let score = 0;
    let totalPoints = 0;
    let correctAnswers = 0;

    const processedAnswers = quiz.questions.map((question, index) => {
      const answer = answers.find(a => a.questionId === question._id.toString());
      totalPoints += question.points;
      
      const selectedOption = question.options[answer?.selectedAnswer];
      const isCorrect = selectedOption?.isCorrect || false;
      
      if (isCorrect) {
        score += question.points;
        correctAnswers++;
      }

      return {
        question: question._id,
        selectedAnswer: answer?.selectedAnswer,
        isCorrect,
        timeTaken: answer?.timeTaken || 0,
      };
    });

    const attempt = await QuizAttempt.create({
      user: req.userId,
      quizType: 'quiz',
      quiz: quizId,
      questions: processedAnswers,
      score,
      totalPoints,
      correctAnswers,
      totalQuestions: quiz.questions.length,
      timeSpent,
    });

    res.status(201).json(
      formatResponse(true, 'Quiz submitted successfully', { attempt })
    );
  } catch (error) {
    console.error('Attempt quiz error:', error);
    res.status(500).json(formatResponse(false, 'Failed to submit quiz'));
  }
};

// Get quiz attempts for admin
exports.getQuizAttempts = async (req, res) => {
  try {
    const { quizId } = req.params;

    const attempts = await QuizAttempt.find({ quiz: quizId })
      .populate('user', 'firstName lastName email')
      .sort({ createdAt: -1 });

    res.status(200).json(
      formatResponse(true, 'Quiz attempts retrieved successfully', { attempts })
    );
  } catch (error) {
    console.error('Get quiz attempts error:', error);
    res.status(500).json(formatResponse(false, 'Failed to fetch attempts'));
  }
};

// ==================== RESUME STATUS MANAGEMENT ====================

// Get resume status for current user
exports.getMyResumeStatus = async (req, res) => {
  try {
    const statuses = await ResumeStatus.find({ user: req.userId })
      .populate('resume')
      .sort({ createdAt: -1 });

    res.status(200).json(
      formatResponse(true, 'Resume status retrieved successfully', { statuses })
    );
  } catch (error) {
    console.error('Get resume status error:', error);
    res.status(500).json(formatResponse(false, 'Failed to fetch resume status'));
  }
};

// Admin: Get all resume statuses
exports.getAllResumeStatuses = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;

    const statuses = await ResumeStatus.find(filter)
      .populate('user', 'firstName lastName email')
      .populate('resume')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await ResumeStatus.countDocuments(filter);

    // Calculate stats
    const stats = {
      total: await ResumeStatus.countDocuments(),
      pending: await ResumeStatus.countDocuments({ status: 'pending' }),
      accepted: await ResumeStatus.countDocuments({ status: 'accepted' }),
      rejected: await ResumeStatus.countDocuments({ status: 'rejected' }),
    };

    res.status(200).json(
      formatResponse(true, 'Resume statuses retrieved successfully', { statuses, stats, total })
    );
  } catch (error) {
    console.error('Get all resume statuses error:', error);
    res.status(500).json(formatResponse(false, 'Failed to fetch statuses'));
  }
};

// Admin: Update resume status
exports.updateResumeStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, remarks } = req.body;

    const resumeStatus = await ResumeStatus.findByIdAndUpdate(
      id,
      {
        status,
        remarks,
        reviewedBy: req.userId,
        reviewedAt: new Date(),
      },
      { new: true }
    ).populate('user', 'firstName lastName email');

    if (!resumeStatus) {
      return res.status(404).json(formatResponse(false, 'Resume status not found'));
    }

    res.status(200).json(
      formatResponse(true, 'Resume status updated successfully', { resumeStatus })
    );
  } catch (error) {
    console.error('Update resume status error:', error);
    res.status(500).json(formatResponse(false, 'Failed to update status'));
  }
};

// Create resume status when resume is uploaded
exports.createResumeStatus = async (userId, resumeId) => {
  try {
    await ResumeStatus.create({
      user: userId,
      resume: resumeId,
      status: 'pending',
    });
  } catch (error) {
    console.error('Create resume status error:', error);
  }
};

// ==================== DASHBOARD STATS ====================

// Get admin quiz dashboard stats
exports.getQuizDashboardStats = async (req, res) => {
  try {
    const totalQuizzes = await QuizManagement.countDocuments();
    const publishedQuizzes = await QuizManagement.countDocuments({ isPublished: true });
    
    const allAttempts = await QuizAttempt.find()
      .populate('user', 'firstName lastName email');
    
    const uniqueCandidates = [...new Set(allAttempts.map(a => a.user?._id?.toString()).filter(Boolean))];
    
    const stats = {
      totalQuizzes,
      publishedQuizzes,
      totalAttempts: allAttempts.length,
      attemptedCandidates: uniqueCandidates.length,
      averageScore: allAttempts.length > 0
        ? Math.round(allAttempts.reduce((sum, a) => sum + (a.score / a.totalPoints) * 100, 0) / allAttempts.length)
        : 0,
    };

    res.status(200).json(
      formatResponse(true, 'Dashboard stats retrieved successfully', { stats })
    );
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json(formatResponse(false, 'Failed to fetch stats'));
  }
};