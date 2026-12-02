const mongoose = require('mongoose');

const interviewAuditLogSchema = new mongoose.Schema(
  {
    eventId: { type: String, required: true, unique: true, index: true },
    interviewId: { type: mongoose.Schema.Types.ObjectId, ref: 'Interview', required: true, index: true },
    sessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'InterviewSession', default: null, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    role: { type: String, default: null },
    fromState: { type: String, default: null },
    toState: { type: String, required: true },
    action: { type: String, required: true },
    serverTimestamp: { type: Date, default: Date.now },
    metadata: { type: Object, default: {} },
  },
  { timestamps: true }
);

module.exports = mongoose.model('InterviewAuditLog', interviewAuditLogSchema);