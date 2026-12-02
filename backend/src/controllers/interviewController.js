const Interview = require("../models/Interview");
const Feedback = require("../models/Feedback");
const User = require("../models/User");
const InterviewSession = require("../models/InterviewSession");
const InterviewQuestionAttempt = require("../models/InterviewQuestionAttempt");
const InterviewAuditLog = require("../models/InterviewAuditLog");
const Question = require("../models/Question");
const { generateSecretLink, formatResponse } = require("../utils/helpers");
const {
  getInterviewAccessStatus,
  applyInterviewState,
} = require("../utils/interviewWorkflow");
const workflowService = require("../services/InterviewWorkflowService");
const { evaluateInterview } = require("../services/interviewEvaluationService");
const { emitInterviewEvent, emitUserEvent } = require("../socket/sockethandler");
const nodemailer = require("nodemailer");

// Email transporter configuration
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || "smtp.gmail.com",
  port: process.env.EMAIL_PORT || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD,
  },
});

// Send invitation email function
const sendInvitationEmail = async (candidate, interview, interviewer) => {
  try {
    if (!process.env.EMAIL_USER) {
      console.log("Email not configured, skipping email send");
      return null;
    }

    const frontendURL = (process.env.FRONTEND_URL || "").replace(/\/$/, "");
    const joinLink = `${frontendURL}/dashboard/candidate`;

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: candidate.email,
      subject: `Interview Invitation: ${interview.title} - ${interview.company}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; text-align: center;">
            <h1 style="color: white; margin: 0;">Interview Invitation</h1>
          </div>
          <div style="padding: 30px; background: #f9f9f9;">
            <p>Dear <strong>${candidate.firstName} ${candidate.lastName}</strong>,</p>
            <p>You have been invited for an interview. Please find the details below:</p>
            
            <div style="background: white; padding: 20px; border-radius: 10px; margin: 20px 0;">
              <h2 style="color: #667eea; margin-top: 0;">${interview.title}</h2>
              <p><strong>Company:</strong> ${interview.company}</p>
              <p><strong>Position:</strong> ${interview.position}</p>
              <p><strong>Date & Time:</strong> ${new Date(interview.scheduledDate).toLocaleString()}</p>
              <p><strong>Duration:</strong> ${interview.duration} minutes</p>
              <p><strong>Interviewer:</strong> ${interviewer.firstName} ${interviewer.lastName}</p>
              ${interview.description ? `<p><strong>Description:</strong> ${interview.description}</p>` : ""}
            </div>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${joinLink}" style="background: #667eea; color: white; padding: 15px 30px; text-decoration: none; border-radius: 25px; font-weight: bold;">Review Invitation</a>
            </div>
            
            <p style="color: #666; font-size: 12px;">
              Accept the invitation from your candidate dashboard before joining the interview room.<br>
              Please join 5 minutes before the scheduled time.
            </p>
          </div>
          <div style="background: #333; color: white; padding: 15px; text-align: center; font-size: 12px;">
            <p>© ${new Date().getFullYear()} HireLens - AI Interview Platform</p>
          </div>
        </div>
      `,
    };

    return await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error("Email send error:", error);
    return null;
  }
};

const sendFinalResultEmail = async (candidate, interview, candidateEntry) => {
  if (!process.env.EMAIL_USER || !candidate?.email) return null;

  try {
    const result = candidateEntry.finalDecision.replace(/_/g, " ");
    const frontendURL = (process.env.FRONTEND_URL || "").replace(/\/$/, "");
    return await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: candidate.email,
      subject: `Interview result: ${interview.title}`,
      text: [
        `Hello ${candidate.firstName || ""} ${candidate.lastName || ""},`,
        `The recruiter has completed the final decision for your ${interview.title} interview.`,
        `Outcome: ${result}`,
        candidateEntry.finalDecisionReason || "",
        `View your report and next steps at ${frontendURL}/my-report`,
      ].filter(Boolean).join("\n\n"),
    });
  } catch (error) {
    console.error("Final result email error:", error);
    return null;
  }
};

