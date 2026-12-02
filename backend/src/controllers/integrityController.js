const crypto = require("crypto");
const Interview = require("../models/Interview");
const InterviewSession = require("../models/InterviewSession");
const Violation = require("../models/Violation");
const InterviewScore = require("../models/InterviewScore");
const { formatResponse } = require("../utils/helpers");
const workflowService = require("../services/InterviewWorkflowService");

const normalizeEvent = (type) => String(type || "").toUpperCase();

const computeIntegrityScore = (violations = []) => {
  let score = 100;
  violations.forEach((violation) => {
    const severityWeight = {
      LOW: 5,
      MEDIUM: 10,
      HIGH: 20,
      CRITICAL: 35,
    };
    score -= severityWeight[violation.severity] || 0;
  });
  return Math.max(0, Math.min(100, score));
};

const getRiskLevel = (score) => {
  if (score >= 80) return "LOW";
  if (score >= 50) return "MEDIUM";
  return "HIGH";
};

const findInterviewForUser = async (interviewId, userId, userRole) => {
  const interview = await Interview.findById(interviewId);
  if (!interview) return null;

  const isOwner = interview.interviewer.toString() === userId;
  const isCandidate = interview.candidates.some(
    (candidate) => candidate.userId.toString() === userId,
  );
  if (userRole !== "admin" && !isOwner && !isCandidate) return null;
  return interview;
};

exports.createInterviewSession = async (req, res) => {
  try {
    const { interviewId, candidateId: requestedCandidateId } = req.body;

    const interview = await Interview.findById(interviewId);
    if (!interview) {
      return res.status(404).json(formatResponse(false, "Interview not found"));
    }

    const isInterviewer = interview.interviewer.toString() === req.userId;
    const candidateId =
      req.userRole === "candidate" ? req.userId : requestedCandidateId;
    const candidateEntry = interview.candidates.find(
      (candidate) => candidate.userId.toString() === candidateId,
    );
    if (req.userRole !== "admin" && !isInterviewer && !candidateEntry) {
      return res
        .status(403)
        .json(formatResponse(false, "You are not assigned to this interview"));
    }
    if (!candidateId || !candidateEntry) {
      return res
        .status(400)
        .json(formatResponse(false, "A valid interview candidate is required"));
    }

    if (req.userRole === "candidate")
      workflowService.requireCandidate(interview, req.userId);
    const window = workflowService.getWindow(interview);
    if (new Date() < window.earlyJoinStart)
      return res.status(403).json(
        formatResponse(false, "INTERVIEW_NOT_OPEN", {
          openAt: window.earlyJoinStart,
        }),
      );
    const session = await workflowService.getOrCreateSession(
      interview,
      candidateId,
    );
    session.accessWindow = {
      earlyJoinStart: window.earlyJoinStart,
      scheduledAt: window.scheduledAt,
      interviewEnd: window.endAt,
    };
    await session.save();
    return res.status(200).json(
      formatResponse(true, "Interview session ready", {
        session,
        sessionToken: session.sessionToken,
      }),
    );
  } catch (error) {
    console.error("Create session error:", error);
    return res
      .status(500)
      .json(formatResponse(false, "Failed to create interview session"));
  }
};

exports.getSessionState = async (req, res) => {
  try {
    const { interviewId, candidateId } = req.params;
    const interview = await findInterviewForUser(
      interviewId,
      req.userId,
      req.userRole,
    );
    if (!interview) {
      return res
        .status(403)
        .json(
          formatResponse(false, "You are not authorized to view this session"),
        );
    }
    if (req.userRole === "candidate" && candidateId !== req.userId) {
      return res
        .status(403)
        .json(formatResponse(false, "You can only view your own session"));
    }
    const session = await InterviewSession.findOne({
      interviewId,
      candidateId,
    }).sort({ createdAt: -1 });

    if (!session) {
      return res
        .status(404)
        .json(formatResponse(false, "No active session found"));
    }

    return res
      .status(200)
      .json(formatResponse(true, "Session retrieved", { session }));
  } catch (error) {
    console.error("Get session state error:", error);
    return res
      .status(500)
      .json(formatResponse(false, "Failed to fetch session state"));
  }
};

