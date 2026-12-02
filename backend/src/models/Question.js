const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide question title'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Please provide question description'],
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'medium',
    },
    category: String,
    tags: [String],
    programmingLanguage: {
      type: String,
      default: 'javascript',
    },
    boilerplateCode: String,
    testCases: [
      {
        input: String,
        output: String,
        isVisible: {
          type: Boolean,
          default: true,
        },
      },
    ],
    constraints: String,
    examples: [
      {
        input: String,
        output: String,
        explanation: String,
      },
    ],
    timeLimit: {
      type: Number,
      default: 300,
    },
    memoryLimit: {
      type: Number,
      default: 256,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    isPublic: {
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

module.exports = mongoose.model('Question', questionSchema);