exports.createInterview = async (req, res) => {
  try {
    const {
      title,
      description,
      jobDescription,
      company,
      position,
      requiredSkills,
      preferredSkills,
      experienceLevel,
      interviewType,
      scheduledDate,
      scheduledAt,
      duration,
      allowedEarlyJoinWindow,
      accessType,
      candidates,
      enableRecording,
      secureMode,
      proctoringMode,
      integrityPolicy,
      programmingLanguages,
      difficulty,
      interviewSettings,
      startMode,
      questions,
      codingQuestions,
    } = req.body;

    const configuredQuestions = Array.isArray(questions)
      ? questions.map((question, order) => ({
          questionId: question?.questionId || question,
          order: Number.isInteger(question?.order) ? question.order : order,
        }))
      : [];
    const configuredCodingQuestions = Array.isArray(codingQuestions)
      ? codingQuestions
      : [];
    const candidateIds = [...new Set((Array.isArray(candidates) ? candidates : []).map(String))];
    if (!candidateIds.length) {
      return res.status(400).json(formatResponse(false, "Select at least one candidate for this interview."));
    }
    if (candidateIds.some((candidateId) => !require("mongoose").isValidObjectId(candidateId))) {
      return res.status(400).json(formatResponse(false, "One or more selected candidates are invalid."));
    }
    const candidateUsers = await User.find({ _id: { $in: candidateIds }, role: "candidate" });
    if (candidateUsers.length !== candidateIds.length) {
      return res.status(400).json(formatResponse(false, "One or more selected users are not candidates."));
    }
    const questionIds = [...new Set([
      ...configuredQuestions.map((question) => String(question.questionId)),
      ...configuredCodingQuestions.map((question) => String(question)),
    ])];
    if (questionIds.length > 0) {
      const validQuestionIds = questionIds.filter((id) => require("mongoose").isValidObjectId(id));
      const existingQuestions = await Question.find({ _id: { $in: validQuestionIds } }).select("_id").lean();
      if (existingQuestions.length !== questionIds.length) {
        return res.status(400).json(formatResponse(false, "One or more selected assessment questions are invalid."));
      }
    }

    const secretLink = generateSecretLink();
    const interviewStart = scheduledAt
      ? new Date(scheduledAt)
      : new Date(scheduledDate);

    const interview = await Interview.create({
      title,
      description: description || jobDescription || "",
      jobDescription: jobDescription || description || "",
      interviewer: req.userId,
      recruiterId: req.userId,
      company,
      position,
      requiredSkills: Array.isArray(requiredSkills)
        ? requiredSkills
        : typeof requiredSkills === "string"
          ? requiredSkills
              .split(",")
              .map((skill) => skill.trim())
              .filter(Boolean)
          : [],
      preferredSkills: Array.isArray(preferredSkills)
        ? preferredSkills
        : typeof preferredSkills === "string"
          ? preferredSkills
              .split(",")
              .map((skill) => skill.trim())
              .filter(Boolean)
          : [],
      experienceLevel: experienceLevel || "mid",
      interviewType: interviewType || "technical",
      scheduledDate: interviewStart,
      scheduledAt: interviewStart,
      duration: Number(duration || 60),
      allowedEarlyJoinWindow: Number(allowedEarlyJoinWindow ?? 10),
      accessType,
      secretLink,
      enableRecording,
      secureMode,
      proctoringMode,
      integrityPolicy,
      programmingLanguages: Array.isArray(programmingLanguages)
        ? programmingLanguages
        : [],
      interviewSettings: interviewSettings || {},
      startMode: startMode || "interviewer",
      questions: configuredQuestions,
      codingQuestions: configuredCodingQuestions,
      difficulty,
      status: "scheduled",
      currentState: "scheduled",
      stateHistory: [
        {
          state: "scheduled",
          changedAt: new Date(),
          reason: "Interview created",
        },
      ],
      candidates:
        candidateIds.map((candidateId) => ({
          userId: candidateId,
          status: "pending",
        })) || [],
    });

    await interview.populate("interviewer", "firstName lastName email");
    await InterviewAuditLog.create({
      eventId: require("crypto").randomUUID(),
      interviewId: interview._id,
      userId: req.userId,
      role: req.userRole,
      toState: "scheduled",
      action: "INTERVIEW_CREATED",
      metadata: { candidateCount: candidates?.length || 0 },
    });

    // Send invitation emails to candidates
    if (candidateUsers.length > 0) {
      const interviewer = await User.findById(req.userId);
      await Promise.all(candidateUsers.map((candidate) =>
        sendInvitationEmail(candidate, interview, interviewer),
      ));
    }

    res
      .status(201)
      .json(
        formatResponse(true, "Interview created successfully", { interview }),
      );
  } catch (error) {
    console.error("Create interview error:", error);
    res.status(500).json(formatResponse(false, "Failed to create interview"));
  }
};

exports.getInterviewById = async (req, res) => {
  try {
    const { id } = req.params;

    const interview = await Interview.findById(id)
      .populate("interviewer", "firstName lastName email company")
      .populate("questions.questionId")
      .populate("codingQuestions")
      .populate("candidates.userId", "firstName lastName email");

    if (!interview) {
      return res.status(404).json(formatResponse(false, "Interview not found"));
    }

    if (req.userRole === "candidate") {
      const candidateEntry = interview.candidates.find(
        (candidate) =>
          candidate.userId?._id?.toString() === req.userId ||
          candidate.userId?.toString() === req.userId,
      );
      if (!candidateEntry)
        return res
          .status(403)
          .json(
            formatResponse(false, "You are not assigned to this interview"),
          );
      const session = await InterviewSession.findOne({
        interviewId: id,
        candidateId: req.userId,
      }).sort({ createdAt: -1 });
      const activeStates = [
        "active",
        "question_active",
        "submitting",
        "evaluating",
      ];
      const active =
        session &&
        activeStates.includes(
          workflowService.canonicalState(session.workflowState),
        );
      interview.questions =
        active && session.currentQuestionId
          ? interview.questions.filter(
              (question) =>
                question.questionId?.toString() ===
                session.currentQuestionId.toString(),
            )
          : [];
    } else if (
      req.userRole !== "admin" &&
      interview.interviewer?._id?.toString() !== req.userId &&
      interview.interviewer?.toString() !== req.userId &&
      interview.recruiterId?.toString() !== req.userId
    ) {
      return res.status(403).json(formatResponse(false, "You are not authorized to view this interview"));
    }

    res
      .status(200)
      .json(
        formatResponse(true, "Interview retrieved successfully", { interview }),
      );
  } catch (error) {
    console.error("Get interview error:", error);
    res.status(500).json(formatResponse(false, "Failed to fetch interview"));
  }
};

exports.getInterviewsByInterviewer = async (req, res) => {
  try {
    const interviews = await Interview.find({ interviewer: req.userId })
      .populate("candidates.userId", "firstName lastName email")
      .sort({ createdAt: -1 });

    res.status(200).json(
      formatResponse(true, "Interviews retrieved successfully", {
        interviews,
      }),
    );
  } catch (error) {
    console.error("Get interviews error:", error);
    res.status(500).json(formatResponse(false, "Failed to fetch interviews"));
  }
};

exports.getCandidateInterviews = async (req, res) => {
  try {
    const interviews = await Interview.find({
      "candidates.userId": req.userId,
    })
      .populate("interviewer", "firstName lastName email company")
      .sort({ scheduledDate: -1 });

    res.status(200).json(
      formatResponse(true, "Interviews retrieved successfully", {
        interviews,
      }),
    );
  } catch (error) {
    console.error("Get candidate interviews error:", error);
    res.status(500).json(formatResponse(false, "Failed to fetch interviews"));
  }
};

