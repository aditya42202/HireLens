const mongoose = require('mongoose');

const interviewSessionSchema = new mongoose.Schema(
  {
    sessionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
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
      required: true,
      index: true,
    },
    startTime: {
      type: Date,
      default: Date.now,
    },
    endTime: {
      type: Date,
      default: null,
    },
    startedAt: {
      type: Date,
      default: null,
    },
    endAt: {
      type: Date,
      default: null,
    },
    duration: {
      type: Number,
      default: 60,
    },
    status: {
      type: String,
      enum: ['created', 'precheck', 'ready', 'active', 'paused', 'evaluating', 'completed', 'terminated', 'disconnected'],
      default: 'created',
      index: true,
    },
    workflowState: {
      type: String,
      enum: ['waiting', 'precheck', 'identity_verification', 'consent', 'secure_mode', 'waiting_room', 'interviewer_ready', 'active', 'question_active', 'submitting', 'evaluating', 'paused', 'disconnected', 'completed', 'terminated'],
      default: 'waiting',
      index: true,
    },
    identityVerifiedAt: { type: Date, default: null },
    consentAt: { type: Date, default: null },
    connectionStatus: {
      type: String,
      enum: ['ACTIVE', 'DISCONNECTED', 'RECONNECTED'],
      default: 'ACTIVE',
    },
    lastHeartbeatAt: {
      type: Date,
      default: Date.now,
    },
    lastActiveAt: {
      type: Date,
      default: Date.now,
    },
    disconnectedAt: {
      type: Date,
      default: null,
    },
    reconnectedAt: {
      type: Date,
      default: null,
    },
    sessionToken: {
      type: String,
      required: true,
      unique: true,
    },
    deviceMetadata: {
      type: Object,
      default: {},
    },
    violationCount: {
      type: Number,
      default: 0,
    },
    terminationReason: {
      type: String,
      default: null,
    },
    rejoinAllowed: {
      type: Boolean,
      default: true,
    },
    integrityScore: {
      type: Number,
      default: 100,
      min: 0,
      max: 100,
    },
    currentQuestionOrder: {
      type: Number,
      default: 0,
    },
    currentQuestionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      default: null,
    },
    accessWindow: {
      type: Object,
      default: null,
    },
    lastEventAt: {
      type: Date,
      default: Date.now,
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

module.exports = mongoose.model('InterviewSession', interviewSessionSchema);
