const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema(
  {
    interview: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Interview',
      required: true,
    },
    interviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    candidate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    rating: {
      communication: {
        type: Number,
        min: 1,
        max: 5,
      },
      technicalKnowledge: {
        type: Number,
        min: 1,
        max: 5,
      },
      problemSolving: {
        type: Number,
        min: 1,
        max: 5,
      },
      codeQuality: {
        type: Number,
        min: 1,
        max: 5,
      },
      overall: {
        type: Number,
        min: 1,
        max: 5,
      },
    },
    comments: String,
    strengths: [String],
    areasOfImprovement: [String],
    recommendation: {
      type: String,
      enum: ['hire', 'maybe', 'reject', 'pending'],
      default: 'pending',
    },
    codeReviewNotes: String,
    testCasesPassed: Number,
    testCasesTotal: Number,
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

module.exports = mongoose.model('Feedback', feedbackSchema);
