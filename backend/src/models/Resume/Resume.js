const mongoose = require('mongoose');

const resumeSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  fileName: {
    type: String,
    required: true,
  },
  fileUrl: {
    type: String,
    required: true,
  },
  parsedData: {
    name: String,
    email: String,
    phone: String,
    summary: String,
    skills: [String],
    experience: [{
      company: String,
      position: String,
      duration: String,
      description: String,
    }],
    education: [{
      institution: String,
      degree: String,
      field: String,
      year: String,
    }],
    certifications: [String],
    projects: [String],
  },
  aiAnalysis: {
    score: {
      type: Number,
      default: 0,
    },
    strengths: [String],
    weaknesses: [String],
    suggestions: [String],
    atsCompatibility: {
      type: Number,
      default: 0,
    },
    keywordAnalysis: {
      missing: [String],
      found: [String],
    },
    formatScore: {
      type: Number,
      default: 0,
    },
    contentScore: {
      type: Number,
      default: 0,
    },
  },
  status: {
    type: String,
    enum: ['pending', 'analyzing', 'completed', 'failed'],
    default: 'pending',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
}, { timestamps: true });

module.exports = mongoose.model('Resume', resumeSchema);