const mongoose = require('mongoose');

// Quiz Management Schema - For creating complete quizzes with title, description, questions
const quizManagementSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    default: '',
  },
  instructions: {
    type: String,
    default: '',
  },
  category: {
    type: String,
    enum: ['javascript', 'python', 'java', 'react', 'nodejs', 'sql', 'data-structures', 'algorithms', 'system-design', 'general'],
    required: true,
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium',
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  questions: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'QuizQuestion',
  }],
  timer: {
    type: Number, // in minutes
    default: 30,
  },
  totalMarks: {
    type: Number,
    default: 100,
  },
  passingMarks: {
    type: Number,
    default: 35, // 35% to pass
  },
  instructions: {
    type: String,
    default: '',
  },
  isPublished: {
    type: Boolean,
    default: false,
  },
  allowMultipleAttempts: {
    type: Boolean,
    default: false,
  },
  scheduledFor: {
    type: Date,
    default: null,
  },
  expiresAt: {
    type: Date,
    default: null,
  },
}, { timestamps: true });

// Quiz Question Schema
const quizQuestionSchema = new mongoose.Schema({
  question: {
    type: String,
    required: true,
  },
  options: [{
    text: String,
    isCorrect: Boolean,
  }],
  category: {
    type: String,
    enum: ['javascript', 'python', 'java', 'react', 'nodejs', 'sql', 'data-structures', 'algorithms', 'system-design', 'general'],
    required: true,
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium',
  },
  explanation: String,
  points: {
    type: Number,
    default: 10,
  },
});

const codingProblemSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  constraints: [String],
  examples: [{
    input: String,
    output: String,
    explanation: String,
  }],
  starterCode: {
    javascript: String,
    python: String,
    java: String,
  },
  testCases: [{
    input: String,
    expectedOutput: String,
    isHidden: Boolean,
  }],
  category: {
    type: String,
    enum: ['arrays', 'strings', 'linked-lists', 'trees', 'graphs', 'dynamic-programming', 'sorting', 'searching', 'math'],
    required: true,
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium',
  },
  hints: [String],
  solution: String,
  timeLimit: {
    type: Number,
    default: 1000,
  },
  memoryLimit: {
    type: Number,
    default: 256,
  },
});

const quizAttemptSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  quiz: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'QuizManagement',
  },
  quizType: {
    type: String,
    enum: ['quiz', 'coding'],
    required: true,
  },
  questions: [{
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'QuizQuestion',
    },
    selectedAnswer: Number,
    isCorrect: Boolean,
    timeTaken: Number,
  }],
  score: {
    type: Number,
    default: 0,
  },
  totalPoints: {
    type: Number,
    default: 0,
  },
  correctAnswers: {
    type: Number,
    default: 0,
  },
  totalQuestions: {
    type: Number,
    default: 0,
  },
  timeSpent: {
    type: Number,
    default: 0,
  },
  completedAt: {
    type: Date,
    default: Date.now,
  },
}, { timestamps: true });

// Resume Status Schema - For tracking resume status (pending/accepted/rejected)
const resumeStatusSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  resume: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Resume',
    required: true,
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected'],
    default: 'pending',
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  remarks: {
    type: String,
    default: '',
  },
  reviewedAt: {
    type: Date,
  },
}, { timestamps: true });

const QuizQuestion = mongoose.model('QuizQuestion', quizQuestionSchema);
const CodingProblem = mongoose.model('CodingProblem', codingProblemSchema);
const QuizAttempt = mongoose.model('QuizAttempt', quizAttemptSchema);
const QuizManagement = mongoose.model('QuizManagement', quizManagementSchema);
const ResumeStatus = mongoose.model('ResumeStatus', resumeStatusSchema);

module.exports = {
  QuizQuestion,
  CodingProblem,
  QuizAttempt,
  QuizManagement,
  ResumeStatus,
};