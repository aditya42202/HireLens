const User = require("../models/User");
const Interview = require("../models/Interview");
const Report = require("../models/Report");
const InterviewScore = require("../models/InterviewScore");
const { formatResponse } = require("../utils/helpers");

const normalizeRecommendation = (value) => {
  const normalized = String(value || "").trim();
  if (!normalized) return "PENDING";
  const upper = normalized.toUpperCase();
  if (["SELECT", "APPROVED", "HIRED"].includes(upper)) return "SELECT";
  if (["REJECT", "DECLINE", "DECLINED"].includes(upper)) return "REJECT";
  if (["REVIEW_REQUIRED", "REVIEW", "FOLLOW_UP", "FOLLOW-UP"].includes(upper))
    return "REVIEW_REQUIRED";
  return ["SELECT", "REJECT", "REVIEW_REQUIRED"].includes(upper)
    ? upper
    : "PENDING";
};

const authorizeCandidateReportAccess = async (
  req,
  candidateId,
  interviewId,
) => {
  if (req.userRole === "admin") return true;
  if (req.userRole === "candidate")
    return req.userId === candidateId.toString();

  if (!candidateId) return false;

  const interviewCount = await Interview.countDocuments({
    ...(interviewId ? { _id: interviewId } : {}),
    interviewer: req.userId,
    "candidates.userId": candidateId,
  });

  return interviewCount > 0;
};

const serializeReport = (report, candidate) => ({
  _id: report?._id,
  interviewId:
    report?.interviewId?._id ||
    report?.interviewId ||
    report?.interview?._id ||
    report?.interview ||
    null,
  candidateId:
    report?.candidateId?._id || report?.candidateId || candidate?._id,
  candidateName:
    report?.candidateName ||
    `${candidate?.firstName || ""} ${candidate?.lastName || ""}`.trim(),
  email: candidate?.email,
  job: report?.job || report?.jobTitle || "Interview Role",
  company: report?.company || "",
  appliedPosition: report?.jobTitle || report?.job || "Interview Role",
  overallScore: report?.overallScore || 0,
  technicalScore: report?.technicalScore,
  communicationScore: report?.communicationScore,
  problemSolvingScore: report?.problemSolvingScore,
  recommendation: normalizeRecommendation(
    report?.aiRecommendation || report?.recommendation,
  ),
  recommendationReason:
    report?.recommendationReason ||
    report?.aiSummary ||
    "No recommendation reason captured.",
  recommendationConfidence:
    report?.recommendationConfidence || report?.confidence || 0,
  skillGaps: report?.skillGaps || [],
  strengths: report?.strengths || [],
  weaknesses: report?.weaknesses || [],
  technicalAssessment:
    report?.technicalAssessment || report?.problemSolving || "",
  problemSolving: report?.problemSolving || "",
  communication: report?.communication || "",
  codingAnalysis: report?.codingAnalysis || {},
  competencyAnalysis: report?.competencyAnalysis || [],
  questionAnalysis: report?.questionAnalysis || [],
  generatedAt: report?.generatedAt || report?.updatedAt,
  status: report?.status || "PENDING",
  finalDecision: report?.finalDecision || "PENDING",
  finalDecisionReason: report?.finalDecisionReason || null,
  aiRecommendation: normalizeRecommendation(
    report?.aiRecommendation || report?.recommendation,
  ),
  aiSummary: report?.aiSummary || report?.recommendationReason || "",
  evidence:
    report?.evidence ||
    (report?.questionAnalysis || report?.codingAnalysis
      ? [
          ...(report?.questionAnalysis || []).flatMap(
            (item) => item.evidence || [],
          ),
          ...(report?.codingAnalysis?.evidence || []),
        ]
      : []),
});

const pendingCandidateReport = (candidateId, candidate) => ({
  candidateId,
  candidateName:
    `${candidate?.firstName || ""} ${candidate?.lastName || ""}`.trim(),
  overallScore: 0,
  recommendation: "PENDING",
  aiRecommendation: "PENDING",
  status: "PENDING",
  finalDecision: "PENDING",
});

