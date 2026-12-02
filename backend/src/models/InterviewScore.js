const mongoose = require('mongoose');

const competencyAnalysisSchema = new mongoose.Schema(
  {
    competency: { type: String, required: true },
    score: { type: Number, default: 0 },
    relevance: { type: String, default: 'medium' },
    evidence: [{ type: String }],
    strengths: [{ type: String }],
    gaps: [{ type: String }],
    confidence: { type: Number, default: 0 },
  },
  { _id: false }
);

const questionAnalysisSchema = new mongoose.Schema(
  {
    questionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', default: null },
    question: { type: String, default: '' },
    answer: { type: String, default: '' },
    code: { type: String, default: '' },
    language: { type: String, default: null },
    submittedAt: { type: Date, default: null },
    score: { type: Number, default: undefined },
    correctness: { type: Number, default: undefined },
    reasoning: { type: Number, default: undefined },
    technicalAccuracy: { type: Number, default: undefined },
    evidence: [{ type: String }],
    strengths: [{ type: String }],
    weaknesses: [{ type: String }],
    confidence: { type: Number, default: undefined },
  },
  { _id: false }
);

const interviewScoreSchema = new mongoose.Schema(
  {
    interviewId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Interview',
      required: true,
      index: true,
    },
    candidateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    interviewerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    technicalScore: {
      type: Number,
      default: 0,
    },
    codingScore: {
      type: Number,
      default: undefined,
    },
    problemSolvingScore: {
      type: Number,
      default: 0,
    },
    communicationScore: {
      type: Number,
      default: 0,
    },
    questionPerformance: {
      type: Number,
      default: undefined,
    },
    integrityScore: {
      type: Number,
      default: 100,
      min: 0,
      max: 100,
    },
    overallScore: {
      type: Number,
      default: 0,
    },
    competencyAnalysis: [competencyAnalysisSchema],
    questionAnalysis: [questionAnalysisSchema],
    codingAnalysis: {
      correctness: { type: Number, default: undefined },
      codeQuality: { type: Number, default: undefined },
      efficiency: { type: Number, default: undefined },
      edgeCases: { type: Number, default: undefined },
      executionResult: { type: String, default: '' },
      evidence: [{ type: String }],
    },
    technicalAssessment: { type: String, default: '' },
    problemSolvingAssessment: { type: String, default: '' },
    communicationAssessment: { type: String, default: '' },
    strengths: [String],
    weaknesses: [String],
    skillGaps: [String],
    summary: {
      type: String,
      default: '',
    },
    recommendation: {
      type: String,
      enum: ['SELECT', 'REJECT', 'REVIEW_REQUIRED', 'PENDING'],
      default: 'PENDING',
    },
    recommendationReason: {
      type: String,
      default: '',
    },
    recommendationConfidence: {
      type: Number,
      default: 0,
    },
    evaluationStatus: {
      type: String,
      enum: ['PENDING', 'FAILED', 'COMPLETED'],
      default: 'PENDING',
    },
    evaluatedAt: { type: Date, default: null },
    recommendedNextStep: {
      type: String,
      default: '',
    },
    riskLevel: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH'],
      default: 'LOW',
    },
    isReviewed: {
      type: Boolean,
      default: false,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('InterviewScore', interviewScoreSchema);