exports.updateInterview = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      description,
      scheduledDate,
      candidates,
      secureMode,
      proctoringMode,
      integrityPolicy,
    } = req.body;

    const interview = await Interview.findById(id);
    if (!interview) {
      return res.status(404).json(formatResponse(false, "Interview not found"));
    }

    if (
      interview.interviewer.toString() !== req.userId &&
      req.userRole !== "admin"
    ) {
      return res
        .status(403)
        .json(formatResponse(false, "Unauthorized to update this interview"));
    }

    Object.assign(interview, {
      title,
      description,
      scheduledDate: scheduledDate
        ? new Date(scheduledDate)
        : interview.scheduledDate,
      scheduledAt: scheduledDate
        ? new Date(scheduledDate)
        : interview.scheduledAt || interview.scheduledDate,
      secureMode:
        typeof secureMode !== "undefined" ? secureMode : interview.secureMode,
      proctoringMode:
        typeof proctoringMode !== "undefined"
          ? proctoringMode
          : interview.proctoringMode,
      integrityPolicy: integrityPolicy || interview.integrityPolicy,
      updatedAt: new Date(),
    });

    if (candidates) {
      interview.candidates = candidates.map((candidateId) => ({
        userId: candidateId,
        status: "assigned",
      }));
    }

    await interview.save();

    res
      .status(200)
      .json(
        formatResponse(true, "Interview updated successfully", { interview }),
      );
  } catch (error) {
    console.error("Update interview error:", error);
    res.status(500).json(formatResponse(false, "Failed to update interview"));
  }
};

exports.cancelInterview = async (req, res) => {
  try {
    const { id } = req.params;

    const interview = await Interview.findById(id);
    if (!interview) {
      return res.status(404).json(formatResponse(false, "Interview not found"));
    }

    await workflowService.transition(interview, "cancelled", {
      userId: req.userId,
      role: req.userRole,
      action: "INTERVIEW_CANCELLED",
    });
    await interview.save();

    res
      .status(200)
      .json(
        formatResponse(true, "Interview cancelled successfully", { interview }),
      );
  } catch (error) {
    console.error("Cancel interview error:", error);
    res.status(500).json(formatResponse(false, "Failed to cancel interview"));
  }
};

exports.joinInterview = async (req, res) => {
  try {
    const { secretLink } = req.params;

    const interview = await Interview.findOne({ secretLink }).populate(
      "interviewer",
      "firstName lastName email",
    );

    if (!interview) {
      return res.status(404).json(formatResponse(false, "Interview not found"));
    }

    const candidateEntry = interview.candidates.find(
      (candidate) =>
        candidate.userId && candidate.userId.toString() === req.userId,
    );

    if (
      !candidateEntry &&
      req.userRole !== "admin" &&
      interview.interviewer.toString() !== req.userId
    ) {
      return res
        .status(403)
        .json(formatResponse(false, "UNAUTHORIZED_CANDIDATE", null, 403));
    }

    const accessStatus = getInterviewAccessStatus(interview, new Date());
    if (!accessStatus.allowed) {
      return res
        .status(403)
        .json(
          formatResponse(
            false,
            accessStatus.code,
            { openAt: accessStatus.openAt, expiredAt: accessStatus.expiredAt },
            403,
          ),
        );
    }

    if (interview.status === "scheduled" || interview.status === "draft") {
      applyInterviewState(
        interview,
        "waiting-room",
        "Candidate entered waiting room",
      );
    }

    const candidateId = req.userId;
    const interviewerId = interview.interviewer?._id || interview.interviewer;

    let session = await InterviewSession.findOne({
      interviewId: interview._id,
      candidateId,
    }).sort({ createdAt: -1 });

    if (!session) {
      const crypto = require("crypto");
      const sessionToken = crypto.randomBytes(24).toString("hex");
      session = await InterviewSession.create({
        sessionId: crypto.randomUUID(),
        interviewId: interview._id,
        candidateId,
        interviewerId,
        status: "created",
        sessionToken,
        rejoinAllowed: true,
        integrityScore: 100,
        accessWindow: {
          earlyJoinStart: accessStatus.window.earlyJoinStart,
          scheduledAt: accessStatus.window.scheduledAt,
          interviewEnd: accessStatus.window.interviewEnd,
        },
      });
    } else {
      session.status = "created";
      session.connectionStatus = "ACTIVE";
      session.rejoinAllowed = true;
      session.lastEventAt = new Date();
      session.lastActiveAt = new Date();
      session.accessWindow = {
        earlyJoinStart: accessStatus.window.earlyJoinStart,
        scheduledAt: accessStatus.window.scheduledAt,
        interviewEnd: accessStatus.window.interviewEnd,
      };
      await session.save();
    }

    if (candidateEntry) {
      candidateEntry.joinedAt = new Date();
      candidateEntry.status = "accepted";
    }

    interview.currentParticipants = (interview.currentParticipants || 0) + 1;
    interview.sessionToken = session.sessionToken;
    interview.integrityStatus = "OK";
    interview.terminationReason = null;
    await interview.save();

    res.status(200).json(
      formatResponse(true, "Joined interview successfully", {
        interview,
        session: {
          _id: session._id,
          sessionId: session.sessionId,
          sessionToken: session.sessionToken,
          status: session.status,
          integrityScore: session.integrityScore,
          violationCount: session.violationCount || 0,
          connectionStatus: session.connectionStatus,
          accessWindow: session.accessWindow,
        },
      }),
    );
  } catch (error) {
    console.error("Join interview error:", error);
    res
      .status(400)
      .json(formatResponse(false, error.message || "Failed to join interview"));
  }
};

const workflowResponse = (res, message, data) =>
  res.status(200).json(formatResponse(true, message, data));