exports.getReports = async (req, res) => {
  try {
    let candidateIds = [];

    if (req.userRole === "admin") {
      const candidates = await User.find({ role: "candidate" }).select("_id");
      candidateIds = candidates.map((candidate) => candidate._id);
    } else {
      const interviewCandidates = await Interview.distinct(
        "candidates.userId",
        {
          interviewer: req.userId,
          "candidates.userId": { $exists: true },
        },
      );
      candidateIds = interviewCandidates;
    }

    const reports = await Report.find({ candidateId: { $in: candidateIds } })
      .populate("candidateId", "firstName lastName email")
      .populate("interviewId", "title position company status")
      .sort({ generatedAt: -1 });

    const response = reports.map((report) =>
      serializeReport(report, report.candidateId),
    );

    res
      .status(200)
      .json(
        formatResponse(true, "Candidate reports retrieved successfully", {
          reports: response,
        }),
      );
  } catch (error) {
    console.error("Get reports error:", error);
    res
      .status(500)
      .json(formatResponse(false, "Failed to fetch candidate reports"));
  }
};

exports.getMyReport = async (req, res) => {
  try {
    const candidate = await User.findById(req.userId).select(
      "firstName lastName email role",
    );
    if (!candidate)
      return res.status(404).json(formatResponse(false, "Candidate not found"));

    const report = await Report.findOne({ candidateId: req.userId })
      .sort({ generatedAt: -1, updatedAt: -1 })
      .populate("interviewId", "title position company status")
      .lean();
    if (!report) {
      return res
        .status(200)
        .json(
          formatResponse(true, "Your report is pending", {
            report: pendingCandidateReport(req.userId, candidate),
          }),
        );
    }
    if (!['SELECTED', 'REJECTED', 'REVIEW_REQUIRED'].includes(report.finalDecision)) {
      return res
        .status(200)
        .json(
          formatResponse(
            true,
            "Your report will be available after the recruiter makes a final decision",
            { report: pendingCandidateReport(req.userId, candidate) },
          ),
        );
    }

    res
      .status(200)
      .json(
        formatResponse(true, "Your report retrieved successfully", {
          report: serializeReport(report, candidate),
        }),
      );
  } catch (error) {
    console.error("Get my report error:", error);
    res.status(500).json(formatResponse(false, "Failed to fetch your report"));
  }
};

exports.getCandidateReport = async (req, res) => {
  try {
    const { candidateId } = req.params;
    const { interviewId } = req.query;
    if (!candidateId)
      return res
        .status(400)
        .json(formatResponse(false, "Candidate ID is required"));

    const authorized = await authorizeCandidateReportAccess(
      req,
      candidateId,
      interviewId,
    );
    if (!authorized) {
      return res
        .status(403)
        .json(
          formatResponse(
            false,
            "Forbidden: you are not authorized to view this candidate report",
          ),
        );
    }

    const candidate = await User.findById(candidateId).select(
      "firstName lastName email role",
    );
    if (!candidate)
      return res.status(404).json(formatResponse(false, "Candidate not found"));

    const report = await Report.findOne({
      candidateId,
      ...(interviewId ? { interviewId } : {}),
    })
      .sort({ generatedAt: -1, updatedAt: -1 })
      .populate("interviewId", "title position company status")
      .lean();
    if (!report) {
      return res
        .status(200)
        .json(
          formatResponse(true, "Candidate report is pending", {
            report: pendingCandidateReport(candidateId, candidate),
          }),
        );
    }
    if (
      req.userRole === "candidate" &&
      !['SELECTED', 'REJECTED', 'REVIEW_REQUIRED'].includes(report.finalDecision)
    ) {
      return res
        .status(200)
        .json(
          formatResponse(
            true,
            "Your report will be available after the recruiter makes a final decision",
            { report: pendingCandidateReport(candidateId, candidate) },
          ),
        );
    }

    res
      .status(200)
      .json(
        formatResponse(true, "Candidate report retrieved successfully", {
          report: serializeReport(report, candidate),
        }),
      );
  } catch (error) {
    console.error("Get candidate report error:", error);
    res
      .status(500)
      .json(formatResponse(false, "Failed to fetch candidate report"));
  }
};
