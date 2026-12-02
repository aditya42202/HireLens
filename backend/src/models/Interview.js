const mongoose = require("mongoose");

const interviewSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Please provide interview title"],
      trim: true,
    },
    description: {
      type: String,
      default: null,
    },
    jobDescription: { type: String, default: null },
    interviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    recruiterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    company: {
      type: String,
      required: [true, "Please provide company name"],
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      default: null,
    },
    position: {
      type: String,
      required: [true, "Please provide position"],
    },
    requiredSkills: [{ type: String }],
    preferredSkills: [{ type: String }],
    experienceLevel: { type: String, default: "mid" },
    interviewType: { type: String, default: "technical" },
    questions: [
      {
        questionId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Question",
        },
        order: Number,
      },
    ],
    codingQuestions: [
      { type: mongoose.Schema.Types.ObjectId, ref: "Question" },
    ],
    programmingLanguages: [String],
    interviewSettings: { type: Object, default: {} },
    startMode: {
      type: String,
      enum: ["candidate", "interviewer"],
      default: "interviewer",
    },
    candidates: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        status: {
          type: String,
          enum: ["assigned", "scheduled", "pending", "accepted", "rejected", "completed", "cancelled"],
          default: "pending",
        },
        joinedAt: Date,
        leftAt: Date,
        feedback: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Feedback",
        },
        finalDecision: {
          type: String,
          enum: ["PENDING", "SELECTED", "REJECTED", "REVIEW_REQUIRED"],
          default: "PENDING",
        },
        finalDecisionBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          default: null,
        },
        finalDecisionAt: { type: Date, default: null },
        finalDecisionReason: { type: String, default: null },
        aiRecommendation: {
          type: String,
          enum: ["SELECT", "REJECT", "REVIEW_REQUIRED", "PENDING"],
          default: "PENDING",
        },
      },
    ],
    scheduledDate: {
      type: Date,
      required: [true, "Please provide scheduled date"],
    },
    scheduledAt: {
      type: Date,
      default: null,
    },
    allowedEarlyJoinWindow: {
      type: Number,
      default: 10,
      min: 0,
    },
    duration: {
      type: Number,
      default: 60,
    },
    status: {
      type: String,
      enum: [
        "draft",
        "scheduled",
        "waiting",
        "precheck",
        "identity_verification",
        "consent",
        "secure_mode",
        "waiting_room",
        "interviewer_ready",
        "question_active",
        "submitting",
        "evaluating",
        "active",
        "paused",
        "disconnected",
        "completed",
        "terminated",
        "cancelled",
        "waiting-room",
        "in-progress",
      ],
      default: "draft",
    },
    accessType: {
      type: String,
      enum: ["direct", "approval-based"],
      default: "approval-based",
    },
    secretLink: {
      type: String,
      unique: true,
    },
    recordingUrl: {
      type: String,
      default: null,
    },
    enableRecording: {
      type: Boolean,
      default: true,
    },
    secureMode: {
      type: Boolean,
      default: true,
    },
    proctoringMode: {
      type: Boolean,
      default: false,
    },
    aiEvaluationMode: {
      type: Boolean,
      default: false,
    },
    integrityPolicy: {
      type: String,
      enum: ["STANDARD", "STRICT"],
      default: "STRICT",
    },
    sessionToken: {
      type: String,
      default: null,
    },
    rejoinAllowed: {
      type: Boolean,
      default: true,
    },
    violationCount: {
      type: Number,
      default: 0,
    },
    integrityStatus: {
      type: String,
      enum: ["OK", "WARNING", "VIOLATION"],
      default: "OK",
    },
    terminationReason: {
      type: String,
      default: null,
    },
    programmingLanguages: [String],
    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      default: "medium",
    },
    maxParticipants: {
      type: Number,
      default: 2,
    },
    currentParticipants: {
      type: Number,
      default: 0,
    },
    startedAt: Date,
    endedAt: Date,
    currentState: {
      type: String,
      enum: [
        "draft",
        "scheduled",
        "waiting",
        "precheck",
        "identity_verification",
        "consent",
        "secure_mode",
        "waiting_room",
        "interviewer_ready",
        "question_active",
        "submitting",
        "evaluating",
        "active",
        "paused",
        "disconnected",
        "completed",
        "terminated",
        "cancelled",
        "waiting-room",
        "in-progress",
      ],
      default: "draft",
    },
    stateHistory: [
      {
        state: String,
        changedAt: {
          type: Date,
          default: Date.now,
        },
        reason: String,
      },
    ],
    createdAt: {
      type: Date,
      default: Date.now,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
);

interviewSchema.pre("validate", function synchronizeSchedule(next) {
  if (this.scheduledAt) {
    this.scheduledDate = this.scheduledAt;
  } else if (this.scheduledDate) {
    this.scheduledAt = this.scheduledDate;
  }
  next();
});

module.exports = mongoose.model("Interview", interviewSchema);