const startCandidateAssessment = async (interview, session, userId, role) => {
  const state = workflowService.canonicalState(session.workflowState || interview.currentState || interview.status);
  const window = workflowService.getWindow(interview);
  if (interview.startMode !== "candidate" || state !== "waiting_room" || new Date() < window.scheduledAt) {
    return null;
  }

  await workflowService.transition(interview, "interviewer_ready", {
    session,
    userId,
    role,
    action: "CANDIDATE_READY_AUTOMATICALLY",
  });
  await workflowService.transition(interview, "active", {
    session,
    userId,
    role,
    action: "INTERVIEW_STARTED_AUTOMATICALLY",
  });
  const question = await workflowService.releaseQuestion(interview, session, 0);
  if (question) {
    await workflowService.transition(interview, "question_active", {
      session,
      userId,
      role,
      action: "QUESTION_RELEASED",
      metadata: question,
    });
  }
  const now = new Date();
  session.status = "active";
  session.startedAt = session.startedAt || now;
  session.startTime = session.startTime || now;
  session.endAt = window.endAt;
  session.duration = interview.duration;
  return question;
};

exports.acceptInvitation = async (req, res) => {
  const interview = await Interview.findById(req.params.id);
  if (!interview)
    return res.status(404).json(formatResponse(false, "Interview not found"));
  const candidate = interview.candidates.find(
    (entry) => entry.userId?.toString() === req.userId,
  );
  if (!candidate)
    return res
      .status(403)
      .json(formatResponse(false, "You are not assigned to this interview"));
  if (candidate.status === "accepted")
    return workflowResponse(res, "Invitation already accepted", { interview });
  if (["completed", "cancelled", "rejected"].includes(candidate.status))
    return res
      .status(409)
      .json(formatResponse(false, "This invitation is no longer available"));
  candidate.status = "accepted";
  await interview.save();
  await InterviewAuditLog.create({
    eventId: require("crypto").randomUUID(),
    interviewId: interview._id,
    userId: req.userId,
    role: req.userRole,
    fromState: interview.currentState,
    toState: interview.currentState,
    action: "INVITATION_ACCEPTED",
  });
  emitInterviewEvent(interview._id, "candidate_response", {
    candidateId: req.userId,
    status: "accepted",
  });
  emitUserEvent(interview.interviewer, "candidate_response", {
    interviewId: interview._id.toString(),
    candidateId: req.userId,
    status: "accepted",
  });
  return workflowResponse(res, "Invitation accepted", { interview });
};

exports.rejectInvitation = async (req, res) => {
  const interview = await Interview.findById(req.params.id);
  if (!interview)
    return res.status(404).json(formatResponse(false, "Interview not found"));

  const candidate = interview.candidates.find(
    (entry) => entry.userId?.toString() === req.userId,
  );
  if (!candidate)
    return res
      .status(403)
      .json(formatResponse(false, "You are not assigned to this interview"));
  if (["completed", "cancelled", "rejected"].includes(candidate.status)) {
    if (candidate.status === "rejected") {
      return workflowResponse(res, "Invitation already declined", { interview });
    }
    return res
      .status(409)
      .json(formatResponse(false, "This invitation is no longer available"));
  }

  candidate.status = "rejected";
  await interview.save();
  await InterviewAuditLog.create({
    eventId: require("crypto").randomUUID(),
    interviewId: interview._id,
    userId: req.userId,
    role: req.userRole,
    fromState: interview.currentState,
    toState: interview.currentState,
    action: "INVITATION_REJECTED",
  });
  emitInterviewEvent(interview._id, "candidate_response", {
    candidateId: req.userId,
    status: "rejected",
  });
  emitUserEvent(interview.interviewer, "candidate_response", {
    interviewId: interview._id.toString(),
    candidateId: req.userId,
    status: "rejected",
  });

  return workflowResponse(res, "Invitation rejected", { interview });
};

exports.joinInterviewControlled = async (req, res) => {
  try {
    const lookup = req.params.id
      ? { _id: req.params.id }
      : { secretLink: req.params.secretLink };
    const interview = await Interview.findOne(lookup).populate("interviewer", "firstName lastName email");
    if (!interview)
      return res.status(404).json(formatResponse(false, "Interview not found"));
    if (req.userRole !== "candidate")
      return res
        .status(403)
        .json(
          formatResponse(
            false,
            "Only the assigned candidate can join this flow",
          ),
        );
    const candidate = workflowService.requireCandidate(interview, req.userId);
    if (candidate.status !== "accepted") {
      return res.status(409).json(formatResponse(false, "Accept the interview invitation before joining."));
    }
    const window = workflowService.getWindow(interview);
    const now = new Date();
    if (now < window.earlyJoinStart)
      return res.status(403).json(
        formatResponse(false, "INTERVIEW_NOT_OPEN", {
          openAt: window.earlyJoinStart,
        }),
      );
    if (now > window.endAt)
      return res.status(403).json(
        formatResponse(false, "INTERVIEW_EXPIRED", {
          expiredAt: window.endAt,
        }),
      );
    const session = await workflowService.getOrCreateSession(
      interview,
      req.userId,
    );
    candidate.status = "accepted";
    candidate.joinedAt = candidate.joinedAt || now;
    if (workflowService.canonicalState(interview.currentState || interview.status) === "scheduled") {
      await workflowService.transition(interview, "waiting", {
        session,
        userId: req.userId,
        role: req.userRole,
        action: "CANDIDATE_JOINED",
      });
    }
    const question = await startCandidateAssessment(interview, session, req.userId, req.userRole);
    await session.save();
    await interview.save();
    console.log('[INTERVIEW] Candidate waiting', interview._id.toString());
    emitInterviewEvent(interview._id, 'candidate_joined', {
      candidateId: req.userId,
      sessionId: session._id.toString(),
      workflowState: session.workflowState,
    });
    return workflowResponse(res, "Interview access granted", {
      interview,
      session,
      question,
      serverTime: now,
    });
  } catch (error) {
    return res
      .status(error.status || 400)
      .json(formatResponse(false, error.message));
  }
};

