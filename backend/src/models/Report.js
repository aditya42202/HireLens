const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema(
  {
    interviewId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Interview',
      default: null,
      index: true,
    },
    candidateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    candidate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    job: { type: String, default: '' },
    jobTitle: { type: String, default: '' },
    company: { type: String, default: '' },
    interview: { type: mongoose.Schema.Types.ObjectId, ref: 'Interview', default: null },
    candidateName: { type: String, default: '' },
    resumeScore: { type: Number, default: 0 },
    atsScore: { type: Number, default: 0 },
    skillsDetected: [{ type: String }],
    missingSkills: [{ type: String }],
    missingKeywords: [{ type: String }],
    strengths: [{ type: String }],
    weaknesses: [{ type: String }],
    suggestions: [{ type: String }],
    interviewScore: { type: Number, default: 0 },
    technicalScore: { type: Number, default: 0 },
    communicationScore: { type: Number, default: 0 },
    problemSolvingScore: { type: Number, default: 0 },
    confidenceScore: { type: Number, default: 0 },
    overallScore: { type: Number, default: 0 },
    competencyAnalysis: [{ type: Object, default: [] }],
    questionAnalysis: [{ type: Object, default: [] }],
    codingAnalysis: { type: Object, default: {} },
    evidence: [{ type: String }],
    technicalAssessment: { type: String, default: '' },
    problemSolving: { type: String, default: '' },
    communication: { type: String, default: '' },
    skillGaps: [{ type: String }],
    aiSummary: { type: String, default: '' },
    aiRecommendation: {
      type: String,
      enum: ['SELECT', 'REJECT', 'REVIEW_REQUIRED', 'PENDING'],
      default: 'PENDING',
    },
    recommendationReason: { type: String, default: '' },
    recommendationConfidence: { type: Number, default: 0 },
    recommendation: { type: String, enum: ['SELECT', 'REJECT', 'REVIEW_REQUIRED', 'PENDING'], default: 'PENDING' },
    status: { type: String, enum: ['Resume Pending', 'Analysis Processing', 'Interview Pending', 'Report Incomplete', 'Completed', 'PENDING'], default: 'PENDING' },
    finalDecision: { type: String, enum: ['PENDING', 'SELECTED', 'REJECTED', 'REVIEW_REQUIRED'], default: 'PENDING' },
    finalDecisionBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    finalDecisionAt: { type: Date, default: null },
    finalDecisionReason: { type: String, default: null },
    generatedAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

reportSchema.index({ interviewId: 1, candidateId: 1 }, { unique: true });

module.exports = mongoose.model('Report', reportSchema);