exports.logViolation = async (req, res) => {
  try {
    const { interviewId, sessionId, eventType, metadata = {} } = req.body;

    if (!interviewId || !sessionId || !eventType) {
      return res
        .status(400)
        .json(
          formatResponse(
            false,
            "InterviewId, sessionId, and eventType are required",
          ),
        );
    }

    const interview = await findInterviewForUser(
      interviewId,
      req.userId,
      req.userRole,
    );
    if (!interview)
      return res
        .status(403)
        .json(
          formatResponse(false, "You are not authorized to log this violation"),
        );

    const session = await InterviewSession.findOne({
      _id: sessionId,
      interviewId,
    });
    if (!session)
      return res
        .status(404)
        .json(formatResponse(false, "Interview session not found"));
    if (
      req.userRole === "candidate" &&
      session.candidateId.toString() !== req.userId
    ) {
      return res
        .status(403)
        .json(
          formatResponse(
            false,
            "You can only report violations for your own session",
          ),
        );
    }
    if (session.status !== "active") {
      return res
        .status(409)
        .json(
          formatResponse(false, "The interview session is no longer active"),
        );
    }

    const normalizedType = normalizeEvent(eventType);
    const severityByEvent = {
      WINDOW_BLUR: "LOW",
      TAB_SWITCH: "MEDIUM",
      FULLSCREEN_EXIT: "MEDIUM",
      CAMERA_DISABLED: "MEDIUM",
      MICROPHONE_DISABLED: "MEDIUM",
      QUESTION_COPY: "HIGH",
      EXTERNAL_PASTE: "HIGH",
      SCREEN_SHARE_STOPPED: "HIGH",
    };
    const severity = severityByEvent[normalizedType] || "MEDIUM";
    const violation = await Violation.create({
      candidateId: session.candidateId,
      interviewerId: req.userId || null,
      interviewId,
      sessionId,
      eventType: normalizedType,
      severity,
      metadata,
      actionTaken: "logged",
    });

    const latestSession = session;

    if (latestSession) {
      latestSession.violationCount = (latestSession.violationCount || 0) + 1;
      latestSession.lastEventAt = new Date();
      const sessionViolations = await Violation.find({
        interviewId,
        candidateId: latestSession.candidateId,
        sessionId: latestSession._id,
      });
      latestSession.integrityScore = computeIntegrityScore(sessionViolations);
      const shouldTerminate =
        severity === "CRITICAL" ||
        latestSession.violationCount >=
          (interview.integrityPolicy === "STRICT" ? 3 : 5);
      if (shouldTerminate) {
        latestSession.status = "terminated";
        latestSession.rejoinAllowed = false;
        latestSession.terminationReason = `Secure Interview Mode violation: ${normalizedType}`;
        latestSession.endTime = new Date();
        interview.integrityStatus = "VIOLATION";
        interview.violationCount = (interview.violationCount || 0) + 1;
        interview.terminationReason = latestSession.terminationReason;
        interview.endedAt = new Date();
      } else if (latestSession.violationCount > 0) {
        interview.integrityStatus = "WARNING";
        interview.violationCount = (interview.violationCount || 0) + 1;
      }
      await latestSession.save();
      await interview.save();
    }

    return res
      .status(201)
      .json(formatResponse(true, "Violation logged", { violation }));
  } catch (error) {
    console.error("Log violation error:", error);
    return res
      .status(500)
      .json(formatResponse(false, "Failed to log violation"));
  }
};

exports.getViolationHistory = async (req, res) => {
  try {
    const { interviewId } = req.params;
    const violations = await Violation.find({ interviewId }).sort({
      timestamp: -1,
    });
    return res
      .status(200)
      .json(
        formatResponse(true, "Violation history retrieved", { violations }),
      );
  } catch (error) {
    console.error("Get violation history error:", error);
    return res
      .status(500)
      .json(formatResponse(false, "Failed to fetch violation history"));
  }
};

exports.submitInterviewScore = async (req, res) => {
  try {
    const {
      interviewId,
      candidateId,
      interviewerId,
      technicalScore,
      codingScore,
      problemSolvingScore,
      communicationScore,
      strengths,
      weaknesses,
      summary,
      recommendedNextStep,
      integrityScore,
    } = req.body;

    const score = await InterviewScore.findOneAndUpdate(
      { interviewId, candidateId },
      {
        interviewId,
        candidateId,
        interviewerId,
        technicalScore,
        codingScore,
        problemSolvingScore,
        communicationScore,
        overallScore: Math.round(
          ((Number(technicalScore) || 0) +
            (Number(codingScore) || 0) +
            (Number(problemSolvingScore) || 0) +
            (Number(communicationScore) || 0)) /
            4,
        ),
        strengths,
        weaknesses,
        summary,
        recommendedNextStep,
        integrityScore,
        riskLevel: getRiskLevel(integrityScore || 100),
      },
      { upsert: true, new: true },
    );

    return res
      .status(200)
      .json(formatResponse(true, "Interview score recorded", { score }));
  } catch (error) {
    console.error("Submit interview score error:", error);
    return res
      .status(500)
      .json(formatResponse(false, "Failed to record interview score"));
  }
};

module.exports = {
  computeIntegrityScore,
  getRiskLevel,
  createInterviewSession: exports.createInterviewSession,
  getSessionState: exports.getSessionState,
  logViolation: exports.logViolation,
  getViolationHistory: exports.getViolationHistory,
  submitInterviewScore: exports.submitInterviewScore,
};