exports.advanceWorkflow = async (req, res) => {
  try {
    const interview = await Interview.findById(req.params.id);
    if (!interview)
      return res.status(404).json(formatResponse(false, "Interview not found"));
    const session = await InterviewSession.findOne({
      interviewId: interview._id,
      candidateId: req.userId,
    }).sort({ createdAt: -1 });
    if (!session)
      return res
        .status(404)
        .json(formatResponse(false, "Interview session not found"));
    const actions = {
      precheck: "precheck",
      identity: "identity_verification",
      consent: "consent",
      "secure-mode": "secure_mode",
      "waiting-room": "waiting_room",
    };
    const nextState = actions[req.params.stage];
    if (
      !nextState ||
      req.userRole !== "candidate" ||
      session.candidateId.toString() !== req.userId
    )
      return res
        .status(403)
        .json(formatResponse(false, "Invalid workflow action"));
    const workflowOrder = [
      "waiting",
      "precheck",
      "identity_verification",
      "consent",
      "secure_mode",
      "waiting_room",
    ];
    const currentState = workflowService.canonicalState(
      session.workflowState || interview.currentState,
    );
    if (
      workflowOrder.includes(currentState) &&
      workflowOrder.includes(nextState) &&
      workflowOrder.indexOf(currentState) >= workflowOrder.indexOf(nextState)
    ) {
      return workflowResponse(res, "Workflow stage already completed", {
        interview,
        session,
        question: null,
        serverTime: new Date(),
        idempotent: true,
      });
    }
    await workflowService.transition(interview, nextState, {
      session,
      userId: req.userId,
      role: req.userRole,
      action: `${req.params.stage.toUpperCase()}_COMPLETED`,
    });
    if (nextState === "identity_verification")
      session.identityVerifiedAt = new Date();
    if (nextState === "consent") session.consentAt = new Date();
    session.status = nextState === "secure_mode" ? "ready" : "precheck";
    const question = nextState === "waiting_room"
      ? await startCandidateAssessment(interview, session, req.userId, req.userRole)
      : null;
    await session.save();
    await interview.save();
    emitInterviewEvent(interview._id, "workflow_updated", {
      interviewId: interview._id.toString(),
      sessionId: session._id.toString(),
      workflowState: session.workflowState,
    });
    return workflowResponse(res, "Workflow stage completed", {
      interview,
      session,
      question,
      serverTime: new Date(),
    });
  } catch (error) {
    return res
      .status(error.status || 409)
      .json(formatResponse(false, error.message));
  }
};

exports.submitInterviewQuestion = async (req, res) => {
  try {
    const { questionId } = req.params;
    const interview = await Interview.findById(req.params.id);
    const session = await InterviewSession.findOne({
      interviewId: req.params.id,
      candidateId: req.userId,
    }).sort({ createdAt: -1 });
    if (!interview || !session)
      return res
        .status(404)
        .json(formatResponse(false, "Interview session not found"));
    if (
      !["active", "question_active"].includes(
        workflowService.canonicalState(session.workflowState),
      )
    )
      return res
        .status(409)
        .json(
          formatResponse(
            false,
            "The current interview stage does not accept submissions",
          ),
        );
    if (session.currentQuestionId?.toString() !== questionId)
      return res
        .status(409)
        .json(
          formatResponse(false, "This question is not currently authorized"),
        );
    const attempt = await InterviewQuestionAttempt.findOne({
      interviewId: interview._id,
      sessionId: session._id,
      questionId,
    });
    if (!attempt)
      return res
        .status(409)
        .json(formatResponse(false, "Question attempt not found"));
    if (["submitted", "evaluating", "evaluated"].includes(attempt.status))
      return workflowResponse(res, "Submission already recorded", {
        attempt,
        idempotent: true,
      });
    await workflowService.transition(interview, "submitting", {
      session,
      userId: req.userId,
      role: req.userRole,
      action: "QUESTION_SUBMITTED",
    });
    attempt.answer = req.body.answer || "";
    attempt.code = req.body.code || "";
    attempt.language = req.body.language || attempt.language;
    attempt.submittedAt = new Date();
    attempt.status = "evaluating";
    await attempt.save();
    await workflowService.transition(interview, "evaluating", {
      session,
      userId: req.userId,
      role: req.userRole,
      action: "QUESTION_EVALUATED",
    });
    attempt.status = "evaluated";
    await attempt.save();
    const nextOrder = (session.currentQuestionOrder || 0) + 1;
    const nextQuestion = await workflowService.releaseQuestion(
      interview,
      session,
      nextOrder,
    );
    let evaluation = null;
    if (nextQuestion) {
      await workflowService.transition(interview, "question_active", {
        session,
        userId: req.userId,
        role: req.userRole,
        action: "QUESTION_RELEASED",
        metadata: nextQuestion,
      });
    } else {
      await workflowService.transition(interview, "evaluating", {
        session,
        userId: req.userId,
        role: req.userRole,
        action: "CANDIDATE_RESPONSES_COMPLETE",
      });
      session.status = "evaluating";
      emitInterviewEvent(interview._id, "candidate_responses_complete", {
        candidateId: req.userId,
      });
    }
    await session.save();
    await interview.save();
    return workflowResponse(res, "Question submitted", {
      attempt,
      nextQuestion,
      evaluation,
      session,
      serverTime: new Date(),
    });
  } catch (error) {
    return res
      .status(error.status || 409)
      .json(formatResponse(false, error.message));
  }
};

exports.markInterviewerReady = async (req, res) => {
  try {
    const interview = await Interview.findById(req.params.id);
    if (
      !interview ||
      (interview.interviewer.toString() !== req.userId &&
        req.userRole !== "admin")
    )
      return res
        .status(403)
        .json(formatResponse(false, "Interviewer authorization required"));
    const session = await InterviewSession.findOne({
      interviewId: interview._id,
      candidateId: req.body.candidateId,
    }).sort({ createdAt: -1 });
    if (!session)
      return res
        .status(404)
        .json(formatResponse(false, "Interview session not found"));
    await workflowService.transition(interview, "interviewer_ready", {
      session,
      userId: req.userId,
      role: req.userRole,
      action: "INTERVIEWER_READY",
    });
    await session.save();
    await interview.save();
    return workflowResponse(res, "Interviewer ready", { interview, session });
  } catch (error) {
    return res
      .status(error.status || 409)
      .json(formatResponse(false, error.message));
  }
};

