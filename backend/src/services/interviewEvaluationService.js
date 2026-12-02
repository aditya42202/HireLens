const Interview = require('../models/Interview');
const InterviewScore = require('../models/InterviewScore');
const Report = require('../models/Report');
const InterviewQuestionAttempt = require('../models/InterviewQuestionAttempt');
const Submission = require('../models/Submission');
const Chat = require('../models/Chat');
const User = require('../models/User');
const AIService = require('./aiService');

const normalizeArray = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value.filter(Boolean).map((entry) => String(entry).trim()).filter(Boolean);
  return [String(value).trim()].filter(Boolean);
};

const pickCandidateAssignment = (interview, candidateId) => {
  if (!interview || !interview.candidates) return null;
  return interview.candidates.find((entry) => entry.userId?.toString() === candidateId.toString()) || null;
};

const toSafeNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const buildJobContext = (interview) => {
  const requiredSkills = normalizeArray(interview.requiredSkills || interview.skills || interview.jobSkills);
  const preferredSkills = normalizeArray(interview.preferredSkills || interview.optionalSkills);
  const roleKeywords = normalizeArray(interview.position || interview.title);
  const jobDescription = interview.description || interview.jobDescription || '';

  return {
    jobTitle: interview.title || interview.position || 'Interview Role',
    role: interview.position || interview.title || 'Interview Role',
    company: interview.company || 'Company',
    jobDescription,
    requiredSkills,
    preferredSkills,
    roleKeywords,
    interviewType: interview.interviewType || interview.accessType || 'technical',
    experienceLevel: interview.experienceLevel || interview.difficulty || 'medium',
    programmingLanguages: normalizeArray(interview.programmingLanguages || interview.languages),
  };
};

const buildQuestionAnalysis = (attempts) => attempts.map((attempt) => {
    const question = attempt.questionId || {};
    const evidence = [];
    if (attempt.answer) evidence.push(`Candidate answer: ${attempt.answer}`);
    if (attempt.code) evidence.push(`Candidate code (${attempt.language || 'unknown'}): ${attempt.code}`);

    return {
      questionId: question._id || attempt.questionId,
      question: question.question || question.title || '',
      answer: attempt.answer || '',
      code: attempt.code || '',
      language: attempt.language || null,
      submittedAt: attempt.submittedAt || null,
      evidence,
    };
  });

const buildCodingAnalysis = (codingSubmissions) => {
  const totalPassed = codingSubmissions.reduce((sum, item) => sum + toSafeNumber(item.testCasesPassed, 0), 0);
  const totalCases = codingSubmissions.reduce((sum, item) => sum + toSafeNumber(item.testCasesTotal, 0), 0);

  return {
    submissions: codingSubmissions.map((submission) => ({
      questionId: submission.question,
      code: submission.code,
      language: submission.language,
      status: submission.status,
      output: submission.output || '',
      error: submission.error || '',
      testCasesPassed: submission.testCasesPassed,
      testCasesTotal: submission.testCasesTotal,
      executionTime: submission.executionTime,
      submittedAt: submission.submittedAt,
    })),
    testCasesPassed: totalCases > 0 ? totalPassed : null,
    testCasesTotal: totalCases > 0 ? totalCases : null,
    executionResult: codingSubmissions.map((item) => item.error || item.output).filter(Boolean).join('\n'),
    evidence: codingSubmissions.map((item) => [
      `Code submission (${item.language || 'unknown'}): ${item.code}`,
      item.output ? `Execution output: ${item.output}` : '',
      item.error ? `Execution error: ${item.error}` : '',
      item.testCasesTotal > 0 ? `Execution result: ${item.testCasesPassed}/${item.testCasesTotal} test cases passed.` : '',
    ].filter(Boolean).join('\n')),
  };
};

const buildCompetencyAnalysis = (analysis = []) => Array.isArray(analysis) ? analysis : [];