exports.startInterviewControlled = async (req, res) => {
  try {
    const interview = await Interview.findById(req.params.id);
    if (
      !interview ||
      (interview.interviewer.toString() !== req.userId &&
        req.userRole !== "admin")
    )
      return res
        .status(403)
        .json(formatResponse(false, "Interviewer authorization required"));
    const window = workflowService.getWindow(interview);
    if (new Date() < window.scheduledAt)
      return res
        .status(409)
        .json(
          formatResponse(false, "The scheduled interview time has not arrived"),
        );
    const session = await InterviewSession.findOne({
      interviewId: interview._id,
      candidateId: req.body.candidateId,
    }).sort({ createdAt: -1 });
    if (!session)
      return res
        .status(404)
        .json(formatResponse(false, "Interview session not found"));
    const currentState = workflowService.canonicalState(interview.currentState || interview.status);
    if (currentState === 'waiting_room') {
      await workflowService.transition(interview, 'interviewer_ready', {
        session,
        userId: req.userId,
        role: req.userRole,
        action: 'INTERVIEWER_READY',
      });
    }
    await workflowService.transition(interview, "active", {
      session,
      userId: req.userId,
      role: req.userRole,
      action: "INTERVIEW_STARTED",
    });
    const now = new Date();
    session.status = "active";
    session.startedAt = now;
    session.startTime = now;
    session.endAt = window.endAt;
    session.duration = interview.duration;
    const question = await workflowService.releaseQuestion(
      interview,
      session,
      0,
    );
    if (question)
      await workflowService.transition(interview, "question_active", {
        session,
        userId: req.userId,
        role: req.userRole,
        action: "QUESTION_RELEASED",
        metadata: question,
      });
    await session.save();
    await interview.save();
    emitInterviewEvent(interview._id, 'interview_started', {
      interviewId: interview._id.toString(),
      sessionId: session._id.toString(),
      question,
    });
    console.log('[INTERVIEW] Interviewer started interview', interview._id.toString());
    return workflowResponse(res, "Interview started", {
      interview,
      session,
      question,
      serverTime: now,
    });
  } catch (error) {
    return res
      .status(error.status || 409)
      .json(formatResponse(false, error.message));
  }
};

exports.heartbeat = async (req, res) => {
  const session = await InterviewSession.findOne({
    _id: req.body.sessionId,
    interviewId: req.params.id,
    candidateId: req.userId,
  });
  if (!session)
    return res
      .status(404)
      .json(formatResponse(false, "Interview session not found"));
  session.lastHeartbeatAt = new Date();
  session.lastActiveAt = new Date();
  session.connectionStatus = "RECONNECTED";
  if (session.workflowState === "disconnected")
    session.workflowState = "active";
  await session.save();
  return workflowResponse(res, "Heartbeat recorded", {
    session,
    serverTime: new Date(),
  });
};

exports.leaveInterview = async (req, res) => {
  try {
    const { id } = req.params;

    const interview = await Interview.findById(id);
    if (!interview) {
      return res.status(404).json(formatResponse(false, "Interview not found"));
    }

    const candidateEntry = interview.candidates.find(
      (c) => c.userId.toString() === req.userId,
    );
    if (candidateEntry) {
      candidateEntry.leftAt = new Date();
    }

    const session = await InterviewSession.findOne({
      interviewId: id,
      candidateId: req.userId,
    }).sort({ createdAt: -1 });
    if (session) {
      session.connectionStatus = "DISCONNECTED";
      session.disconnectedAt = new Date();
      session.lastEventAt = new Date();
      if (
        ["active", "question_active", "submitting", "evaluating"].includes(
          session.workflowState,
        )
      )
        session.workflowState = "disconnected";
      await session.save();
    }

    interview.currentParticipants = Math.max(
      0,
      (interview.currentParticipants || 1) - 1,
    );

    await interview.save();

    res.status(200).json(formatResponse(true, "Left interview successfully"));
  } catch (error) {
    console.error("Leave interview error:", error);
    res.status(500).json(formatResponse(false, "Failed to leave interview"));
  }
};

exports.submitFeedback = async (req, res) => {
  try {
    const { interviewId } = req.params;
    const {
      candidateId,
      rating,
      comments,
      strengths,
      areasOfImprovement,
      recommendation,
      codeReviewNotes,
      testCasesPassed,
      testCasesTotal,
    } = req.body;

    const feedback = await Feedback.create({
      interview: interviewId,
      interviewer: req.userId,
      candidate: candidateId,
      rating,
      comments,
      strengths,
      areasOfImprovement,
      recommendation,
      codeReviewNotes,
      testCasesPassed,
      testCasesTotal,
    });

    // Update interview with feedback
    const interview = await Interview.findById(interviewId);
    const candidateEntry = interview.candidates.find(
      (c) => c.userId.toString() === candidateId,
    );
    if (candidateEntry) {
      candidateEntry.feedback = feedback._id;
    }
    await interview.save();

    res
      .status(201)
      .json(
        formatResponse(true, "Feedback submitted successfully", { feedback }),
      );
  } catch (error) {
    console.error("Submit feedback error:", error);
    res.status(500).json(formatResponse(false, "Failed to submit feedback"));
  }
};

exports.getFeedback = async (req, res) => {
  try {
    const { interviewId } = req.params;

    const feedback = await Feedback.find({ interview: interviewId })
      .populate("interviewer", "firstName lastName")
      .populate("candidate", "firstName lastName email");

    res
      .status(200)
      .json(
        formatResponse(true, "Feedback retrieved successfully", { feedback }),
      );
  } catch (error) {
    console.error("Get feedback error:", error);
    res.status(500).json(formatResponse(false, "Failed to fetch feedback"));
  }
};

// Delete interview
exports.deleteInterview = async (req, res) => {
  try {
    const { id } = req.params;

    const interview = await Interview.findById(id);
    if (!interview) {
      return res.status(404).json(formatResponse(false, "Interview not found"));
    }

    // Check authorization (interviewer or admin can delete)
    if (
      interview.interviewer.toString() !== req.userId &&
      req.userRole !== "admin"
    ) {
      return res
        .status(403)
        .json(formatResponse(false, "Unauthorized to delete this interview"));
    }

    await Interview.findByIdAndDelete(id);

    res
      .status(200)
      .json(formatResponse(true, "Interview deleted successfully"));
  } catch (error) {
    console.error("Delete interview error:", error);
    res.status(500).json(formatResponse(false, "Failed to delete interview"));
  }
};

// Mark interview as completed
exports.endInterview = async (req, res) => {
  try {
    const interview = await Interview.findById(req.params.id);
    if (!interview) return res.status(404).json(formatResponse(false, "Interview not found"));

    const isInterviewer = req.userRole === 'admin' || interview.interviewer.toString() === req.userId;
    if (!isInterviewer) {
      return res.status(403).json(formatResponse(false, "You are not authorized to end this interview"));
    }

    const candidateId = req.body.candidateId;
    const candidateEntry = interview.candidates.find((entry) => entry.userId?.toString() === String(candidateId));
    if (!candidateEntry) return res.status(404).json(formatResponse(false, "Candidate assignment not found for this interview"));

    const session = await InterviewSession.findOne({ interviewId: interview._id, candidateId }).sort({ createdAt: -1 });
    if (!session) return res.status(409).json(formatResponse(false, "An interview session is required before completion"));
    const currentState = workflowService.canonicalState(interview.currentState || interview.status);
    if (['completed', 'cancelled', 'terminated'].includes(currentState)) {
      return res.status(409).json(formatResponse(false, "Interview is already completed"));
    }

    const evaluation = req.body.feedback || await Feedback.findOne({
      interview: interview._id,
      candidate: candidateId,
      interviewer: req.userId,
    }).lean() || {};
    const ratingFields = ['communication', 'technicalKnowledge', 'problemSolving', 'codeQuality', 'overall'];
    const rating = Object.fromEntries(ratingFields.map((field) => [field, Number(evaluation.rating?.[field])]));
    if (!evaluation.comments?.trim() || ratingFields.some((field) => !Number.isFinite(rating[field]) || rating[field] < 1 || rating[field] > 5)) {
      return res.status(400).json(formatResponse(false, "Add recruiter notes and all five 1–5 ratings before completing the interview."));
    }

    const savedFeedback = await Feedback.findOneAndUpdate(
      { interview: interview._id, candidate: candidateId, interviewer: req.userId },
      {
        $set: {
          rating,
          comments: evaluation.comments.trim(),
          strengths: Array.isArray(evaluation.strengths) ? evaluation.strengths.filter(Boolean) : [],
          areasOfImprovement: Array.isArray(evaluation.areasOfImprovement) ? evaluation.areasOfImprovement.filter(Boolean) : [],
          codeReviewNotes: evaluation.codeReviewNotes || "",
          recommendation: "pending",
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    candidateEntry.feedback = savedFeedback._id;

    if (['active', 'question_active'].includes(currentState)) {
      await workflowService.transition(interview, 'submitting', {
        session,
        userId: req.userId,
        role: req.userRole,
        action: 'INTERVIEW_SUBMITTING',
      });
    }
    if (currentState !== 'evaluating') {
      await workflowService.transition(interview, 'evaluating', {
        session,
        userId: req.userId,
        role: req.userRole,
        action: 'RECRUITER_EVALUATION_SUBMITTED',
      });
    }

    await workflowService.transition(interview, 'completed', {
      session,
      userId: req.userId,
      role: req.userRole,
      action: 'INTERVIEW_COMPLETED',
    });
    const endedAt = new Date();
    candidateEntry.status = 'completed';
    session.status = 'completed';
    session.workflowState = 'completed';
    session.endTime = endedAt;
    session.endAt = session.endAt || endedAt;
    session.rejoinAllowed = false;
    await session.save();
    interview.endedAt = interview.endedAt || endedAt;
    await interview.save();

    let generatedEvaluation = null;
    let evaluationError = null;
    try {
      generatedEvaluation = await evaluateInterview(interview._id, candidateId, { force: false });
      candidateEntry.aiRecommendation = generatedEvaluation.recommendation;
      await interview.save();
    } catch (error) {
      evaluationError = error.message;
      console.error('Post-interview AI report generation failed:', error.message);
    }

    emitInterviewEvent(interview._id, 'interview_completed', {
      candidateId,
      reportId: generatedEvaluation?.report?._id || null,
      evaluationError,
    });
    if (generatedEvaluation?.report) {
      emitInterviewEvent(interview._id, 'evaluation_completed', { reportId: generatedEvaluation.report._id });
    }
    return workflowResponse(res, 'Interview completed', {
      interview,
      session,
      evaluation: generatedEvaluation,
      evaluationError,
    });
  } catch (error) {
    console.error('End interview error:', error);
    return res.status(error.status || 400).json(formatResponse(false, error.message || 'Failed to complete interview'));
  }
};

exports.markInterviewCompleted = async (req, res) => {
  req.body = req.body || {};
  if (!req.body.candidateId) {
    const session = await InterviewSession.findOne({
      interviewId: req.params.id,
      status: { $nin: ['completed', 'terminated'] },
    }).sort({ createdAt: -1 });
    if (session) req.body.candidateId = session.candidateId.toString();
  }
  return exports.endInterview(req, res);
};

// Get all candidates (for interviewer to select)
exports.getAllCandidates = async (req, res) => {
  try {
    const candidates = await User.find({ role: "candidate" })
      .select("firstName lastName email company designation skills")
      .sort({ createdAt: -1 });

    res.status(200).json(
      formatResponse(true, "Candidates retrieved successfully", {
        candidates,
      }),
    );
  } catch (error) {
    console.error("Get candidates error:", error);
    res.status(500).json(formatResponse(false, "Failed to fetch candidates"));
  }
};

exports.evaluateInterviewCandidate = async (req, res) => {
  try {
    const { id } = req.params;
    const { candidateId } = req.body;

    if (!candidateId) {
      return res
        .status(400)
        .json(formatResponse(false, "Candidate ID is required for evaluation"));
    }

    const interview = await Interview.findById(id);
    if (!interview) {
      return res.status(404).json(formatResponse(false, "Interview not found"));
    }

    if (
      req.userRole !== "admin" &&
      interview.interviewer.toString() !== req.userId &&
      interview.recruiterId?.toString() !== req.userId
    ) {
      return res
        .status(403)
        .json(
          formatResponse(
            false,
            "You are not authorized to evaluate this interview",
          ),
        );
    }

      if (workflowService.canonicalState(interview.currentState || interview.status) !== "completed") {
        return res.status(409).json(formatResponse(false, "Complete the interview before generating its report."));
      }

    const evaluation = await evaluateInterview(id, candidateId, {
      force: false,
    });
      const candidateEntry = interview.candidates.find((entry) => entry.userId?.toString() === candidateId.toString());
      if (candidateEntry) {
        candidateEntry.aiRecommendation = evaluation.recommendation;
        await interview.save();
      }

    return res
      .status(200)
      .json(
        formatResponse(
          true,
          "Interview evaluation generated successfully",
          evaluation,
        ),
      );
  } catch (error) {
    console.error("Evaluate interview error:", error);
    return res
      .status(400)
      .json(
        formatResponse(false, error.message || "Failed to evaluate interview"),
      );
  }
};

exports.setFinalDecision = async (req, res) => {
  try {
    const { id } = req.params;
    const { candidateId, decision, reason } = req.body;

    if (!candidateId) {
      return res
        .status(400)
        .json(formatResponse(false, "Candidate ID is required"));
    }

    if (!["SELECTED", "REJECTED", "REVIEW_REQUIRED"].includes(decision)) {
      return res
        .status(400)
        .json(formatResponse(false, "Decision must be SELECTED, REJECTED, or REVIEW_REQUIRED"));
    }

    const interview = await Interview.findById(id);
    if (!interview) {
      return res.status(404).json(formatResponse(false, "Interview not found"));
    }

    if (
      req.userRole !== "admin" &&
      interview.interviewer.toString() !== req.userId &&
      interview.recruiterId?.toString() !== req.userId
    ) {
      return res
        .status(403)
        .json(
          formatResponse(
            false,
            "Only authorized recruiters can make the final decision",
          ),
        );
    }

      if (workflowService.canonicalState(interview.currentState || interview.status) !== "completed") {
        return res.status(409).json(formatResponse(false, "Complete the interview before making a final decision."));
      }
      const existingReport = await require("../models/Report").findOne({ interviewId: id, candidateId });
      if (!existingReport) {
        return res.status(409).json(formatResponse(false, "Generate and review the interview report before making a final decision."));
      }

    const candidateEntry = interview.candidates.find(
      (entry) => entry.userId?.toString() === candidateId.toString(),
    );
    if (!candidateEntry) {
      return res
        .status(404)
        .json(
          formatResponse(
            false,
            "Candidate assignment not found for this interview",
          ),
        );
    }

    candidateEntry.finalDecision = decision;
    candidateEntry.finalDecisionBy = req.userId;
    candidateEntry.finalDecisionAt = new Date();
    candidateEntry.finalDecisionReason = reason || null;

    await interview.save();

    existingReport.finalDecision = decision;
    existingReport.finalDecisionBy = req.userId;
    existingReport.finalDecisionAt = new Date();
    existingReport.finalDecisionReason = reason || null;
    await existingReport.save();

    const candidate = await User.findById(candidateId);
    await sendFinalResultEmail(candidate, interview, candidateEntry);
    emitInterviewEvent(interview._id, "candidate_final_decision", {
      candidateId: candidateId.toString(),
      decision,
      reason: reason || null,
    });
    emitUserEvent(candidateId, "candidate_final_decision", {
      interviewId: interview._id.toString(),
      decision,
      reason: reason || null,
    });

    return res.status(200).json(
      formatResponse(true, "Final recruitment decision saved successfully", {
        interview,
        candidateId,
        decision,
        reason,
      }),
    );
  } catch (error) {
    console.error("Set final decision error:", error);
    return res
      .status(500)
      .json(formatResponse(false, "Failed to save final decision"));
  }
};

// Send invitation email to candidate
exports.sendInviteEmail = async (req, res) => {
  try {
    const { interviewId, candidateId } = req.body;

    const interview = await Interview.findById(interviewId);
    if (!interview) {
      return res.status(404).json(formatResponse(false, "Interview not found"));
    }

    const candidate = await User.findById(candidateId);
    if (!candidate) {
      return res.status(404).json(formatResponse(false, "Candidate not found"));
    }

    const interviewer = await User.findById(interview.interviewer);

    const result = await sendInvitationEmail(candidate, interview, interviewer);

    if (result) {
      res
        .status(200)
        .json(formatResponse(true, "Invitation email sent successfully"));
    } else {
      res
        .status(200)
        .json(formatResponse(true, "Invitation sent (email not configured)"));
    }
  } catch (error) {
    console.error("Send invite error:", error);
    res.status(500).json(formatResponse(false, "Failed to send invitation"));
  }
};

// Resend invitation  
exports.resendInvite = async (req, res) => {
  try {
    const { id } = req.params;

    const interview = await Interview.findById(id).populate(
      "interviewer",
      "firstName lastName email",
    );

    if (!interview) {
      return res.status(404).json(formatResponse(false, "Interview not found"));
    }

    // Send to all candidates
    for (const candidate of interview.candidates) {
      const candidateUser = await User.findById(candidate.userId);
      if (candidateUser) {
        await sendInvitationEmail(
          candidateUser,
          interview,
          interview.interviewer,
        );
      }
    }

    res
      .status(200)
      .json(formatResponse(true, "Invitations resent successfully"));
  } catch (error) {
    console.error("Resend invite error:", error);
    res.status(500).json(formatResponse(false, "Failed to resend invitation"));
  }
};