const evaluateInterview = async (interviewId, candidateId) => {
  const interview = await Interview.findById(interviewId).lean();
  if (!interview) throw new Error('Interview not found');
  if ((interview.currentState || interview.status) !== 'completed') {
    throw new Error('Interview must be completed before evaluation');
  }

  const [candidate, attempts, codingSubmissions, messages, recruiterFeedback] = await Promise.all([
    User.findById(candidateId).lean(),
    InterviewQuestionAttempt.find({ interviewId, candidateId }).populate('questionId').sort({ submittedAt: 1 }).lean(),
    Submission.find({ interview: interviewId, candidate: candidateId }).sort({ submittedAt: 1 }).lean(),
    Chat.find({ interviewId }).sort({ timestamp: 1 }).lean(),
    Feedback.findOne({ interview: interviewId, candidate: candidateId }).sort({ updatedAt: -1 }).lean(),
  ]);
  if (!candidate) throw new Error('Candidate not found');
  if (!pickCandidateAssignment(interview, candidateId)) throw new Error('Candidate is not assigned to this interview');
  if (!recruiterFeedback?.comments) throw new Error('Recruiter evaluation notes are required before report generation');

  const questionAnalysis = buildQuestionAnalysis(attempts);
  const codingAnalysis = buildCodingAnalysis(codingSubmissions);
  const evidence = [];
  const addEvidence = (id, source, text) => {
    const value = String(text || '').trim();
    if (value) evidence.push({ id, source, text: value.slice(0, 12000) });
  };

  questionAnalysis.forEach((item, index) => {
    const question = item.question || `Question ${index + 1}`;
    if (item.answer) addEvidence(`answer-${index + 1}`, 'candidate answer', `${question}\n${item.answer}`);
    if (item.code) addEvidence(`code-${index + 1}`, 'candidate code', `${question}\n${item.language || 'unknown'}\n${item.code}`);
  });

  const recruiterId = interview.interviewer?.toString();
  const candidateChat = [];
  messages.forEach((message, index) => {
    const senderId = message.sender?.toString();
    const senderRole = senderId === candidateId.toString()
      ? 'candidate'
      : senderId === recruiterId ? 'interviewer' : null;
    if (!senderRole || !message.message?.trim()) return;
    if (senderRole === 'candidate') candidateChat.push(message);
    addEvidence(`chat-${index + 1}`, `${senderRole} chat`, message.message);
  });

  codingSubmissions.forEach((submission, index) => {
    addEvidence(`submission-${index + 1}`, 'code execution', [
      `Language: ${submission.language || 'unknown'}`,
      `Code: ${submission.code || ''}`,
      submission.output ? `Output: ${submission.output}` : '',
      submission.error ? `Error: ${submission.error}` : '',
      submission.testCasesTotal > 0 ? `Test cases: ${submission.testCasesPassed}/${submission.testCasesTotal}` : '',
    ].filter(Boolean).join('\n'));
  });

  const hasCandidateInteraction = questionAnalysis.some((item) => item.answer || item.code)
    || codingSubmissions.length > 0
    || candidateChat.length > 0;
  if (!hasCandidateInteraction) {
    throw new Error('No candidate answers, code, or interview chat were captured; no report was generated.');
  }

  addEvidence('recruiter-notes', 'recruiter evaluation notes', recruiterFeedback.comments);
  addEvidence('recruiter-strengths', 'recruiter-observed strengths', (recruiterFeedback.strengths || []).join('\n'));
  addEvidence('recruiter-improvements', 'recruiter-observed improvement areas', (recruiterFeedback.areasOfImprovement || []).join('\n'));
  addEvidence('recruiter-code-review', 'recruiter code review', recruiterFeedback.codeReviewNotes);
  addEvidence('recruiter-ratings', 'recruiter ratings (1-5)', JSON.stringify(recruiterFeedback.rating || {}));

  const jobContext = buildJobContext(interview);
  const interviewContext = {
    ...jobContext,
    scheduledAt: interview.scheduledAt || interview.scheduledDate,
    durationMinutes: interview.duration,
    recruiterEvaluation: {
      ratings: recruiterFeedback.rating,
      comments: recruiterFeedback.comments,
      strengths: recruiterFeedback.strengths || [],
      areasOfImprovement: recruiterFeedback.areasOfImprovement || [],
      codeReviewNotes: recruiterFeedback.codeReviewNotes || '',
    },
  };

  const validation = await AIService.generateInterviewFeedback({ interviewContext, evidence });
  const evidenceById = new Map(evidence.map((item) => [item.id, item]));
  const citedEvidence = validation.evidence.map((id) => {
    const item = evidenceById.get(id);
    return `${item.source}: ${item.text}`;
  });
  const competencyAnalysis = buildCompetencyAnalysis(validation.competencyAnalysis);
  const skillGaps = Array.isArray(validation.skillGaps) ? validation.skillGaps : [];
  const evaluatedAt = new Date();

  const interviewScore = await InterviewScore.findOneAndUpdate(
    { interviewId, candidateId },
    {
      $set: {
        interviewId,
        candidateId,
        interviewerId: interview.interviewer,
        overallScore: validation.overallScore,
        technicalScore: validation.technicalKnowledge,
        communicationScore: validation.communication,
        problemSolvingScore: validation.problemSolving,
        competencyAnalysis,
        questionAnalysis,
        codingAnalysis,
        technicalAssessment: validation.technicalAssessment,
        problemSolvingAssessment: validation.problemSolvingAssessment,
        communicationAssessment: validation.communicationAssessment,
        strengths: validation.strengths,
        weaknesses: validation.weaknesses,
        skillGaps,
        summary: validation.summary,
        recommendation: validation.recommendation,
        recommendationReason: validation.recommendationReason,
        recommendationConfidence: validation.confidence,
        evaluationStatus: 'COMPLETED',
        evaluatedAt,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  const generatedReport = await Report.findOneAndUpdate(
    { interviewId, candidateId },
    {
      $set: {
        candidateId,
        interviewId,
        candidate: candidateId,
        jobTitle: jobContext.jobTitle,
        company: jobContext.company,
        job: jobContext.role,
        interview: interviewId,
        candidateName: `${candidate.firstName || ''} ${candidate.lastName || ''}`.trim(),
        overallScore: validation.overallScore,
        interviewScore: validation.overallScore,
        technicalScore: validation.technicalKnowledge,
        communicationScore: validation.communication,
        problemSolvingScore: validation.problemSolving,
        confidenceScore: Math.round(validation.confidence * 100),
        competencyAnalysis,
        questionAnalysis,
        codingAnalysis,
        technicalAssessment: validation.technicalAssessment,
        problemSolving: validation.problemSolvingAssessment,
        communication: validation.communicationAssessment,
        strengths: validation.strengths,
        weaknesses: validation.weaknesses,
        skillGaps,
        evidence: citedEvidence,
        aiSummary: validation.summary,
        aiRecommendation: validation.recommendation,
        recommendationReason: validation.recommendationReason,
        recommendationConfidence: validation.confidence,
        recommendation: validation.recommendation,
        generatedAt: evaluatedAt,
        status: 'Completed',
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  return {
    interviewScore,
    report: generatedReport,
    recommendation: validation.recommendation,
    overallScore: validation.overallScore,
    evidence: citedEvidence,
    summary: validation.summary,
    confidence: validation.confidence,
  };
};

module.exports = {
  evaluateInterview,
  buildJobContext,
  buildQuestionAnalysis,
  buildCodingAnalysis,
  buildCompetencyAnalysis,
};
